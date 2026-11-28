import type { Server } from 'node:http'
import { randomUUID } from 'node:crypto'
import { WebSocket, WebSocketServer } from 'ws'
import { MAX_PEERS, PROTOCOL, decode, type ServerMessage } from '../../shared/protocol/messages.js'
import { Room } from '../sessions/room.js'
import { runLoop } from '../simulation/loop.js'

interface RoomSession { room: Room; clients: Set<WebSocket> }

export function sockets(server: Server) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 512, perMessageDeflate: false })
  const rooms = new Map<string, RoomSession>()
  let shuttingDown = false
  const send = (ws: WebSocket, packet: ServerMessage) => {
    if (ws.readyState === WebSocket.OPEN && ws.bufferedAmount < 16_384) ws.send(JSON.stringify(packet))
  }
  server.on('upgrade', (request, socket, head) => {
    if (request.url !== '/ws' || shuttingDown || wss.clients.size >= 128) { socket.destroy(); return }
    wss.handleUpgrade(request, socket, head, client => wss.emit('connection', client))
  })
  wss.on('connection', ws => {
    ws.on('error', () => ws.terminate())
    const id = randomUUID()
    let name: string | undefined
    let session: RoomSession | undefined
    let received = 0, period = Date.now()
    let alive = true
    const deadline = setTimeout(() => { if (!session) ws.close(1008, 'Join timeout') }, 8000)
    const ping = setInterval(() => { if (!alive) ws.terminate(); else { alive = false; ws.ping() } }, 20000)
    ws.on('pong', () => { alive = true })
    const reject = (code: 'protocol' | 'room' | 'full' | 'capacity') => {
      send(ws, { type: 'error', code }); ws.close(1008, code)
    }
    ws.on('message', (data, binary) => {
      if (Date.now() - period > 1000) { period = Date.now(); received = 0 }
      if (++received > 90 || binary) { ws.close(1008, 'Invalid input'); return }
      const command = decode(data.toString())
      if (!command) return
      if (command.type === 'join' && !session) {
        if (command.v !== PROTOCOL) return reject('protocol')
        if (!/^[A-Z0-9-]{1,16}$/.test(command.room)) return reject('room')
        name = command.room
        session = rooms.get(name)
        if (!session) {
          if (rooms.size >= 32) return reject('capacity')
          session = { room: new Room(), clients: new Set() }
          rooms.set(name, session)
        }
        if (session.clients.size >= MAX_PEERS) return reject('full')
        session.clients.add(ws)
        session.room.add(id)
        clearTimeout(deadline)
        send(ws, { type: 'welcome', v: PROTOCOL, id, room: name })
      } else if (command.type === 'move') session?.room.input(id, command)
    })
    ws.on('close', () => {
      clearTimeout(deadline)
      clearInterval(ping)
      if (!session || !name) return
      session.clients.delete(ws)
      session.room.remove(id)
      if (!session.clients.size) rooms.delete(name)
    })
  })
  const stopLoop = runLoop(() => {
    for (const { room, clients } of rooms.values()) {
      room.step()
      if (room.simulation.tick % 3 === 0) {
        const packet = { type: 'snapshot' as const, tick: room.simulation.tick, peers: room.peers() }
        for (const connection of clients) send(connection, packet)
      }
    }
  })
  return () => {
    shuttingDown = true
    stopLoop()
    for (const ws of wss.clients) ws.close(1001, 'Server shutdown')
    wss.close()
    const deadline = setTimeout(() => { for (const ws of wss.clients) ws.terminate() }, 1200)
    deadline.unref()
  }
}

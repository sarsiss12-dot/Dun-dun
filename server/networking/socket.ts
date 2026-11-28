import { encodeDelta } from '../../shared/protocol/delta.js'
import type { Snapshot } from '../../shared/protocol/messages.js'
import type { Server } from 'node:http'
import { randomBytes, randomUUID } from 'node:crypto'
import { WebSocket, WebSocketServer } from 'ws'
import { MAX_PEERS, PROTOCOL, ROOM_GRACE_MS, SNAPSHOT_HZ, decode, type ErrorCode, type ServerMessage } from '../../shared/protocol/messages.js'
import { dungeonLab } from '../../shared/world/dungeon.js'
import { Room } from '../sessions/room.js'
import { runLoop } from '../simulation/loop.js'

interface Session { room: Room; clients: Set<WebSocket> }
export function sockets(server: Server) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024, perMessageDeflate: false })
  const rooms = new Map<string, Session>()
  const baselines = new WeakMap<WebSocket, Snapshot>()
  let stopping = false, ticks = 0
  const send = (socket: WebSocket, packet: ServerMessage) => {
    if (socket.readyState !== WebSocket.OPEN || socket.bufferedAmount >= 64_000) return false
    socket.send(JSON.stringify(packet))
    return true
  }
  const sendSnapshot = (ws: WebSocket, next: Snapshot, full = false) => {
    const base = baselines.get(ws)
    const packet = !full && base && base.epoch === next.epoch ? encodeDelta(base, next) : next
    if (send(ws, packet)) baselines.set(ws, next)
  }
  server.on('upgrade', (request, socket, head) => {
    if (request.url !== '/ws' || stopping || wss.clients.size >= 128) { socket.destroy(); return }
    wss.handleUpgrade(request, socket, head, client => wss.emit('connection', client))
  })
  wss.on('connection', ws => {
    ws.on('error', () => ws.terminate())
    let id = '', code = '', session: Session | undefined
    let lastResync = 0
    let received = 0, period = Date.now(), alive = true, leave = false, bad = 0
    const deadline = setTimeout(() => { if (!session) ws.close(1008, 'Join timeout') }, 10_000)
    const ping = setInterval(() => { if (!alive) ws.terminate(); else { alive = false; ws.ping() } }, 15_000)
    ws.on('pong', () => { alive = true })
    const reject = (error: ErrorCode) => { send(ws, { type: 'error', code: error }); ws.close(1008, error) }
    ws.on('message', (data, binary) => {
      const now = Date.now()
      if (now - period > 1000) { period = now; received = 0 }
      if (++received > 140 || binary) { reject('input'); return }
      const command = decode(data.toString())
      if (!command) { if (++bad >= 6) reject('input'); return }
      if (!session) {
        if (command.type !== 'join') { reject('session'); return }
        if (command.v !== PROTOCOL) { reject('protocol'); return }
        code = command.room
        let token: string
        if (command.mode === 'resume') {
          const existing = rooms.get(code)
          const resumed = command.token && existing?.room.resume(command.token, now)
          if (!existing || !resumed) { reject('session'); return }
          id = resumed
          token = command.token!
          session = existing
        } else {
          if (command.mode === 'create') {
            if (rooms.size >= 32) { reject('capacity'); return }
            do { code = randomBytes(4).toString('hex').toUpperCase() } while (rooms.has(code))
            const lab = command.world === 'dungeon' ? dungeonLab(command.seed ?? randomBytes(4).readUInt32LE(), command.options) : undefined
            rooms.set(code, { room: new Room(false, true, lab), clients: new Set() })
          } else if (!/^[A-Z0-9-]{1,16}$/.test(code)) { reject('room'); return }
          const existing = rooms.get(code)
          if (!existing) { reject('room'); return }
          if (existing.room.size >= MAX_PEERS) { reject('full'); return }
          if (existing.room.stage === 'playing') { reject('room'); return }
          id = randomUUID()
          token = randomUUID()
          session = existing
          session.room.add(id, command.name.trim().slice(0, 24) || 'Gezgin', command.kit, token)
        }
        session.clients.add(ws)
        clearTimeout(deadline)
        send(ws, { type: 'welcome', v: PROTOCOL, id, room: code, token, identity: session.room.identity(id) })
        sendSnapshot(ws, session.room.snapshot(code), true)
        return
      }
      const { room } = session
      if (command.type === 'resync' && now - lastResync >= 250) {
        lastResync = now
        sendSnapshot(ws, room.snapshot(code), true)
      }
      if (command.type === 'input') room.input(id, command)
      if (command.type === 'ready') room.ready(id, command.ready)
      if (command.type === 'start' || command.type === 'reset') {
        const error = room.start(id, command.type === 'reset')
        if (error) send(ws, { type: 'error', code: error })
      }
      if (command.type === 'ping') send(ws, { type: 'pong', nonce: command.nonce, tick: room.simulation.tick })
      if (command.type === 'leave') { leave = true; ws.close(1000, 'Left room') }
    })
    ws.on('close', () => {
      clearTimeout(deadline)
      clearInterval(ping)
      if (!session) return
      session.clients.delete(ws)
      if (leave) session.room.remove(id)
      else session.room.disconnect(id, Date.now() + ROOM_GRACE_MS)
      if (!session.room.size) rooms.delete(code)
    })
  })
  const stopLoop = runLoop(() => {
    ticks++
    for (const [code, session] of rooms) {
      if (ticks % 60 === 0) {
        session.room.prune(Date.now())
        if (!session.room.size) { rooms.delete(code); continue }
      }
      try { session.room.step() }
      catch (error) {
        console.error('Simulation error in room', code, error)
        for (const ws of session.clients) ws.close(1011, 'Room unavailable')
        rooms.delete(code)
        continue
      }
      if (ticks % (60 / SNAPSHOT_HZ) === 0 && session.clients.size) {
        const packet = session.room.snapshot(code)
        for (const ws of session.clients) sendSnapshot(ws, packet, ticks % 60 === 0)
      }
    }
  })
  return () => {
    stopping = true
    stopLoop()
    for (const socket of wss.clients) socket.close(1001, 'Server shutdown')
    wss.close()
    const deadline = setTimeout(() => { for (const socket of wss.clients) socket.terminate() }, 1200)
    deadline.unref()
  }
}

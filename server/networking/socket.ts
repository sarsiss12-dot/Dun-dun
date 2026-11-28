import { encodeDelta } from '../../shared/protocol/delta.js'
import type { Snapshot } from '../../shared/protocol/messages.js'
import type { Server } from 'node:http'
import { randomBytes, randomUUID } from 'node:crypto'
import { WebSocket, WebSocketServer } from 'ws'
import { MAX_PEERS, PROTOCOL, ROOM_GRACE_MS, SNAPSHOT_HZ, decode, type ErrorCode, type ServerMessage } from '../../shared/protocol/messages.js'
import { dungeonLab } from '../../shared/world/dungeon.js'
import { Room } from '../sessions/room.js'
import type { Database, StoredCharacter, StoredWorld } from '../persistence/database.js'
import { profileSession } from '../persistence/profile-api.js'
import { runLoop } from '../simulation/loop.js'

interface Session { room: Room; clients: Set<WebSocket> }
export function sockets(server: Server, database?: Database) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024, perMessageDeflate: false })
  const rooms = new Map<string, Session>()
  const activeWorlds = new Set<string>()
  const activeCharacters = new Set<string>()
  const credentials = new Map<WebSocket, string>()
  const sessionCredentials = new Map<string, string>()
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
    const origin = request.headers.origin
    if (origin && origin !== 'https://' + request.headers.host && origin !== 'http://' + request.headers.host) { socket.destroy(); return }
    if (request.url !== '/ws' || stopping || wss.clients.size >= 128) { socket.destroy(); return }
    wss.handleUpgrade(request, socket, head, client => wss.emit('connection', client, request))
  })
  wss.on('connection', (ws, request) => {
    const credential = profileSession(request)
    let joining = false
    ws.on('error', () => ws.terminate())
    let id = '', code = '', session: Session | undefined
    let lastResync = 0
    let received = 0, period = Date.now(), alive = true, leave = false, bad = 0
    const deadline = setTimeout(() => { if (!session) ws.close(1008, 'Join timeout') }, 10_000)
    const ping = setInterval(() => { if (!alive) ws.terminate(); else { alive = false; ws.ping() } }, 15_000)
    ws.on('pong', () => { alive = true })
    const reject = (error: ErrorCode) => { send(ws, { type: 'error', code: error }); ws.close(1008, error) }
    ws.on('message', async (data, binary) => {
      const now = Date.now()
      if (now - period > 1000) { period = now; received = 0 }
      if (++received > 140 || binary) { reject('input'); return }
      const command = decode(data.toString())
      if (!command) { if (++bad >= 6) reject('input'); return }
      if (!session) {
        if (command.type !== 'join') { reject('session'); return }
        if (command.v !== PROTOCOL) { reject('protocol'); return }
        if (joining) return
        joining = true
        code = command.room
        let token: string
        if (command.mode === 'resume') {
          const existing = rooms.get(code)
          const claimedSession = command.token && sessionCredentials.get(command.token)
          if (claimedSession && claimedSession !== credential) { reject('session'); return }
          const resumed = command.token && existing?.room.resume(command.token, now)
          if (!existing || !resumed) { reject('session'); return }
          id = resumed
          token = command.token!
          session = existing
        } else {
          let stored: StoredCharacter | undefined
          let world: StoredWorld | undefined
          if (command.characterId) {
            try {
              if (credential) {
                stored = await database?.call('owned',credential,command.characterId)
                if (command.mode === 'create' && command.worldId) world = await database?.call('ownedWorld',credential,command.worldId)
              }
            }
            catch { reject('session'); return }
            if (ws.readyState !== WebSocket.OPEN || stopping) return
            if (!stored || activeCharacters.has(stored.character.id)) { reject('session'); return }
          }
          if (command.mode === 'create') {
            if (command.worldId && (!world || activeWorlds.has(world.world.id))) { reject('session'); return }
            if (rooms.size >= 32) { reject('capacity'); return }
            do { code = randomBytes(4).toString('hex').toUpperCase() } while (rooms.has(code))
            const persisted = world?.world
            const lab = (command.world === 'dungeon' || command.world === 'camp') ?
              dungeonLab(persisted?.seed ?? command.seed ?? randomBytes(4).readUInt32LE(),persisted?.options ?? command.options) : undefined
            if (persisted) activeWorlds.add(persisted.id)
            rooms.set(code, { room: new Room(false,true,lab,command.world === 'camp',persisted && {
              world:persisted,
              release:() => { activeWorlds.delete(persisted.id) },
              complete:(run,depth) => {
                void database!.call('finishWorld',persisted.id,run,depth).then(ok => {
                  if (!ok) throw new Error('Dünya değişti.')
                }).catch(() => {
                  console.error('Dünya ilerlemesi yazılamadı.')
                  for (const client of rooms.get(code)?.clients ?? []) send(client,{type:'error',code:'storage'})
                })
              }
            }), clients:new Set() })
          } else if (!/^[A-Z0-9-]{1,16}$/.test(code)) { reject('room'); return }
          const existing = rooms.get(code)
          if (!existing) { reject('room'); return }
          if (existing.room.size >= MAX_PEERS) { reject('full'); return }
          if (existing.room.stage === 'playing') { reject('room'); return }
          id = randomUUID()
          token = randomUUID()
          session = existing
          const character = stored?.character
          if (character && credential) {
            activeCharacters.add(character.id)
            sessionCredentials.set(token, credential)
          }
          session.room.add(id, character?.name ?? (command.name.trim().slice(0, 24) || 'Gezgin'), character?.root ?? command.kit, token, character && {
            character,
            release: () => { activeCharacters.delete(character.id); sessionCredentials.delete(token) },
            persist: (event, xp, gold) => {
              void database!.call('award', character.id, event, xp, gold).catch(() => {
                console.error('Otoriter ödül yazılamadı.')
                for (const client of session!.clients) send(client, { type: 'error', code: 'storage' })
              })
            }
          })
        }
        if (credential && sessionCredentials.has(token)) credentials.set(ws, credential)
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
      if (command.type === 'route' || command.type === 'camp-return') {
        const error = command.type === 'route' ? room.chooseRoute(id,command.index) : room.returnCamp(id)
        if (error) send(ws, { type:'error',code:error })
      }
      if (command.type === 'start' || command.type === 'reset') {
        const error = room.start(id, command.type === 'reset')
        if (error) send(ws, { type: 'error', code: error })
      }
      if (command.type === 'ping') send(ws, { type: 'pong', nonce: command.nonce, tick: room.simulation.tick })
      if (command.type === 'leave') { leave = true; ws.close(1000, 'Left room') }
    })
    ws.on('close', status => {
      clearTimeout(deadline)
      clearInterval(ping)
      credentials.delete(ws)
      if (!session) return
      session.clients.delete(ws)
      if (leave || status === 4001) session.room.remove(id)
      else session.room.disconnect(id, Date.now() + ROOM_GRACE_MS)
      if (!session.room.size) { session.room.dispose(); rooms.delete(code) }
    })
  })
  const stopLoop = runLoop(() => {
    ticks++
    for (const [code, session] of rooms) {
      if (ticks % 60 === 0) {
        session.room.prune(Date.now())
        if (!session.room.size) { session.room.dispose(); rooms.delete(code); continue }
      }
      try { session.room.step() }
      catch (error) {
        console.error('Simulation error in room', code, error)
        for (const ws of session.clients) ws.close(1011, 'Room unavailable')
        session.room.dispose()
        rooms.delete(code)
        continue
      }
      if (ticks % (60 / SNAPSHOT_HZ) === 0 && session.clients.size) {
        const packet = session.room.snapshot(code)
        for (const ws of session.clients) sendSnapshot(ws, packet, ticks % 60 === 0)
      }
    }
  })
  const revoke = (credential: string) => {
    for (const [token,owner] of sessionCredentials) if (owner === credential) {
      for (const { room } of rooms.values()) if (room.revoke(token)) break
      sessionCredentials.delete(token)
    }
    for (const [socket, owner] of credentials) if (credential === owner) socket.close(4001, 'Signed out')
  }
  const stop = () => {
    stopping = true
    stopLoop()
    for (const socket of wss.clients) socket.close(1001, 'Server shutdown')
    for (const session of rooms.values()) session.room.dispose()
    rooms.clear()
    wss.close()
    const deadline = setTimeout(() => { for (const socket of wss.clients) socket.terminate() }, 1200)
    deadline.unref()
  }
  return { revoke, stop }
}

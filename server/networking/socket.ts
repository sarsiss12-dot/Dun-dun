import { newCharacter } from '../../shared/rpg/save.js'
import { ExpeditionJournal } from '../sessions/journal.js'
import { TradeDesk } from '../economy/trade.js'
import { stationFor, type Service } from '../../shared/protocol/economy.js'
import type { Character } from '../../shared/rpg/save.js'
import { encodeDelta } from '../../shared/protocol/delta.js'
import type { Snapshot } from '../../shared/protocol/messages.js'
import type { Server } from 'node:http'
import { randomBytes, randomUUID } from 'node:crypto'
import { WebSocket, WebSocketServer } from 'ws'
import { PROTOCOL, ROOM_GRACE_MS, SNAPSHOT_HZ, decode, type ErrorCode, type ServerMessage } from '../../shared/protocol/messages.js'
import { dungeonLab } from '../../shared/world/dungeon.js'
import { Room } from '../sessions/room.js'
import type { Database, StoredCharacter, StoredWorld } from '../persistence/database.js'
import { profileSession } from '../persistence/profile-api.js'
import { runLoop } from '../simulation/loop.js'

interface Session {
  room:Room; clients:Set<WebSocket>; players:Map<string,WebSocket>; busy:Set<string>
  services:Map<string,Service | 'expedition'>; trade?:TradeDesk; journal?:ExpeditionJournal; durableWrite?:Promise<boolean>; parking?:boolean
}
export function sockets(server: Server, database?: Database) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024, perMessageDeflate: false })
  const owner=randomUUID()
  const loadingRooms=new Set<string>()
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
  function sessionFor(room:Room):Session{
    const session:Session={room,clients:new Set(),players:new Map(),busy:new Set(),services:new Map()}
    if(database) session.trade=new TradeDesk(room,database,(id,view,message)=>{
      const ws=session.players.get(id)
      if(ws)send(ws,{type:'trade',view,message})
    },id=>session.busy.has(id))
    return session
  }
  function historyFor(world:StoredWorld['world']){
    activeWorlds.add(world.id)
    return {world,release:()=>{activeWorlds.delete(world.id)},complete:()=>{}}
  }
  function progressFor(session:Session,character:Character,token:string){
    activeCharacters.add(character.id)
    return {character,release:()=>{activeCharacters.delete(character.id);sessionCredentials.delete(token)},
      persist:(event:string,xp:number,gold:number)=>{
        void database!.call('award',character.id,event,xp,gold).catch(()=>{
          for(const ws of session.clients)send(ws,{type:'error',code:'storage'})
        })
      }}
  }
  const save=(code:string,session:Session)=>{
    const fence = session.room.important || session.room.outcome !== 'active' || session.journal?.blocked
    session.room.important=false
    if(!session.journal) return Promise.resolve(false)
    const write = session.journal.save(session.room.checkpoint(code)).then(ok=>{
      if(!ok) for(const ws of session.clients)send(ws,{type:'error',code:'storage'})
      return ok
    })
    if(fence) {
      session.durableWrite=write
      void write.then(()=>{if(session.durableWrite===write)session.durableWrite=undefined})
    }
    return write
  }
  async function park(code:string,session:Session){
    if(session.parking)return
    session.parking=true
    if(session.journal && session.room.expedition){
      await save(code,session)
      await session.journal.release(session.room.run)
    }
    for(const id of session.room.actorIds)sessionCredentials.delete(session.room.tokenFor(id)??'')
    session.room.dispose()
    rooms.delete(code)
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
      if(stopping)return
      const now = Date.now()
      if (now - period > 1000) { period = now; received = 0 }
      if (++received > 140 || binary) { reject('input'); return }
      const command = decode(data.toString())
      if (!command) { if (!session || ++bad >= 6) reject('input'); return }
      if (!session) {
        if (command.type !== 'join') { reject('session'); return }
        if (command.v !== PROTOCOL) { reject('protocol'); return }
        if (joining) return
        joining = true
        code = command.room
        let token=''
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
            if (!stored) { reject('session'); return }
            const locked=await database!.call('activeExpeditions',credential!).catch(()=>undefined)
            if(!locked){ reject('storage'); return }
            if(ws.readyState!==WebSocket.OPEN || stopping)return
            const active=locked.find(run=>run.character===stored!.character.id)
            if(active && (command.mode!=='join'||active.room!==code)){reject('session');return}
            if(active){
              let existing=rooms.get(code)
              if(!existing){
                if(loadingRooms.has(code)||rooms.size>=32){reject('capacity');return}
                loadingRooms.add(code)
                try{
                  const recovered=await database!.call('recover',owner,code,stored.character.id)
                  if(recovered && !stopping){
                    const room=new Room(false,true,undefined,true,historyFor(recovered.world.world))
                    const restored=sessionFor(room)
                    if(room.restore(recovered,character=>progressFor(restored,character,''))){
                      restored.journal=new ExpeditionJournal(database!,owner,recovered.revision)
                      rooms.set(code,restored)
                      existing=restored
                    }else{room.dispose();await database!.call('releaseExpedition',owner,recovered.saved.id)}
                  }
                }catch{reject('storage');return}
                finally{loadingRooms.delete(code)}
              }
              if(ws.readyState!==WebSocket.OPEN||stopping)return
              token=randomUUID()
              const previous=existing?.room.actorIds.find(id=>existing?.room.character(id)?.id===stored?.character.id)
              const oldToken=previous&&existing?.room.tokenFor(previous)
              const actor=existing && !existing.parking && existing.room.returnMember(stored.character.id,token)
              if(!existing||!actor){reject('session');return}
              if(oldToken)sessionCredentials.delete(oldToken)
              id=actor;session=existing
              sessionCredentials.set(token,credential!)
            }else if(activeCharacters.has(stored.character.id)){reject('session');return}
          }
          if (!session && command.mode === 'create') {
            if (command.worldId && (!world || activeWorlds.has(world.world.id))) { reject('session'); return }
            if (rooms.size >= 32) { reject('capacity'); return }
            do { code = randomBytes(4).toString('hex').toUpperCase() } while (rooms.has(code))
            const persisted = world?.world
            const lab = (command.world === 'dungeon' || command.world === 'camp') ?
              dungeonLab(persisted?.seed ?? command.seed ?? randomBytes(4).readUInt32LE(),persisted?.options ?? command.options) : undefined
            rooms.set(code,sessionFor(new Room(false,true,lab,command.world==='camp',persisted&&historyFor(persisted),command.setup)))
          } else if (!/^[A-Z0-9-]{1,16}$/.test(code)) { reject('room'); return }
          if(!session){
            const existing=rooms.get(code)
            if(!existing || existing.parking){reject('room');return}
            if(existing.room.size>=existing.room.capacity){reject('full');return}
            if(!existing.room.acceptingGuests){reject('private');return}
            if(existing.room.stage==='playing'){reject('active');return}
            if((existing.room.verifiedWorld&&!stored) || (existing.room.temporaryRpg&&!command.guest) ||
              (command.guest&&!existing.room.temporaryRpg) || (stored&&existing.room.temporaryRpg)){reject('selection');return}
            id=randomUUID()
            token=randomUUID()
            session=existing
            const character=stored?.character
            const template=command.guest
            const guest=template&&newCharacter(randomUUID(), randomUUID(), template.name, template.race, template.root, template.look)
            if(character&&credential)sessionCredentials.set(token,credential)
            session.room.add(id,(character??guest)?.name??(command.name.trim().slice(0,24)||'Gezgin'),(character??guest)?.root??command.kit,
              token,character&&progressFor(session,character,token),guest)
          }

        }
        if (credential && sessionCredentials.has(token)) credentials.set(ws, credential)
        session.clients.add(ws)
        session.players.set(id,ws)
        clearTimeout(deadline)
        send(ws, { type: 'welcome', v: PROTOCOL, id, room: code, token, identity: session.room.identity(id) })
        if (!session.durableWrite && !session.journal?.blocked) sendSnapshot(ws, session.room.snapshot(code), true)
        return
      }
      const { room } = session
      if (command.type === 'resync' && now - lastResync >= 250) {
        lastResync = now
        if (!session.durableWrite && !session.journal?.blocked) sendSnapshot(ws, room.snapshot(code), true)
      }
      if (command.type === 'input' && !session.journal?.blocked) room.input(id, command)
      if (command.type === 'access' && !room.changeAccess(id, command.accepting)) send(ws,{type:'error',code:'host'})
      if(command.type==='inventory'||command.type==='economy'||command.type==='trade'){
        const active=session,character=room.character(id)
        const fail=(message:string,request?:string)=>send(ws,{type:'economy-result',request,ok:false,message})
        if(room.temporaryRpg && command.type!=='trade') {
          const request = command.type==='economy' ? command.request : undefined
          const service = command.type==='inventory' ? command.service : active.services.get(id)
          if(!service){fail('Önce ilgili istasyonu veya çantayı aç.',request);return}
          if (service==='expedition' && command.type==='economy' && !room.expeditionOperation(id,command.request,command.operation)) {
            fail('Sefer eşyası kullanılamadı.',request);return
          }
          const view=service==='expedition' ? room.expeditionView(id) : room.temporaryService(id,service,command.type==='economy'?command.operation:undefined,request)
          if(!view){fail('Geçici oda, istasyon veya işlem koşulları sağlanmadı.',request);return}
          active.services.set(id,service)
          send(ws,{type:'inventory',service,view})
          if(request)send(ws,{type:'economy-result',request,ok:true,message:'Geçici oda işlemi tamamlandı.'})
          return
        }
        if(!database?.available||!character){fail('Bu işlem doğrulanmış kalıcı profil gerektirir.');return}
        if(command.type==='trade'){
          if(!await active.trade?.command(id,command.action)) fail('Takas koşulları sağlanmadı.')
          return
        }
        const service=command.type==='inventory'?command.service:active.services.get(id)
        const station=service==='gear'?'smith':service
        if(service==='expedition'){
          if(active.journal?.blocked){fail('Sefer kaydı bekleniyor.');return}
          if(command.type==='economy'){
            if(!room.expeditionOperation(id,command.request,command.operation)){fail('Sefer eşyası kullanılamadı.',command.request);return}
            if(!await save(code,active)){fail('Sefer kaydı bekleniyor.',command.request);return}
            send(ws,{type:'economy-result',request:command.request,ok:true,message:'Sefer eşyası güncellendi.'})
          }
          // An inventory read is also an acknowledgement of the currently visible item state.
          if(active.durableWrite && !await active.durableWrite){fail('Sefer kaydı bekleniyor.');return}
          if(active.journal?.blocked){fail('Sefer kaydı bekleniyor.');return}
          const view=room.expeditionView(id)
          if(!view){fail('Sefer çantası kullanılamıyor.');return}
          active.services.set(id,service)
          send(ws,{type:'inventory',service,view})
          return
        }
        if(!station||station==='expedition'||!room.station(id,station)){fail('Abyss istasyonuna yaklaş.');return}
        if(!service||active.busy.has(id)){fail('Bir işlem sürüyor.');return}
        if(command.type==='economy'&&(active.trade?.has(id)||stationFor(command.operation)!==station&&
          !(station==='teacher'&&['learn','rank','bind'].includes(command.operation.kind)))){
          fail('İstasyon veya takas rezervasyonu bu işleme izin vermiyor.',command.request);return
        }
        active.busy.add(id)
        try{
          const view=command.type==='economy'
            ? await database.call('economy',character.id,room.currentDepth,command.request,command.operation)
            : await database.call('inventory',character.id,room.currentDepth)
          if(!view){fail('Bakiye, sahiplik veya kapasite koşulu sağlanmadı.',command.type==='economy'?command.request:undefined);return}
          room.replaceCharacter(id,view.character)
          active.services.set(id,service)
          send(ws,{type:'inventory',service,view})
          if(command.type==='economy')send(ws,{type:'economy-result',request:command.request,ok:true,message:'İşlem kaydedildi.'})
        }catch{fail('Kalıcı işlem kaydedilemedi.',command.type==='economy'?command.request:undefined)}
        finally{active.busy.delete(id)}
        return
      }
      if (command.type === 'ready') room.ready(id, command.ready)
      if (command.type === 'route' || command.type === 'camp-return') {
        const active=session
        if(command.type==='camp-return' && active.journal && !active.journal.complete){send(ws,{type:'error',code:'storage'});return}
        if(command.type==='camp-return'&&active.journal&&room.host===id&&database){
          if(active.busy.size)return
          active.busy.add(id)
          try{
            await Promise.all(room.actorIds.map(async player=>{
              const character=room.character(player)
              if(character) room.replaceCharacter(player,(await database.call('inventory',character.id,room.currentDepth)).character)
            }))
          }catch{send(ws,{type:'error',code:'storage'});return}
          finally{active.busy.delete(id)}
        }
        const error = command.type === 'route' ? room.chooseRoute(id,command.index) : room.returnCamp(id)
        if (error) send(ws, { type:'error',code:error })
        else if(command.type==='camp-return'){
          active.journal=undefined
          active.services.clear()
        }
      }
      if (command.type === 'start' || command.type === 'reset') {
        if(session.busy.size||session.trade?.active){send(ws,{type:'error',code:'ready'});return}
        const error = room.start(id, command.type === 'reset')
        if (error) send(ws, { type:'error',code:error })
        else if(room.expedition&&!room.temporaryRpg&&database){
          session.journal=new ExpeditionJournal(database,owner)
          void save(code,session)
        }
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
      session.players.delete(id)
      session.services.delete(id)
      session.trade?.cancel(id)
      for(const [token,owner] of sessionCredentials)if(owner===credential&&token===session.room.tokenFor(id)&&leave)sessionCredentials.delete(token)
      if (session.room.expedition && (leave||status===4001)) session.room.disconnect(id,0)
      else if (leave || status === 4001) session.room.remove(id)
      else session.room.disconnect(id, Date.now() + ROOM_GRACE_MS)
      if (!session.room.size) { session.room.dispose(); rooms.delete(code) }
    })
  })
  const stopLoop = runLoop(() => {
    ticks++
    for (const [code, session] of rooms) {
      if(session.parking)continue
      if(session.room.shouldPark){void park(code,session);continue}
      if (ticks % 60 === 0) {
        session.room.prune(Date.now())
        session.trade?.sweep()
        if (!session.room.size) { session.room.dispose(); rooms.delete(code); continue }
      }
      try {
        if(!session.journal?.blocked)session.room.step()
        if(session.journal&&!session.journal.complete&&(session.room.important||session.journal.shouldWrite(Date.now())))void save(code,session)
      }
      catch (error) {
        console.error('Simulation error in room', code, error)
        for (const ws of session.clients) ws.close(1011, 'Room unavailable')
        session.room.dispose()
        rooms.delete(code)
        continue
      }
      if (!session.durableWrite && !session.journal?.blocked && ticks % (60 / SNAPSHOT_HZ) === 0 && session.clients.size) {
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
  const stop = async () => {
    stopping = true
    stopLoop()
    for (const socket of wss.clients) socket.close(1001, 'Server shutdown')

    wss.close()
    const deadline = setTimeout(() => { for (const socket of wss.clients) socket.terminate() }, 1200)
    deadline.unref()
    await Promise.all([...rooms].map(([code,session])=>park(code,session)))
  }
  return { revoke, stop }
}

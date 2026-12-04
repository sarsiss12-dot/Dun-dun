import { trainInAbyss } from '../../shared/rpg/training.js'
import type { RoomSetup } from '../../shared/rpg/guest.js'
import { party, rewardable } from '../../shared/combat/summons.js'
import { rollQuality } from '../../shared/rpg/loot-quality.js'
import { bossRole } from '../../shared/combat/enemies.js'
import { applyDepthScale, applyPartyScale, depthScale, reinforcements, rewardPolicy, shareOut } from '../../shared/combat/tuning.js'
import { activeSlots, ROOT_TECHNIQUE } from '../../shared/rpg/skills.js'
import { lightProjectile } from '../../shared/combat/projectiles.js'
import { bagCapacity, equipItem, unequipItem, moveStack, isConsumable, itemUnits, storeStack, takeStack, type Item } from '../../shared/rpg/items.js'
import { supplyCount, supplyLimit } from '../../shared/rpg/economy.js'
import type { InventoryView, Operation, Station, Service } from '../../shared/protocol/economy.js'
import type { ExpeditionState, RecoveredExpedition } from '../persistence/expedition-state.js'
import { CAMP_POINTS } from '../../shared/rpg/camp.js'
import { routesFor, routePreview } from '../../shared/rpg/routes.js'
import { DUNGEON_VERSION, supportedDungeon, dungeonLab, roomAt } from '../../shared/world/dungeon.js'
import { dungeonOptions } from '../../shared/world/dungeon-options.js'
import { ENEMIES } from '../../shared/combat/enemies.js'
import type { Character, World } from '../../shared/rpg/save.js'
import { configureCharacter } from '../../shared/combat/character.js'
import { randomUUID } from 'node:crypto'
import { MemoryCharacters } from '../persistence/characters.js'
import { levelForXp, XP_CLEAR, XP_KILL } from '../../shared/rpg/progression.js'
import { Simulation, type Actor, type Command } from '../../shared/combat/simulation.js'
import { heading } from '../../shared/combat/rules.js'
import { clipSegment } from '../../shared/world/collision.js'
import type { Lab } from '../../shared/world/lab.js'
import type { Kit } from '../../shared/characters/kit.js'
import { ACTOR_FIELDS, type EventEnvelope, type GuestIdentity, type Member, type Move, type Peer, type Snapshot } from '../../shared/protocol/messages.js'

interface Participant extends Omit<Member, 'kit' | 'xp' | 'level'> {
  identity: GuestIdentity; kit: Kit; slot: number; ack: number; seen: number; last: number; held?: Command
  inputs: Move[]; expires: number; token: string
}
interface Progress {
  character: Character
  persist: (event: string, xp: number, gold: number) => void
  release: () => void
}
interface WorldProgress {
  world: World
  complete: (run: string, depth: number) => void
  release: () => void
}
const INPUT_MAX = 24
const visualScale: Partial<Record<typeof ACTOR_FIELDS[number],number>> = {
  x:1000,y:1000,z:1000,fall:1000,yaw:1000,attackYaw:1000,stamina:100,posture:100,speed:1000,
  motionX:1000,motionZ:1000,dodgeX:1000,dodgeZ:1000,stride:1000,mana:100,
}
const eventPosition=(value:number)=>Math.round(value*1000)/1000

export class Room {
  simulation: Simulation
  private readonly repository = new MemoryCharacters()
  private readonly worldId: string
  private readonly guests = new Map<string, Character>()
  private readonly guestStashes = new Map<string, Item[]>()
  private accepting = true
  private readonly campReceipts = new Map<string,string>()
  private readonly persistent = new Map<string, Progress>()
  private runId:string = randomUUID()
  private readonly expeditionBags=new Map<string,Item[]>()
  private readonly gained=new Map<string,number>()
  private readonly wear=new Map<string,number>()
  private readonly seenOperations=new Set<string>()
  private lastConnected=Date.now()
  private readonly scored = new Set<string>()
  private members = new Map<string, Participant>()
  private events: EventEnvelope[] = []
  private eventID = 0
  private sequence = 0
  private epoch = 0
  private tickMs = 0
  private result: Snapshot['result'] = 'active'
  private depth = 0
  private choice = 0
  private routeCache?: { depth:number; routes:ReturnType<typeof routesFor> }
  host = ''
  stage: Snapshot['stage']
  constructor(playing = true, private enemies = false, private lab?: Lab, private sharedCamp = false, private history?: WorldProgress, private setup?: RoomSetup) {
    this.worldId = history?.world.id ?? randomUUID()
    this.depth = history?.world.depth ?? 0
    this.stage = sharedCamp ? (setup ? 'lobby' : 'camp') : playing ? 'playing' : 'lobby'
    this.simulation = new Simulation(undefined, !sharedCamp && enemies, !sharedCamp && enemies, sharedCamp ? undefined : lab)
  }
  get temporaryRpg() { return Boolean(this.setup && !this.history) }
  get capacity() { return this.setup?.capacity ?? 4 }
  get acceptingGuests() { return this.accepting }
  changeAccess(id: string, accepting: boolean) {
    if (id !== this.host || !this.setup) return false
    this.accepting = accepting
    return true
  }
  private avatar(id: string) { return this.character(id) ?? this.guests.get(id) }
  get run() { return this.runId }
  get verifiedWorld() { return this.history?.world }
  get hasVerifiedRoster(){return this.members.size>0 && this.members.size===this.persistent.size}
  get connected() { return [...this.members.values()].some(member=>member.connected) }
  get expedition() {return this.expeditionBags.size>0}
  get outcome(){return this.result}
  get currentDepth(){return this.depth}
  get shouldPark(){return this.expedition && !this.connected && Date.now()-this.lastConnected>60_000}
  character(id:string){return this.persistent.get(id)?.character}
  position(id:string){return this.simulation.actors.find(actor=>actor.id===id)}
  station(id:string, station:Station){
    const actor=this.position(id),point=CAMP_POINTS.find(point=>point.id===station)
    return Boolean(this.stage==='camp' && this.members.get(id)?.connected && this.avatar(id) && actor && point &&
      Math.hypot(actor.x-point.x,actor.z-point.z)<=1.72)
  }
  nearbyPair(a:string,b:string){
    const first=this.position(a),second=this.position(b)
    return Boolean(this.stage==='camp' && this.members.get(a)?.connected && this.members.get(b)?.connected &&
      this.character(a) && this.character(b) && first && second && Math.hypot(first.x-second.x,first.z-second.z)<=2.8)
  }
  replaceCharacter(id:string,character:Character){
    const progress=this.persistent.get(id)
    if(!progress || progress.character.id!==character.id) return
    progress.character=character
    this.repository.put({id:character.id,ownerId:id,xp:character.xp})
    if(this.stage==='camp'){
      const actor=this.position(id)
      if(actor){configureCharacter(actor,character);actor.gold=character.gold}
    }
  }
  temporaryService(id: string, service: Service, operation?: Operation, request?: string): InventoryView | undefined {
    const character = this.guests.get(id), actor = this.position(id)
    if (!character || !actor || !this.station(id, service==='gear'?'smith':service) || !['training','teacher','smith','gear','stash'].includes(service)) return
    const stash=this.guestStashes.get(id)!
    const view = () => ({character,revision:0,stash:service==='stash'?stash:[],stock:[]})
    if (!operation || !request) return view()
    const receipt=id+':'+request, fingerprint=JSON.stringify(operation)
    const previous=this.campReceipts.get(receipt)
    if (previous !== undefined) return previous===fingerprint ? view() : undefined
    if (this.campReceipts.size>=4096) return
    let applied=false
    if(service==='training'||service==='teacher') applied=trainInAbyss(character,operation)
    else if(service==='stash'&&(operation.kind==='deposit'||operation.kind==='withdraw')) {
      const deposit=operation.kind==='deposit'
      applied=moveStack(deposit?character.bag:stash,deposit?stash:character.bag,operation.item,deposit?100:bagCapacity(character.gear),operation.amount,randomUUID())
    } else if(service==='gear'||service==='smith') {
      applied=operation.kind==='equip' ? equipItem(character.gear,character.bag,operation.item) :
        operation.kind==='unequip' && operation.slot!=='right' && unequipItem(character.gear,character.bag,operation.slot)
    }
    if (!applied) return
    this.campReceipts.set(receipt,fingerprint)
    configureCharacter(actor,character)
    actor.gold = character.gold
    return view()
  }
  expeditionView(id:string):InventoryView|undefined {
    const character=this.avatar(id),bag=this.expeditionBags.get(id)
    if(!character||!bag||this.result!=='active') return
    return {character:{...character,bag:bag.slice(),gold:this.position(id)?.gold??0},revision:0,stash:[],stock:[]}
  }
  expeditionOperation(id:string,request:string,operation:Operation){
    const bag=this.expeditionBags.get(id),actor=this.position(id)
    if(!actor || actor.hp<=0 || !bag || this.result!=='active' || (operation.kind!=='use' && operation.kind!=='drop')) return false
    // Old journals store unscoped requests. New receipts are scoped to the player.
    const receipt=id+':'+request
    if(this.seenOperations.has(receipt)||this.seenOperations.has(request)) return true
    if(this.seenOperations.size>=4096) return false
    const at=bag.findIndex(item=>item.id===operation.item),item=bag[at]
    if(!item) return false
    const previousSlots = bag.length
    if(operation.kind==='use'){
      if(!isConsumable(item.template)||!this.simulation.useSupply(actor,item.template)) return false
      takeStack(bag,item.id,1,randomUUID())
    }else{
      if(this.simulation.drops.length>=250) return false
      const instance=takeStack(bag,item.id,'amount' in operation ? operation.amount : undefined,randomUUID())
      if(!instance) return false
      let drop=4000
      while(this.simulation.drops.some(other=>other.id===drop))drop++
      this.simulation.drops.push({id:drop,x:actor.x,z:actor.z,y:actor.y,amount:0,item:item.template,instance})
    }
    this.syncAmmo(actor,bag)
    actor.bagSpace=(actor.bagSpace??0) + previousSlots - bag.length
    this.seenOperations.add(receipt)
    this.important=true
    return true
  }
  private syncAmmo(actor:Actor, bag:readonly Item[]) {
    if(actor.rpg?.ammo) {
      actor.rpg.ammo.arrow=itemUnits(bag,'arrow')
      actor.rpg.ammo.bolt=itemUnits(bag,'bolt')
    }
  }
  private savedRooms=new Map<string,number|undefined>()
  important=false
  checkpoint(code:string):ExpeditionState {
    const {seed,dungeon}=this.simulation.lab
    return {v:1,id:this.runId,room:code,world:this.worldId,depth:this.depth,route:this.choice,host:this.host,result:this.result,
      seed,generator:dungeon!.version,checksum:dungeon!.checksum,options:dungeon!.options,epoch:this.epoch,
      members:[...this.members.values()].map(member=>{
        const character=this.character(member.id)!
        return {actor:member.id,character:character.id,profile:character.profileId,slot:member.slot,
          gainedXp:this.gained.get(member.id)??0,bag:this.expeditionBags.get(member.id)!.slice(),wear:this.wear.get(member.id)??0}
      }),
      scored:[...this.scored],seen:[...this.seenOperations],state:this.simulation.checkpoint()}
  }
  restore(saved:RecoveredExpedition,makeProgress:(character:Character)=>Progress){
    const state=saved.saved
    this.runId=state.id
    this.depth=state.depth
    this.choice=state.route
    this.epoch=state.epoch
    this.stage='playing'
    const lab=dungeonLab(state.seed,state.options,state.generator)
    this.simulation=new Simulation(undefined,true,true,lab,true)
    for(const [i,member] of state.members.entries()){
      const character=saved.characters[i].character
      this.add(member.actor,character.name,character.root,'',makeProgress(character))
      this.members.get(member.actor)!.slot=member.slot
      this.disconnect(member.actor,0)
      this.expeditionBags.set(member.actor,member.bag)
      this.gained.set(member.actor,member.gainedXp)
      this.wear.set(member.actor,member.wear)
      this.repository.put({id:character.id,ownerId:member.actor,xp:character.xp+member.gainedXp})
    }
    this.host=state.host
    for(const key of state.scored)this.scored.add(key)
    for(const key of state.seen)this.seenOperations.add(key)
    this.simulation.hazardScale=depthScale(state.depth+1).trap
    return lab.dungeon?.checksum===state.checksum && this.simulation.restore(state.state)
  }
  returnMember(character:string,token:string){
    const member=[...this.members.values()].find(member=>member.identity.characterId===character)
    if(!this.expedition || !member || member.connected)return
    member.token=token
    member.connected=true
    member.expires=0
    member.ack=member.seen=member.last=0
    this.lastConnected=Date.now()
    return member.id
  }
  get actorIds(){return [...this.members.keys()]}
  get size() { return this.members.size }
  add(id: string, name = 'Gezgin', kit: Kit = 'armor', token = id, progress?: Progress, guest?: Character) {
    let slot = 0
    const taken = new Set([...this.members.values()].map(m => m.slot))
    while (taken.has(slot)) slot++
    const identity = { sessionId: randomUUID(), characterId: progress?.character.id ?? guest?.id ?? randomUUID(), worldId: this.worldId }
    if (progress) this.persistent.set(id, progress)
    if (guest) { this.guests.set(id, guest); this.guestStashes.set(id,[]) }
    this.repository.put({ id: identity.characterId, ownerId: id, xp: progress?.character.xp ?? 0 })
    this.repository.acquire(identity.characterId, id, identity.sessionId)
    this.members.set(id, { identity, id, name, kit, slot, ack: 0, seen: 0, last: 0, inputs: [], ready: false, connected: true, expires: 0, token })
    if (!this.host) this.host = id
    this.spawn(id, slot, kit)
  }
  tokenFor(id:string){return this.members.get(id)?.token}
  identity(id: string) { return this.members.get(id)!.identity }
  private spawn(id: string, slot: number, kit: Kit) {
    const spawn = this.simulation.lab.spawn
    const actor = this.simulation.addPlayer(id, { x: spawn.x + (slot % 2) * 2.2, z: spawn.z - Math.floor(slot / 2) * 1.6 }, kit)
    const character = this.avatar(id)
    if (character) {
      configureCharacter(actor,character)
      if(this.stage==='camp') actor.gold=character.gold
    }
  }
  ready(id: string, ready: boolean) {
    const member = this.members.get(id)
    if (member && (this.stage === 'lobby' || this.stage === 'camp')) member.ready = ready
  }
  private routes() {
    if (this.routeCache?.depth === this.depth) return this.routeCache.routes
    const world = this.history?.world ?? { v:1,id:this.worldId,name:this.setup?.worldName ?? 'Abyss',seed:this.lab?.seed ?? 0,
      generator:this.lab?.dungeon?.version??DUNGEON_VERSION,options:this.lab?.dungeon?.options ?? dungeonOptions({}),wins:this.depth }
    const routes = routesFor({ ...world,depth:this.depth })
    this.routeCache = {depth:this.depth,routes}
    return routes
  }
  chooseRoute(id: string, index: number) {
    if (id !== this.host) return 'host' as const
    if (this.stage !== 'camp' || !this.routes()[index]) return 'ready' as const
    if (this.choice !== index) {
      this.choice = index
      for (const member of this.members.values()) member.ready = false
    }
  }
  returnCamp(id: string) {
    if (id !== this.host) return 'host' as const
    if (!this.sharedCamp || this.stage !== 'playing' || this.result === 'active') return 'ready' as const
    if (this.result === 'success') { this.depth++; this.choice = 0 }
    this.enterCamp()
  }
  private enterCamp() {
    this.stage = 'camp'
    this.expeditionBags.clear()
    this.gained.clear()
    this.wear.clear()
    this.seenOperations.clear()
    this.savedRooms.clear()
    this.result = 'active'
    this.epoch++
    this.events = []
    this.simulation = new Simulation(undefined,false)
    for (const member of this.members.values()) {
      member.ready = false
      member.inputs.length = 0
      member.held = undefined
      member.ack = member.seen
      this.spawn(member.id,member.slot,member.kit)
    }
  }
  start(id: string, reset = false) {
    if (id !== this.host) return 'host' as const
    if (!reset && ((this.stage !== 'lobby' && this.stage !== 'camp') || [...this.members.values()].some(m => !m.ready || !m.connected))) return 'ready' as const
    if (reset && (this.stage !== 'playing' || this.sharedCamp || (this.persistent.size && this.result === 'active'))) return 'ready' as const
    if (this.stage === 'lobby' && this.setup) { this.enterCamp(); return }
    if (this.stage === 'camp') {
      const portal = CAMP_POINTS[0], host = this.simulation.actors.find(actor => actor.id === id)
      if (!host || Math.hypot(host.x-portal.x,host.z-portal.z) > 1.65) return 'ready' as const
    }
    if(this.history && (!this.hasVerifiedRoster || [...this.persistent.values()].some(({character})=>supplyCount(character)>supplyLimit(character))))
      return 'ready' as const
    if ([...this.guests.values()].some(character=>supplyCount(character)>supplyLimit(character))) return 'ready' as const
    this.stage = 'playing'
    this.epoch++
    this.runId = randomUUID()
    this.result = 'active'
    this.events = []
    this.scored.clear()
    const choice = this.sharedCamp && this.routes()[this.choice]
    const version=this.history?.world.generator
    const nextLab=choice?dungeonLab(choice.seed,choice.options,supportedDungeon(version)?version:DUNGEON_VERSION):this.lab
    this.expeditionBags.clear()
    this.gained.clear()
    this.wear.clear()
    this.seenOperations.clear()
    this.savedRooms.clear()
    this.important=true
    this.lastConnected=Date.now()
    if(this.history) for(const [id,{character}] of this.persistent) this.expeditionBags.set(id,structuredClone(character.bag))
    for (const [id, character] of this.guests) this.expeditionBags.set(id, structuredClone(character.bag))
    this.simulation = new Simulation(undefined, this.enemies, this.enemies, nextLab, this.expedition)
    // Party size is locked here; checkpoints carry the scaled actors through reconnects and restarts.
    // Depth (1-based) is locked with the party: a failed run repeats the same depth and scale.
    const depth = this.sharedCamp ? this.depth + 1 : 1
    if (this.simulation.lab.dungeon) this.simulation.reinforce(reinforcements(this.simulation.lab, this.members.size, undefined, depth))
    applyPartyScale(this.simulation.actors, this.members.size)
    this.simulation.hazardScale = applyDepthScale(this.simulation.actors, depth).trap
    // Reward policy (option D since Alpha.12) is locked with the run; restore keeps the journaled policy.
    this.simulation.rewards = rewardPolicy()
    for (const [memberId, member] of this.members) {
      member.inputs.length = 0
      member.held = undefined
      member.ack = member.seen
      member.last = 0
      this.spawn(memberId, member.slot, member.kit)
    }
  }
  remove(id: string) {
    const member = this.members.get(id)
    if (member) this.repository.release(member.identity.characterId, member.identity.sessionId)
    this.persistent.get(id)?.release()
    this.persistent.delete(id)
    this.guests.delete(id)
    this.guestStashes.delete(id)
    this.members.delete(id)
    const i = this.simulation.actors.findIndex(a => a.id === id)
    if (i >= 0) this.simulation.actors.splice(i, 1)
    if (this.host === id) this.host = [...this.members.values()].find(m => m.connected)?.id ?? this.members.keys().next().value ?? ''
  }
  disconnect(id: string, expires: number) {
    const member = this.members.get(id)
    if (!member) return
    member.connected = false
    if(!this.connected) this.lastConnected=Date.now()
    member.expires = expires
    member.inputs.length = 0
    member.held = undefined
  }
  resume(token: string, now: number) {
    const member = [...this.members.values()].find(value => value.token === token)
    if (!member || member.connected || member.expires <= now) return
    member.connected = true
    this.lastConnected=Date.now()
    member.expires = 0
    return member.id
  }
  revoke(token: string) {
    const member = [...this.members.values()].find(value => value.token === token)
    if (!member) return false
    if(this.expedition){ this.disconnect(member.id,0);member.token='' }
    else this.remove(member.id)
    return true
  }
  prune(now: number) {
    if(this.expedition){
      const current = this.members.get(this.host)
      if(this.temporaryRpg && current && !current.connected && current.expires <= now)
        this.host = [...this.members.values()].find(member=>member.connected)?.id ?? this.host
      return
    }
    for (const [id, member] of this.members) if (!member.connected && member.expires <= now) this.remove(id)
  }
  dispose() { for (const id of this.members.keys()) this.remove(id); this.history?.release() }
  input(id: string, packet: Move) {
    const member = this.members.get(id)
    if (this.stage === 'lobby' || this.result !== 'active' || !member?.connected || packet.sequence <= member.seen || (packet.epoch !== undefined && packet.epoch !== this.epoch)) return
    member.seen = packet.sequence
    if (member.inputs.length >= INPUT_MAX) member.inputs.shift()
    member.inputs.push(packet)
  }
  step() {
    if (this.stage === 'lobby' || this.result !== 'active' || (this.expedition&&!this.connected)) return
    const start = performance.now()
    const commands = new Map<string, Command>()
    for (const [id, member] of this.members) {
      if (!member.connected) continue
      const frame = member.inputs.shift()
      if (!frame) {
        if (member.held && this.simulation.tick - member.last < 22) commands.set(id, member.held)
        continue
      }
      const actor = this.simulation.actors.find(a => a.id === id)!
      const target = frame.targetId && this.simulation.actors.find(a => a.id === frame.targetId && !party(a) && a.hp > 0)
      const targetYaw = target && Math.hypot(target.x - actor.x, target.z - actor.z) < 21 &&
        clipSegment({ x: actor.x, z: actor.z, y: actor.y + 1.4 }, { x: target.x, z: target.z, y: target.y + 1.4 }, this.simulation.walls, 0) === 1
        ? heading(target.x - actor.x, target.z - actor.z) : undefined
      const held = { x: frame.x, z: frame.z, block: this.stage === 'playing' && frame.block, walk: frame.walk, sprint: frame.sprint, facingYaw: frame.facingYaw, targetYaw, draw: this.stage==='playing'&&frame.draw==='hold'?'hold' as const:undefined, aimPitch:frame.aimPitch }
      member.last = this.simulation.tick
      member.ack = frame.sequence
      member.held = held
      commands.set(id, this.stage === 'camp' ? held : { ...held, attack: frame.attack, draw:frame.draw, dodge: frame.dodge, parry: frame.parry, technique: frame.technique, aimPitch:frame.aimPitch, interact: frame.interact })
    }
    this.simulation.step(commands,(actor,drop)=>{
      const bag=this.expeditionBags.get(actor.id), character=this.avatar(actor.id)
      if(!bag||!character||!drop.item)return false
      const instance=drop.instance??rollQuality({id:this.runId+':'+drop.id,template:drop.item,durability:100},
        this.simulation.lab.seed,drop.id,this.depth)
      const capacity=bagCapacity(character.gear)
      if(!storeStack(bag,instance,capacity))return false
      actor.bagSpace=capacity-bag.length
      this.syncAmmo(actor,bag)
      return true
    })
    if(this.expedition)for(const id of commands.keys()){
      const actor=this.position(id)!
      const cell=roomAt(this.simulation.lab.dungeon,actor)?.id
      if(this.savedRooms.get(id)!==cell){this.savedRooms.set(id,cell);this.important=true}
    }
    if (this.stage === 'camp') { this.tickMs = performance.now()-start; return }
    const humans = this.simulation.actors.filter(actor => actor.kind === 'human')
    if (humans.length && humans.every(actor => actor.hp <= 0)) this.result = 'failed'
    else if (this.simulation.escaped.size) {
      this.result = 'success'
      if(!this.expedition) this.history?.complete(this.runId,this.depth)
      for (const human of humans) this.award(human.id, XP_CLEAR, 'clear')
    }
    if (this.result !== 'active' && !this.expedition) for (const human of humans) {
      this.persistent.get(human.id)?.persist(this.runId + ':gold', 0,
        this.result === 'success' ? human.gold : Math.floor(human.gold / 2))
    }
    for (const e of this.simulation.events) {
      const { type, x, y, z, source, target, yaw, region, amount } = e
      if(this.expedition){
        if(source&&type==='ammo'&&e.item){
          const bag=this.expeditionBags.get(source)
          const ammo=bag?.find(item=>item.template===e.item)
          if(bag&&ammo) {
            const previousSlots=bag.length
            takeStack(bag,ammo.id,1,randomUUID())
            const actor=this.position(source)!
            actor.bagSpace=(actor.bagSpace??0) + previousSlots - bag.length
            this.syncAmmo(actor,bag)
            this.wear.set(source,Math.min(100,(this.wear.get(source)??0)+1))
            this.important=true
          }
        }
        if(source&&type==='fieldRepair'){
          this.wear.set(source,Math.max(0,(this.wear.get(source)??0)-(amount??0)))
          this.important=true
        }
        if(source && type==='swing' && this.expeditionBags.has(source))
          this.wear.set(source,Math.min(100,(this.wear.get(source)??0)+1))
        if(['loot','item','death','door','chest','key','disarm','break','exit','revive','regenerate','forceDoor','summon','boss-phase'].includes(type)) this.important=true
      }
      if (type === 'death' && source && target && !this.scored.has(target)) {
        const enemy = this.simulation.actors.find(actor => actor.id === target)
        if (enemy && rewardable(enemy) && enemy.kind!=='human') {
          this.scored.add(target)
          const xp = Math.round((enemy.role ? ENEMIES[enemy.role].xp : XP_KILL[enemy.kind]) * (enemy.rewardScale ?? 1))
          const killer = this.simulation.actors.find(actor => actor.id === source)
          // Contribution split (shipped since Alpha.12, locked per run): killer first (summon kills credit the owner,
          // see the death event), then everyone with a real contribution in the window. Total is conserved.
          if (this.simulation.rewards.xp === 'contribution' && killer?.kind === 'human')
            for (const [player, amount] of shareOut(xp, this.simulation.contributors(killer))) this.award(player, amount, target)
          else this.award(source, xp, target)
        }
      }
      this.events.push({ id: ++this.eventID, type, x:eventPosition(x), y:y?eventPosition(y):undefined,
        z:eventPosition(z), source, target, yaw:eventPosition(yaw), region, amount, ...(type==='loot'&&e.shares?{shares:e.shares}:{}) })
    }
    if (this.temporaryRpg && this.result !== 'active') for (const human of humans) {
      const character = this.guests.get(human.id), bag = this.expeditionBags.get(human.id)
      if (!character || !bag) continue
      const priorLevel = levelForXp(character.xp)
      character.xp = Math.min(100_000_000, character.xp + (this.gained.get(human.id) ?? 0))
      character.sp += (levelForXp(character.xp) - priorLevel) * 2
      character.gold = Math.min(100_000_000, character.gold + (this.result === 'success' ? human.gold : Math.floor(human.gold / 2)))
      character.bag = bag.slice()
      if (human.rpg?.mastery) character.mastery = structuredClone(human.rpg.mastery)
      const weapon = character.gear.right
      if (weapon) weapon.durability = Math.max(0, weapon.durability - (this.wear.get(human.id) ?? 0))
    }
    if (this.events.length > 36) this.events.splice(0, this.events.length - 36)
    this.tickMs = performance.now() - start
  }
  private award(player: string, xp: number, source: string) {
    const member = this.members.get(player)
    if (!member) return
    const character = this.repository.load(member.identity.characterId)
    if (character) this.repository.put({ ...character, xp: character.xp + xp })
    if(this.expedition){this.gained.set(player,(this.gained.get(player)??0)+xp);return}
    this.persistent.get(player)?.persist(this.runId + ':' + source, xp, 0)
  }
  peers(): Peer[] {
    return this.simulation.actors.map(actor => ({
      ...Object.fromEntries(ACTOR_FIELDS.map(key => {
        const value=actor[key], scale=visualScale[key]
        return [key,scale&&typeof value==='number'?Math.round(value*scale)/scale:value]
      })),
      ...(actor.rpg ? {skillTimers:[actor.rpg.raceCooldown ? this.simulation.tick+actor.rpg.raceCooldown : 0,
        actor.rpg.classCooldown ? this.simulation.tick+actor.rpg.classCooldown : 0,
        ...[0,1].map(slot=>{
          const id=actor.rpg?.abilities?.[slot]
          // A root technique placed in Z/X shares the G cooldown; publish that timer for the slot too.
          if(id&&actor.rpg?.technique&&id===ROOT_TECHNIQUE[actor.rpg.technique])return actor.rpg.classCooldown?this.simulation.tick+actor.rpg.classCooldown:0
          const ready=id?actor.rpg?.abilityReady?.[id]??0:0
          return ready>this.simulation.tick?ready:0
        })].join('/')}:{}),
      ack: this.members.get(actor.id)?.ack ?? 0
    }) as Peer)
  }
  snapshot(room: string): Snapshot {
    const { dungeon, seed } = this.simulation.lab
    const camp = this.stage === 'camp' ? { depth:this.depth,selected:this.choice,
      options:this.routes().map(route => ({title:route.title, preview:routePreview(route)})) } : undefined
    const roomInfo = this.setup && {...this.setup, worldName:this.history?.world.name ?? this.setup.worldName, verified:Boolean(this.history), depth:this.depth, accepting:this.accepting}
    return { type: 'snapshot', camp, roomInfo, temporaryRpg:this.temporaryRpg, durable:this.expedition && !this.temporaryRpg, runId:this.expedition?this.runId:undefined, result: this.result, sequence: ++this.sequence, tick: this.simulation.tick, epoch: this.epoch, room,
      stage: this.stage, host: this.host, members: [...this.members.values()].map(({ id, name, kit, ready, connected, identity }) => {
        const xp = this.repository.load(identity.characterId)?.xp ?? 0
        const character = this.avatar(id)
        const avatar = character && { race: character.race, look: character.look, gear: character.gear, root: character.root }
        return { id, name, kit: kit === 'armor' ? 'farmer' : kit, ready, connected, xp, level: levelForXp(xp), skills:character?.skills, activeSkills:character?activeSlots(character):undefined, avatar }
      }),
      world: { kind: camp ? 'camp' : dungeon ? 'dungeon' : 'lab', seed, generator: dungeon?.version ?? 0, checksum: dungeon?.checksum, options: dungeon?.options },
      open: [...this.simulation.open], keys: [...this.simulation.keys], escaped: [...this.simulation.escaped],
      peers: this.peers(), broken: [...this.simulation.broken], drops: this.simulation.drops.slice(), projectiles:this.simulation.projectiles.map(lightProjectile), events: this.events.slice(), tickMs: this.tickMs }
  }
}

import { CAMP_POINTS } from '../../shared/rpg/camp.js'
import { routesFor, routePreview } from '../../shared/rpg/routes.js'
import { dungeonLab } from '../../shared/world/dungeon.js'
import { dungeonOptions } from '../../shared/world/dungeon-options.js'
import { ENEMIES } from '../../shared/combat/enemies.js'
import type { Character, World } from '../../shared/rpg/save.js'
import { configureCharacter } from '../../shared/combat/character.js'
import { randomUUID } from 'node:crypto'
import { MemoryCharacters } from '../persistence/characters.js'
import { levelForXp, XP_CLEAR, XP_KILL } from '../../shared/rpg/progression.js'
import { Simulation, type Command } from '../../shared/combat/simulation.js'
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
export class Room {
  simulation: Simulation
  private readonly repository = new MemoryCharacters()
  private readonly worldId: string
  private readonly persistent = new Map<string, Progress>()
  private runId = randomUUID()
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
  constructor(playing = true, private enemies = false, private lab?: Lab, private sharedCamp = false, private history?: WorldProgress) {
    this.worldId = history?.world.id ?? randomUUID()
    this.depth = history?.world.depth ?? 0
    this.stage = sharedCamp ? 'camp' : playing ? 'playing' : 'lobby'
    this.simulation = new Simulation(undefined, !sharedCamp && enemies, !sharedCamp && enemies, sharedCamp ? undefined : lab)
  }
  get size() { return this.members.size }
  add(id: string, name = 'Gezgin', kit: Kit = 'armor', token = id, progress?: Progress) {
    let slot = 0
    const taken = new Set([...this.members.values()].map(m => m.slot))
    while (taken.has(slot)) slot++
    const identity = { sessionId: randomUUID(), characterId: progress?.character.id ?? randomUUID(), worldId: this.worldId }
    if (progress) this.persistent.set(id, progress)
    this.repository.put({ id: identity.characterId, ownerId: id, xp: progress?.character.xp ?? 0 })
    this.repository.acquire(identity.characterId, id, identity.sessionId)
    this.members.set(id, { identity, id, name, kit, slot, ack: 0, seen: 0, last: 0, inputs: [], ready: false, connected: true, expires: 0, token })
    if (!this.host) this.host = id
    this.spawn(id, slot, kit)
  }
  identity(id: string) { return this.members.get(id)!.identity }
  private spawn(id: string, slot: number, kit: Kit) {
    const spawn = this.simulation.lab.spawn
    const actor = this.simulation.addPlayer(id, { x: spawn.x + (slot % 2) * 2.2, z: spawn.z - Math.floor(slot / 2) * 1.6 }, kit)
    const character = this.persistent.get(id)?.character
    if (character) configureCharacter(actor,character)
  }
  ready(id: string, ready: boolean) {
    const member = this.members.get(id)
    if (member && (this.stage === 'lobby' || this.stage === 'camp')) member.ready = ready
  }
  private routes() {
    if (this.routeCache?.depth === this.depth) return this.routeCache.routes
    const world = this.history?.world ?? { v:1,id:this.worldId,name:'Abyss',seed:this.lab?.seed ?? 0,
      generator:this.lab?.dungeon?.version ?? 3,options:this.lab?.dungeon?.options ?? dungeonOptions({}),wins:this.depth }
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
    this.stage = 'camp'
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
    if (this.stage === 'camp') {
      const portal = CAMP_POINTS[0], host = this.simulation.actors.find(actor => actor.id === id)
      if (!host || Math.hypot(host.x-portal.x,host.z-portal.z) > 1.65) return 'ready' as const
    }
    this.stage = 'playing'
    this.epoch++
    this.runId = randomUUID()
    this.result = 'active'
    this.events = []
    this.scored.clear()
    const choice = this.sharedCamp && this.routes()[this.choice]
    const nextLab = choice ? dungeonLab(choice.seed, choice.options) : this.lab
    this.simulation = new Simulation(undefined, this.enemies, this.enemies, nextLab)
    for (const boss of this.simulation.actors.filter(actor => actor.role === 'boss')) {
      boss.hp = boss.maxHp = Math.round(boss.maxHp * (1 + Math.max(0,this.members.size-1) * .16))
    }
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
    this.members.delete(id)
    const i = this.simulation.actors.findIndex(a => a.id === id)
    if (i >= 0) this.simulation.actors.splice(i, 1)
    if (this.host === id) this.host = [...this.members.values()].find(m => m.connected)?.id ?? this.members.keys().next().value ?? ''
  }
  disconnect(id: string, expires: number) {
    const member = this.members.get(id)
    if (!member) return
    member.connected = false
    member.expires = expires
    member.inputs.length = 0
    member.held = undefined
  }
  resume(token: string, now: number) {
    const member = [...this.members.values()].find(value => value.token === token)
    if (!member || member.connected || member.expires <= now) return
    member.connected = true
    member.expires = 0
    return member.id
  }
  revoke(token: string) {
    const member = [...this.members.values()].find(value => value.token === token)
    if (!member) return false
    this.remove(member.id)
    return true
  }
  prune(now: number) {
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
    if (this.stage === 'lobby' || this.result !== 'active') return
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
      const target = frame.targetId && this.simulation.actors.find(a => a.id === frame.targetId && a.kind !== 'human' && a.hp > 0)
      const targetYaw = target && Math.hypot(target.x - actor.x, target.z - actor.z) < 21 &&
        clipSegment({ x: actor.x, z: actor.z, y: actor.y + 1.4 }, { x: target.x, z: target.z, y: target.y + 1.4 }, this.simulation.walls, 0) === 1
        ? heading(target.x - actor.x, target.z - actor.z) : undefined
      const held = { x: frame.x, z: frame.z, block: this.stage === 'playing' && frame.block, walk: frame.walk, sprint: frame.sprint, facingYaw: frame.facingYaw, targetYaw }
      member.last = this.simulation.tick
      member.ack = frame.sequence
      member.held = held
      commands.set(id, this.stage === 'camp' ? held : { ...held, attack: frame.attack, dodge: frame.dodge, parry: frame.parry, technique: frame.technique, interact: frame.interact })
    }
    this.simulation.step(commands)
    if (this.stage === 'camp') { this.tickMs = performance.now()-start; return }
    const humans = this.simulation.actors.filter(actor => actor.kind === 'human')
    if (humans.length && humans.every(actor => actor.hp <= 0)) this.result = 'failed'
    else if (this.simulation.escaped.size) {
      this.result = 'success'
      this.history?.complete(this.runId,this.depth)
      for (const human of humans) this.award(human.id, XP_CLEAR, 'clear')
    }
    if (this.result !== 'active') for (const human of humans) {
      this.persistent.get(human.id)?.persist(this.runId + ':gold', 0,
        this.result === 'success' ? human.gold : Math.floor(human.gold / 2))
    }
    for (const e of this.simulation.events) {
      const { type, x, z, source, target, yaw, region, amount } = e
      if (type === 'death' && source && target && !this.scored.has(target)) {
        const enemy = this.simulation.actors.find(actor => actor.id === target)
        if (enemy && enemy.kind !== 'human') {
          this.scored.add(target)
          this.award(source, enemy.role ? ENEMIES[enemy.role].xp : XP_KILL[enemy.kind], target)
        }
      }
      this.events.push({ id: ++this.eventID, type, x, z, source, target, yaw, region, amount })
    }
    if (this.events.length > 36) this.events.splice(0, this.events.length - 36)
    this.tickMs = performance.now() - start
  }
  private award(player: string, xp: number, source: string) {
    const member = this.members.get(player)
    if (!member) return
    const character = this.repository.load(member.identity.characterId)
    if (character) this.repository.put({ ...character, xp: character.xp + xp })
    this.persistent.get(player)?.persist(this.runId + ':' + source, xp, 0)
  }
  peers(): Peer[] {
    return this.simulation.actors.map(actor => ({
      ...Object.fromEntries(ACTOR_FIELDS.map(key => [key, actor[key]])),
      ack: this.members.get(actor.id)?.ack ?? 0
    }) as Peer)
  }
  snapshot(room: string): Snapshot {
    const { dungeon, seed } = this.simulation.lab
    const camp = this.stage === 'camp' ? { depth:this.depth,selected:this.choice,
      options:this.routes().map(route => ({title:route.title, preview:routePreview(route)})) } : undefined
    return { type: 'snapshot', camp, result: this.result, sequence: ++this.sequence, tick: this.simulation.tick, epoch: this.epoch, room,
      stage: this.stage, host: this.host, members: [...this.members.values()].map(({ id, name, kit, ready, connected, identity }) => {
        const xp = this.repository.load(identity.characterId)?.xp ?? 0
        const character = this.persistent.get(id)?.character
        const avatar = character && { race: character.race, look: character.look, gear: character.gear, root: character.root }
        return { id, name, kit: kit === 'armor' ? 'farmer' : kit, ready, connected, xp, level: levelForXp(xp), avatar }
      }),
      world: { kind: camp ? 'camp' : dungeon ? 'dungeon' : 'lab', seed, generator: dungeon?.version ?? 0, checksum: dungeon?.checksum, options: dungeon?.options },
      open: [...this.simulation.open], keys: [...this.simulation.keys], escaped: [...this.simulation.escaped],
      peers: this.peers(), broken: [...this.simulation.broken], drops: this.simulation.drops.slice(), events: this.events.slice(), tickMs: this.tickMs }
  }
}

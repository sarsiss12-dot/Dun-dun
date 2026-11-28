import { Simulation, type Command } from '../../shared/combat/simulation.js'
import { heading } from '../../shared/combat/rules.js'
import { clipSegment } from '../../shared/world/collision.js'
import type { Lab } from '../../shared/world/lab.js'
import type { Kit } from '../../shared/characters/kit.js'
import { ACTOR_FIELDS, type EventEnvelope, type Member, type Move, type Peer, type Snapshot } from '../../shared/protocol/messages.js'

interface Participant extends Omit<Member, 'kit'> {
  kit: Kit; slot: number; ack: number; seen: number; last: number; held?: Command
  inputs: Move[]; expires: number; token: string
}
const INPUT_MAX = 24
export class Room {
  simulation: Simulation
  private members = new Map<string, Participant>()
  private events: EventEnvelope[] = []
  private eventID = 0
  private sequence = 0
  private epoch = 0
  private tickMs = 0
  host = ''
  stage: Snapshot['stage']
  constructor(playing = true, private enemies = false, private lab?: Lab) {
    this.stage = playing ? 'playing' : 'lobby'
    this.simulation = new Simulation(undefined, enemies, enemies, lab)
  }
  get size() { return this.members.size }
  add(id: string, name = 'Gezgin', kit: Kit = 'armor', token = id) {
    let slot = 0
    const taken = new Set([...this.members.values()].map(m => m.slot))
    while (taken.has(slot)) slot++
    this.members.set(id, { id, name, kit, slot, ack: 0, seen: 0, last: 0, inputs: [], ready: false, connected: true, expires: 0, token })
    if (!this.host) this.host = id
    this.spawn(id, slot, kit)
  }
  private spawn(id: string, slot: number, kit: Kit) {
    const spawn = this.simulation.lab.spawn
    this.simulation.addPlayer(id, { x: spawn.x + (slot % 2) * 2.2, z: spawn.z - Math.floor(slot / 2) * 1.6 }, kit)
  }
  ready(id: string, ready: boolean) {
    const member = this.members.get(id)
    if (member && this.stage === 'lobby') member.ready = ready
  }
  start(id: string, reset = false) {
    if (id !== this.host) return 'host' as const
    if (!reset && (this.stage !== 'lobby' || [...this.members.values()].some(m => !m.ready || !m.connected))) return 'ready' as const
    if (reset && this.stage !== 'playing') return 'ready' as const
    this.stage = 'playing'
    this.epoch++
    this.events = []
    this.simulation = new Simulation(undefined, this.enemies, this.enemies, this.lab)
    for (const [memberId, member] of this.members) {
      member.inputs.length = 0
      member.held = undefined
      member.ack = member.seen
      member.last = 0
      this.spawn(memberId, member.slot, member.kit)
    }
  }
  remove(id: string) {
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
  prune(now: number) {
    for (const [id, member] of this.members) if (!member.connected && member.expires <= now) this.remove(id)
  }
  input(id: string, packet: Move) {
    const member = this.members.get(id)
    if (this.stage !== 'playing' || !member?.connected || packet.sequence <= member.seen || (packet.epoch !== undefined && packet.epoch !== this.epoch)) return
    member.seen = packet.sequence
    if (member.inputs.length >= INPUT_MAX) member.inputs.shift()
    member.inputs.push(packet)
  }
  step() {
    if (this.stage !== 'playing') return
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
        clipSegment({ x: actor.x, z: actor.z, y: 1.4 }, { x: target.x, z: target.z, y: 1.4 }, this.simulation.walls, 0) === 1
        ? heading(target.x - actor.x, target.z - actor.z) : undefined
      const held = { x: frame.x, z: frame.z, block: frame.block, walk: frame.walk, sprint: frame.sprint, facingYaw: frame.facingYaw, targetYaw }
      member.last = this.simulation.tick
      member.ack = frame.sequence
      member.held = held
      commands.set(id, { ...held, attack: frame.attack, dodge: frame.dodge, parry: frame.parry, interact: frame.interact })
    }
    this.simulation.step(commands)
    for (const e of this.simulation.events) {
      const { type, x, z, source, target, yaw, region, amount } = e
      this.events.push({ id: ++this.eventID, type, x, z, source, target, yaw, region, amount })
    }
    if (this.events.length > 36) this.events.splice(0, this.events.length - 36)
    this.tickMs = performance.now() - start
  }
  peers(): Peer[] {
    return this.simulation.actors.map(actor => ({
      ...Object.fromEntries(ACTOR_FIELDS.map(key => [key, actor[key]])),
      ack: this.members.get(actor.id)?.ack ?? 0
    }) as Peer)
  }
  snapshot(room: string): Snapshot {
    const { dungeon, seed } = this.simulation.lab
    return { type: 'snapshot', sequence: ++this.sequence, tick: this.simulation.tick, epoch: this.epoch, room,
      stage: this.stage, host: this.host, members: [...this.members.values()].map(({ id, name, kit, ready, connected }) =>
        ({ id, name, kit: kit === 'armor' ? 'farmer' : kit, ready, connected })),
      world: { kind: dungeon ? 'dungeon' : 'lab', seed, generator: dungeon?.version ?? 0, checksum: dungeon?.checksum },
      open: [...this.simulation.open], keys: [...this.simulation.keys], escaped: [...this.simulation.escaped],
      peers: this.peers(), broken: [...this.simulation.broken], drops: this.simulation.drops, events: this.events, tickMs: this.tickMs }
  }
}

import { guestTemplate, roomSetup, type GuestTemplate, type RoomSetup } from '../rpg/guest.js'
import type { ProjectileView } from '../combat/projectiles.js'
import { economyCommand, type EconomyCommand, type EconomyPacket } from './economy.js'
import type { Character } from '../rpg/save.js'
import { dungeonOptions, type DungeonOptions } from '../world/dungeon-options.js'
import type { Delta } from './delta.js'
import { isRootKit, type RootKit } from '../characters/kit.js'
import type { Actor, CombatEvent, Command, Simulation } from '../combat/simulation.js'

export const PROTOCOL = 8
export const MAX_PEERS = 4
export const SNAPSHOT_HZ = 20
export const ROOM_GRACE_MS = 30_000
export interface Join { type: 'join'; v: number; room: string; mode: 'create' | 'join' | 'resume'; name: string; kit: RootKit; token?: string; characterId?: string; worldId?: string; world?: WorldKind; seed?: number; options?: DungeonOptions; guest?: GuestTemplate; setup?: RoomSetup }
export interface Move extends Omit<Command, 'targetYaw'> {
  type: 'input'; sequence: number; epoch?: number; snapshotAck?: number; targetId?: string
}
export const ACTOR_FIELDS = ['id', 'kind', 'role', 'pattern', 'kit', 'swingKit', 'x', 'z', 'y', 'fall', 'yaw', 'attackYaw', 'hp', 'maxHp', 'stamina',
  'posture', 'action', 'elapsed', 'regen', 'cooldown', 'speed', 'motionX', 'motionZ', 'dodgeX', 'dodgeZ', 'gait', 'stride', 'gold', 'mana', 'maxMana', 'maxStamina', 'limbs', 'drawTicks', 'weaponFamily', 'summon', 'phase', 'alert', 'combo', 'skillTimers'] as const
export type Peer = Pick<Actor, typeof ACTOR_FIELDS[number]> & { ack: number }
export type EventEnvelope = { id: number } & CombatEvent
export interface Member { id: string; name: string; kit: RootKit; ready: boolean; connected: boolean; xp: number; level: number; skills?:string[]; activeSkills?:(string|null)[]; avatar?: Pick<Character, 'race' | 'look' | 'gear' | 'root'> }
export type WorldKind = 'lab' | 'dungeon' | 'camp'
export interface WorldDescriptor { kind: WorldKind; seed: number; generator: number; checksum?: string; options?: DungeonOptions }
export type RunResult = 'active' | 'success' | 'failed'
export interface Snapshot {
  projectiles?:ProjectileView[]
  roomInfo?: RoomSetup & { verified: boolean; depth: number; accepting: boolean }
  temporaryRpg?:boolean
  durable?:boolean
  runId?:string
  result: RunResult
  camp?: { depth: number; selected: number; options: { title: string; preview: string }[] }
  type: 'snapshot'; sequence: number; tick: number; epoch: number; room: string
  stage: 'lobby' | 'camp' | 'playing'; host: string; members: Member[]; peers: Peer[]
  world: WorldDescriptor; open: number[]; keys: number[]; escaped: string[]; broken: number[]; drops: Simulation['drops']; events: EventEnvelope[]; tickMs: number
}
export type ErrorCode = 'protocol' | 'room' | 'full' | 'capacity' | 'session' | 'host' | 'ready' | 'input' | 'storage' | 'selection' | 'active' | 'private'
export interface GuestIdentity { sessionId: string; characterId: string; worldId: string }
export type ServerMessage =
  | { type: 'welcome'; v: number; id: string; room: string; token: string; identity: GuestIdentity }
  | Snapshot | Delta | EconomyPacket
  | { type: 'error'; code: ErrorCode }
  | { type: 'pong'; nonce: number; tick: number }
export type ClientMessage = Join | Move | EconomyCommand | { type: 'ready'; ready: boolean } | { type: 'start' } | { type: 'reset' } |
  { type: 'access'; accepting: boolean } | { type: 'camp-return' } | { type: 'route'; index: number } | { type: 'leave' } | { type: 'ping'; nonce: number } | { type: 'resync' }

const sequence = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const coordinate = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= 1.001
const flags = ['block', 'sprint', 'walk', 'dodge', 'parry', 'interact'] as const
export function decode(input: string): ClientMessage | undefined {
  try {
    const v = JSON.parse(input)
    if (v?.type === 'join' && Number.isInteger(v.v) && typeof v.room === 'string') {
      if (v.v === PROTOCOL && (!['create', 'join', 'resume'].includes(v.mode) || !isRootKit(v.kit) ||
        typeof v.name !== 'string' || v.name.length > 24 ||
        (v.characterId !== undefined && (typeof v.characterId !== 'string' || !/^[a-f0-9-]{36}$/.test(v.characterId))) ||
        (v.worldId !== undefined && (typeof v.worldId !== 'string' || !/^[a-f0-9-]{36}$/.test(v.worldId) || v.world !== 'camp')) ||
        (v.world !== undefined && v.world !== 'lab' && v.world !== 'dungeon' && v.world !== 'camp') ||
        (v.seed !== undefined && (!sequence(v.seed) || v.seed > 0xffffffff)) ||
        (v.mode === 'resume' && (typeof v.token !== 'string' || !/^[a-f0-9-]{36}$/.test(v.token))))) return
      const guest = guestTemplate(v.guest), setup = roomSetup(v.setup)
      if (v.v === PROTOCOL && v.mode !== 'resume' && ((v.guest !== undefined && (!guest || v.characterId || v.worldId || (v.mode === 'create' && !setup))) ||
        (v.setup !== undefined && (!setup || v.mode !== 'create' || v.world !== 'camp' || (!guest && !v.worldId))))) return
      return { type: 'join', v: v.v, room: v.room.trim().toUpperCase(), mode: v.mode, name: v.name, kit: v.kit, token: v.token, characterId: v.characterId, worldId: v.worldId, world: v.world, seed: v.seed, options: v.options === undefined ? undefined : dungeonOptions(v.options), guest, setup }
    }
    if (v?.type === 'input' && sequence(v.sequence) && v.sequence > 0 && sequence(v.epoch) && coordinate(v.x) && coordinate(v.z)) {
      if ((v.snapshotAck !== undefined && !sequence(v.snapshotAck)) ||
        (v.facingYaw !== undefined && (typeof v.facingYaw !== 'number' || !Number.isFinite(v.facingYaw) || Math.abs(v.facingYaw) > Math.PI + .001)) ||
        (v.targetId !== undefined && (typeof v.targetId !== 'string' || !/^[\w-]{1,40}$/.test(v.targetId))) ||
        (v.technique !== undefined && !['class','race','primary','secondary'].includes(v.technique)) ||
        (v.aimPitch !== undefined && (!coordinate(v.aimPitch)||Math.abs(v.aimPitch)>.851)) ||
        (v.draw !== undefined && !['hold','release','cancel'].includes(v.draw)) ||
        (v.attack !== undefined && v.attack !== 'light' && v.attack !== 'heavy') ||
        flags.some(key => v[key] !== undefined && typeof v[key] !== 'boolean')) return
      return { type: 'input', sequence: v.sequence, epoch: v.epoch, snapshotAck: v.snapshotAck, targetId: v.targetId, x: v.x, z: v.z,
        facingYaw: v.facingYaw, aimPitch:v.aimPitch, technique: v.technique, attack: v.attack, draw:v.draw, sprint: v.sprint, walk: v.walk, block: v.block, dodge: v.dodge, parry: v.parry, interact: v.interact }
    }
    if (v?.type === 'access' && typeof v.accepting === 'boolean') return { type:'access', accepting:v.accepting }
    if (v?.type === 'route' && [0,1,2].includes(v.index)) return { type: 'route', index: v.index }
    if (v?.type === 'ready' && typeof v.ready === 'boolean') return { type: 'ready', ready: v.ready }
    if (v?.type === 'start' || v?.type === 'reset' || v?.type === 'leave' || v?.type === 'camp-return' || v?.type === 'resync') return { type: v.type }
    if (v?.type === 'ping' && sequence(v.nonce)) return { type: 'ping', nonce: v.nonce }
    return economyCommand(v)
  } catch { /* Ignore malformed JSON. */ }
}

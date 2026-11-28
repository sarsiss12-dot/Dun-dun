import { isRootKit } from '../characters/kit.js'
import { RACES } from '../rpg/races.js'
import { REGIONS } from '../characters/body.js'
import { isConsumable, ITEMS } from '../rpg/items.js'
import type { Vec2 } from '../world/lab.js'
import type { Actor, Simulation } from './simulation.js'

type SavedActor = Omit<Actor, 'targets'> & { targets: string[] }
type Focus = [string, { id: string; until: number }]
export interface SimCheckpoint {
  tick: number
  random: number
  actors: SavedActor[]
  broken: number[]
  open: number[]
  keys: number[]
  escaped: string[]
  drops: Simulation['drops']
  threatened: Focus[]
  focuses: Focus[]
  lostSight?: [string,{ point:Vec2; until:number }][]
  pursuit?: [string,{ point?:Vec2; until:number; gates:number }][]
  gateRevision?: number
}
const finite = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= 1e9
const integer = (value: unknown, max = 1e9) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= max
const strings = (value: unknown, max = 100) => Array.isArray(value) && value.length <= max && value.every(id => typeof id === 'string' && /^[\w:-]{1,96}$/.test(id))
const ids = (value: unknown) => Array.isArray(value) && value.length <= 256 && value.every(id => integer(id, 10_000)) && new Set(value).size === value.length
const points = ['x','z','y','fall','yaw','hp','maxHp','stamina','posture','speed','motionX','motionZ','dodgeX','dodgeZ','attackYaw'] as const
const timers = ['pattern','strikes','elapsed','regen','cooldown','gold'] as const
const optional = ['bagSpace','maxStamina','staminaRate','damageScale','defense','dodgeScale','mobility','mana','maxMana'] as const
const actions = ['idle','light','heavy','enemy','dodge','block','parry','hit','stagger','cast','consume','dead']
const gaits = ['idle','walk','run','sprint','combat','strafe']
const isKit = (value: unknown) => value === 'armor' || isRootKit(value)
const focusList = (list: unknown) => Array.isArray(list) && list.length <= 100 && list.every(entry =>
  Array.isArray(entry) && entry.length === 2 && strings([entry[0], entry[1]?.id]) && integer(entry[1]?.until))

const point = (value: Vec2 | undefined) => value && finite(value.x) && finite(value.z)

export function validCheckpoint(value: unknown): value is SimCheckpoint {
  if (!value || typeof value !== 'object') return false
  const s = value as SimCheckpoint
  if (!integer(s.tick) || !integer(s.random, 0xffffffff) || !ids(s.broken) || !ids(s.open) || !ids(s.keys) ||
      !strings(s.escaped) || !focusList(s.threatened) || !focusList(s.focuses)) return false
  if (s.gateRevision !== undefined && !integer(s.gateRevision)) return false
  if (s.lostSight !== undefined && (!Array.isArray(s.lostSight) || s.lostSight.length > 100 ||
    !s.lostSight.every(entry => Array.isArray(entry) && strings([entry[0]]) && point(entry[1]?.point) && integer(entry[1]?.until)))) return false
  if (s.pursuit !== undefined && (!Array.isArray(s.pursuit) || s.pursuit.length > 100 ||
    !s.pursuit.every(entry => Array.isArray(entry) && strings([entry[0]]) && integer(entry[1]?.until) &&
      integer(entry[1]?.gates) && (!entry[1].point || point(entry[1].point))))) return false
  if (!Array.isArray(s.actors) || s.actors.length < 1 || s.actors.length > 100 ||
      !strings(s.actors.map(a => a?.id)) || new Set(s.actors.map(a => a.id)).size !== s.actors.length) return false
  if (!s.actors.every(a => points.every(key => finite(a[key])) && timers.every(key => integer(a[key])) &&
      optional.every(key => a[key] === undefined || finite(a[key])) && finite(a.stride) && a.hp >= 0 && a.hp <= a.maxHp &&
      a.stamina >= -1 && actions.includes(a.action) && gaits.includes(a.gait) && isKit(a.kit) && isKit(a.swingKit) &&
      typeof a.alert === 'boolean' && (!a.rpg || (Object.hasOwn(RACES,a.rpg.race) &&
        (a.rpg.technique === undefined || isRootKit(a.rpg.technique)) && finite(a.rpg.manaRate) && finite(a.rpg.spellPower) &&
        integer(a.rpg.classCooldown,10000) && integer(a.rpg.raceCooldown,10000) && integer(a.rpg.souls,5) &&
        (a.rpg.consuming === undefined || isConsumable(a.rpg.consuming)) &&
        (a.rpg.poison === undefined || integer(a.rpg.poison,600)) && (a.rpg.curse === undefined || integer(a.rpg.curse,600)) &&
        typeof a.rpg.empowered === 'boolean' && (a.rpg.spark === undefined || typeof a.rpg.spark === 'boolean'))) && strings(a.targets) && REGIONS.every(region => {
        const part = a.body?.[region]
        return part && ['healthy','wounded','lost'].includes(part.state) && finite(part.damage)
      }))) return false
  return Array.isArray(s.drops) && s.drops.length <= 256 && new Set(s.drops.map(d => d?.id)).size === s.drops.length &&
    s.drops.every(d => d && Number.isSafeInteger(d.id) && Math.abs(d.id) <= 10_000 && finite(d.x) && finite(d.z) && integer(d.amount) && (d.item === undefined || Object.hasOwn(ITEMS, d.item)) &&
      (!d.instance || (typeof d.instance.id === 'string' && /^[\w:-]{1,96}$/.test(d.instance.id) &&
        d.instance.template === d.item && integer(d.instance.durability,100) &&
        (d.instance.rank === undefined || integer(d.instance.rank,3)))))
}

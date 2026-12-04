import { GOLD_RULES, XP_RULES, type RewardPolicy } from './tuning.js'
import { validThreat, type ThreatEntry } from './threat.js'
import { PARTY_OWNER_LIMIT, SUMMON_LIMIT, SUMMONS } from './summons.js'
import { validQuality } from '../rpg/loot-quality.js'
import { WEAPON_MASTERY } from '../rpg/mastery.js'
import { PROJECTILE_DATA, PROJECTILE_LIMIT, type Projectile } from './projectiles.js'
import { ELITE_BY_ID } from '../rpg/advanced-abilities.js'
import { ROOT_TECHNIQUE } from '../rpg/skills.js'
import { GIFT_BY_ID } from '../rpg/specializations.js'
import { FAMILIES } from './weapon-families.js'
import { ENEMIES } from './enemies.js'
import { STATUS } from './status.js'
import { abilityAt, CLASS_PASSIVES } from '../rpg/class-abilities.js'
import { isRootKit } from '../characters/kit.js'
import { RACES } from '../rpg/races.js'
import { REGIONS } from '../characters/body.js'
import { isConsumable, ITEMS, validQuantity } from '../rpg/items.js'
import type { Vec2 } from '../world/lab.js'
import { isRangedCast, type Actor, type Simulation } from './simulation.js'

type SavedActor = Omit<Actor, 'targets'> & { targets: string[] }
type Focus = [string, { id: string; until: number }]
export interface SimCheckpoint {
  projectiles?:Projectile[]
  nextProjectile?:number
  nextSummon?:number
  tick: number
  random: number
  actors: SavedActor[]
  broken: number[]
  open: number[]
  keys: number[]
  escaped: string[]
  drops: Simulation['drops']
  threatened: Focus[]
  contribution?: [string, number][]
  rewards?: RewardPolicy
  focuses: Focus[]
  lostSight?: [string,{ point:Vec2; until:number; searched?:number }][]
  threat?: ThreatEntry[]
  pursuit?: [string,{ point?:Vec2; until:number; gates:number }][]
  gateRevision?: number
}
const finite = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= 1e9
const integer = (value: unknown, max = 1e9) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= max
const strings = (value: unknown, max = 100) => Array.isArray(value) && value.length <= max && value.every(id => typeof id === 'string' && /^[\w:-]{1,96}$/.test(id))
const ids = (value: unknown) => Array.isArray(value) && value.length <= 256 && value.every(id => integer(id, 10_000)) && new Set(value).size === value.length
const points = ['x','z','y','fall','yaw','hp','maxHp','stamina','posture','speed','motionX','motionZ','dodgeX','dodgeZ','attackYaw'] as const
const timers = ['pattern','strikes','elapsed','regen','cooldown','gold'] as const
const optional = ['bagSpace','maxStamina','staminaRate','damageScale','defense','dodgeScale','mobility','mana','maxMana','dodgeCost','rangedScale','trapWard','postureLimit','steady','rewardScale','tempo','minions','evadeWindow','evadeStamina','sealBreak'] as const
const actions = ['idle','light','heavy','enemy','dodge','block','parry','hit','stagger','cast','consume','dead']
const gaits = ['idle','walk','run','sprint','combat','strafe']
const isKit = (value: unknown) => value === 'armor' || isRootKit(value)
const focusList = (list: unknown) => Array.isArray(list) && list.length <= 100+SUMMON_LIMIT && list.every(entry =>
  Array.isArray(entry) && entry.length === 2 && strings([entry[0], entry[1]?.id]) && integer(entry[1]?.until))

const point = (value: Vec2 | undefined) => value && finite(value.x) && finite(value.z)

export function validCheckpoint(value: unknown): value is SimCheckpoint {
  if (!value || typeof value !== 'object') return false
  const s = value as SimCheckpoint
  if (!integer(s.tick) || !integer(s.random, 0xffffffff) || !ids(s.broken) || !ids(s.open) || !ids(s.keys) ||
      !strings(s.escaped) || !focusList(s.threatened) || !focusList(s.focuses)) return false
  if (s.contribution !== undefined && !(Array.isArray(s.contribution) && s.contribution.length <= 8 &&
    s.contribution.every(entry => Array.isArray(entry) && entry.length === 2 && strings([entry[0]]) && integer(entry[1])))) return false
  if (s.rewards !== undefined && !(typeof s.rewards === 'object' && s.rewards !== null && Object.keys(s.rewards).length === 2 &&
    GOLD_RULES.includes(s.rewards.gold) && XP_RULES.includes(s.rewards.xp))) return false
  if (s.nextSummon !== undefined && !integer(s.nextSummon)) return false
  if (s.nextProjectile !== undefined && !integer(s.nextProjectile)) return false
  if (s.projectiles !== undefined && (!Array.isArray(s.projectiles) || s.projectiles.length>PROJECTILE_LIMIT ||
    new Set(s.projectiles.map(shot=>shot?.id)).size!==s.projectiles.length || !s.projectiles.every(shot=>shot &&
      integer(shot.id) && shot.id<=(s.nextProjectile??0) && typeof shot.human==='boolean' && strings([shot.owner]) &&
      Object.hasOwn(PROJECTILE_DATA,shot.shot) && [shot.x,shot.y,shot.z,shot.vx,shot.vy,shot.vz,shot.damage,shot.posture].every(finite) &&
      integer(shot.ttl,420) && (!shot.effect || STATUS.includes(shot.effect)) &&
      (shot.duration===undefined || integer(shot.duration,720)) && (shot.power===undefined||finite(shot.power)) &&
      (shot.extraEffect===undefined||STATUS.includes(shot.extraEffect))&&(shot.extraDuration===undefined||integer(shot.extraDuration,720))&&
      (shot.extraPower===undefined||finite(shot.extraPower))))) return false
  if (s.gateRevision !== undefined && !integer(s.gateRevision)) return false
  if (s.lostSight !== undefined && (!Array.isArray(s.lostSight) || s.lostSight.length > 100+SUMMON_LIMIT ||
    !s.lostSight.every(entry => Array.isArray(entry) && strings([entry[0]]) && point(entry[1]?.point) && integer(entry[1]?.until) &&
      (entry[1].searched === undefined || integer(entry[1].searched, 2))))) return false
  if (s.threat !== undefined && !validThreat(s.threat, 100 + SUMMON_LIMIT)) return false
  if (s.pursuit !== undefined && (!Array.isArray(s.pursuit) || s.pursuit.length > 100+SUMMON_LIMIT ||
    !s.pursuit.every(entry => Array.isArray(entry) && strings([entry[0]]) && integer(entry[1]?.until) &&
      integer(entry[1]?.gates) && (!entry[1].point || point(entry[1].point))))) return false
  if (!Array.isArray(s.actors) || s.actors.length < 1 || s.actors.length > 100+SUMMON_LIMIT ||
      !strings(s.actors.map(a => a?.id),100+SUMMON_LIMIT) || new Set(s.actors.map(a => a.id)).size !== s.actors.length) return false
  const actors=new Map(s.actors.map(actor=>[actor.id,actor]))
  const spawned=s.actors.filter(actor=>actor.summon)
  if (spawned.length>SUMMON_LIMIT || s.actors.some(actor=>actor.id.startsWith('summon-')!==Boolean(actor.summon))) return false
  for (const actor of spawned) {
    const link=actor.summon!, owner=actors.get(link.owner)
    if (!owner||owner.summon||!Object.hasOwn(SUMMONS,link.kind)) return false
    const profile=SUMMONS[link.kind], serial=Number(actor.id.slice(7))
    if (actor.kind!=='guard'||actor.role!==profile.role||actor.maxHp!==profile.hp||
      (profile.side==='party')!==(owner.kind==='human')||!integer(serial,s.nextSummon??0)||serial===0||actor.id!=='summon-'+serial||
      !integer(link.expires)||link.expires<=s.tick||link.expires>s.tick+profile.lifetime||
      spawned.filter(other=>other.summon!.owner===owner.id).length>PARTY_OWNER_LIMIT||
      spawned.filter(other=>other.summon!.owner===owner.id&&other.summon!.kind===link.kind).length>profile.limit) return false
  }
  if (!s.actors.every(a => points.every(key => finite(a[key])) && timers.every(key => integer(a[key])) &&
      (a.weaponFamily===undefined||Object.hasOwn(FAMILIES,a.weaponFamily)) && (a.role===undefined||Object.hasOwn(ENEMIES,a.role)) && optional.every(key => a[key] === undefined || finite(a[key])) && finite(a.stride) && a.hp >= 0 && a.hp <= a.maxHp &&
      a.stamina >= -1 && actions.includes(a.action) && gaits.includes(a.gait) && isKit(a.kit) && isKit(a.swingKit) &&
      (a.protection===undefined||a.protection&&Object.entries(a.protection).every(([region,value])=>REGIONS.some(key=>key===region)&&finite(value))) &&
      (a.phase===undefined||a.phase===2) && (a.variant===undefined||integer(a.variant,3)&&a.variant>=1&&a.kind!=='human') &&
      (a.marks===undefined||Array.isArray(a.marks)&&a.marks.length<=2&&a.marks.every(mark=>point(mark))) && (a.phaseActionAt===undefined||integer(a.phaseActionAt)) &&
      (a.drawTicks===undefined||integer(a.drawTicks,55)&&a.action==='cast'&&a.rpg?.ranged==='bow') &&
      (a.combo===undefined||integer(a.combo,3)) && (a.chainUntil===undefined||integer(a.chainUntil)) &&
      (a.lastMove===undefined||['light','heavy','dodge'].includes(a.lastMove)) &&
      (a.limbs===undefined||integer(a.limbs,15)) && (a.counterUntil===undefined||integer(a.counterUntil)) &&
      (a.effects===undefined||a.effects&&typeof a.effects==='object'&&Object.entries(a.effects).every(([key,effect])=>
        STATUS.some(status=>status===key)&&effect&&integer(effect.until)&&strings([effect.source])&&finite(effect.power))) &&
      typeof a.alert === 'boolean' && (!a.rpg || (Object.hasOwn(RACES,a.rpg.race) &&
        (a.rpg.technique === undefined || isRootKit(a.rpg.technique)) && finite(a.rpg.manaRate) && finite(a.rpg.spellPower) &&
        (a.rpg.abilities===undefined||Array.isArray(a.rpg.abilities)&&a.rpg.abilities.length<=2&&a.rpg.abilities.every(id=>id===null||abilityAt(id)||Object.values(ROOT_TECHNIQUE).some(skill=>skill===id))) &&
        (a.rpg.ranks===undefined||a.rpg.ranks&&Object.entries(a.rpg.ranks).length<=2&&Object.entries(a.rpg.ranks).every(([id,rank])=>abilityAt(id)&&integer(rank,3)&&rank>=1)) &&
        (a.rpg.elite===undefined||ELITE_BY_ID.has(a.rpg.elite)) && (a.rpg.perkReady===undefined||integer(a.rpg.perkReady)) &&
        (a.rpg.techniqueRank===undefined||integer(a.rpg.techniqueRank,3)&&a.rpg.techniqueRank>=1) &&
        (a.rpg.gift===undefined||GIFT_BY_ID.has(a.rpg.gift)) &&
        (a.rpg.passive===undefined||CLASS_PASSIVES.some(passive=>passive[1]===a.rpg?.passive)) &&
        (a.rpg.pending===undefined||a.rpg.pending&&typeof a.rpg.pending.id==='string'&&(abilityAt(a.rpg.pending.id)||isRangedCast(a.rpg.pending.id))&&integer(a.rpg.pending.release,100)&&finite(a.rpg.pending.pitch)) &&
        (a.rpg.abilityReady===undefined||a.rpg.abilityReady&&typeof a.rpg.abilityReady==='object'&&Object.entries(a.rpg.abilityReady).every(([id,timer])=>abilityAt(id)&&integer(timer))) &&
        (a.rpg.elfUntil===undefined||integer(a.rpg.elfUntil)) && (a.rpg.curseReady===undefined||integer(a.rpg.curseReady)) &&
        (a.rpg.revival===undefined||a.action==='cast'&&strings([a.rpg.revival])&&s.actors.some(target=>target.id===a.rpg!.revival&&target.hp<=0)) &&
        (a.rpg.repaired===undefined||typeof a.rpg.repaired==='boolean') &&
        (a.rpg.weapon===undefined||WEAPON_MASTERY.includes(a.rpg.weapon)) &&
        (a.rpg.mastery===undefined||a.rpg.mastery&&Object.entries(a.rpg.mastery).every(([weapon,points])=>WEAPON_MASTERY.some(key=>key===weapon)&&integer(points,750))) &&
        (a.rpg.ammo===undefined||a.rpg.ammo&&Object.entries(a.rpg.ammo).every(([ammo,count])=>(ammo==='arrow'||ammo==='bolt')&&integer(count,750))) &&
        (a.rpg.ranged===undefined||a.rpg.ranged==='bow'||a.rpg.ranged==='crossbow') &&
        (a.rpg.loaded===undefined||typeof a.rpg.loaded==='boolean') && (a.rpg.archer===undefined||typeof a.rpg.archer==='boolean') &&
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
        d.instance.template === d.item && Object.hasOwn(ITEMS,d.instance.template) && validQuantity(d.instance.quantity,d.instance.template) && validQuality(d.instance) && integer(d.instance.durability,100) &&
        (d.instance.rank === undefined || integer(d.instance.rank,3)))))
}

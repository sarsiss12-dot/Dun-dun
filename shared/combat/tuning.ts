// Reversible balance profiles. The party size is read once when an expedition starts and is then
// carried by the actors themselves (maxHp, damageScale), so checkpoints, reconnects, deaths,
// summons and late spectators cannot change it during the run.
import type { EnemyRole } from './enemies.js'
import type { WeaponRule } from './rules.js'
import type { RootKit } from '../characters/kit.js'

// No runtime imports: rules.ts reads the root weapon overrides from here.
const BOSSES: ReadonlySet<string> = new Set(['boss', 'rot-king', 'high-priest'])
const SHOOTERS: ReadonlySet<string> = new Set(['archer', 'mage', 'warlock', 'high-priest'])
type WeaponOverride = Partial<Record<'light' | 'heavy', Partial<WeaponRule>>>

export type BalanceId = 'alpha9' | 'alpha10' | 'alpha11' | 'alpha12'
export interface PartyScale { hp: number; damage: number }
export interface BalanceProfile {
  id: BalanceId
  /** Regular enemies, indexed by party size 1–4. */
  enemy: readonly PartyScale[]
  /** Bosses, indexed by party size 1–4. */
  boss: readonly PartyScale[]
  /** Share of combat/elite rooms that receive one extra regular (melee) enemy, indexed by party size 1–4. */
  reinforce: readonly number[]
  /** Per-role damage and health multipliers on top of the party scale. */
  roleDamage: Partial<Record<EnemyRole, number>>
  roleHp: Partial<Record<EnemyRole, number>>
  /** Bosses keep a committed swing when hit (only a posture break staggers them), indexed by party size 1–4. */
  bossArmor: readonly boolean[]
  /** Merchant price overrides (gold). */
  prices: Partial<Record<string, number>>
  /** Starter root weapon overrides (the drifter's rusty dagger). */
  rootWeapons: Partial<Record<RootKit, WeaponOverride>>
  /** Expedition depth curve (Alpha.11). Absent means depth does not change enemies or rewards. */
  depth?: DepthCurve
  /** Drifter root identity (Alpha.11): a dodge that really evades a hit opens a counter window (ticks) and refunds stamina once. */
  drifterEvade?: { window: number; stamina: number }
  /** Rot King phase-two minions, indexed by party size 1–4 (Alpha.10 summoned two for everyone). */
  bossMinions?: readonly number[]
  /** AI attack slots (Alpha.11): at most this many regular melee enemies swing at one player; the rest take flank positions. */
  aiSlots?: number
  /** Alpha.12 AI-001: threat table targeting, ranged/caster back line and last-seen search. */
  aiThreat?: boolean
  aiBackline?: boolean
  aiSearch?: boolean
  /** Party reward policy (Alpha.12, user-approved option D). Absent means first pickup / last hit. */
  rewards?: RewardPolicy
}
/** Per-depth slopes for the bands 1–10, 10–30, 30–50 and 50–cap. Growth slows with depth and stops at `cap`. */
export interface DepthCurve {
  cap: number
  hp: readonly [number, number, number, number]
  damage: readonly [number, number, number, number]
  reward: readonly [number, number, number, number]
  trap: readonly [number, number, number, number]
  /** Alpha.12: depths at which bosses gain their depth attack (tier 1) and use it more often / in a wider form (tiers 2, 3). */
  bossVariant?: readonly [number, number, number]
  /** Enemy attack interval multiplier reached at depth 11, 21 and 31 (lower = more aggressive). */
  tempo: readonly [number, number, number]
  /** From this depth elite rooms get one extra regular enemy for every party size. */
  eliteExtra: number
  /** From this depth bosses need this much more posture to stagger (stance break stays possible). */
  bossPosture: { from: number; limit: number }
}
const BANDS = [[1, 10], [10, 30], [30, 50], [50, Infinity]] as const
function curve(depth: number, slopes: readonly number[], cap: number) {
  const d = Math.max(1, Math.min(cap, Math.floor(depth) || 1))
  let value = 1
  for (const [index, [from, to]] of BANDS.entries()) value += slopes[index] * Math.max(0, Math.min(d, to) - from)
  return Math.round(value * 1000) / 1000
}
export interface DepthScale { depth: number; hp: number; damage: number; reward: number; trap: number; tempo: number; eliteExtra: boolean; bossPosture?: number; bossTier?: number }
/** Depth multipliers for an expedition (1-based depth). Deterministic, bounded and capped. */
export function depthScale(depth: number, profile: BalanceProfile = active): DepthScale {
  const d = Math.max(1, Math.floor(depth) || 1)
  const c = profile.depth
  if (!c) return { depth: d, hp: 1, damage: 1, reward: 1, trap: 1, tempo: 1, eliteExtra: false }
  return { depth: d, hp: curve(d, c.hp, c.cap), damage: curve(d, c.damage, c.cap), reward: curve(d, c.reward, c.cap), trap: curve(d, c.trap, c.cap),
    tempo: d >= 31 ? c.tempo[2] : d >= 21 ? c.tempo[1] : d >= 11 ? c.tempo[0] : 1, eliteExtra: d >= c.eliteExtra,
    bossPosture: d >= c.bossPosture.from ? c.bossPosture.limit : undefined,
    ...(c.bossVariant && d >= c.bossVariant[0] ? { bossTier: d >= c.bossVariant[2] ? 3 : d >= c.bossVariant[1] ? 2 : 1 } : {}) }
}
const sizes = (rows: PartyScale[]) => rows
export const BALANCE: Record<BalanceId, BalanceProfile> = {
  // Alpha.9: only boss HP grew, +16% per extra member; damage and regular enemies were flat.
  alpha9: { id: 'alpha9',
    enemy: sizes([{ hp: 1, damage: 1 }, { hp: 1, damage: 1 }, { hp: 1, damage: 1 }, { hp: 1, damage: 1 }]),
    boss: sizes([{ hp: 1, damage: 1 }, { hp: 1.16, damage: 1 }, { hp: 1.32, damage: 1 }, { hp: 1.48, damage: 1 }]),
    reinforce: [0, 0, 0, 0], roleDamage: {}, roleHp: {}, bossArmor: [false, false, false, false], prices: {}, rootWeapons: {} },
  // Alpha.10: separate HP and damage curves for regular enemies and bosses, tuned on the route matrix
  // (reports/ALPHA10-SOLO-COOP.md). Solo is relieved, larger parties face proportionally more health.
  alpha10: { id: 'alpha10',
    enemy: sizes([{ hp: .86, damage: .86 }, { hp: 1.04, damage: .95 }, { hp: 1.28, damage: 1.02 }, { hp: 1.5, damage: 1.14 }]),
    boss: sizes([{ hp: .8, damage: .84 }, { hp: 1.15, damage: .94 }, { hp: 1.55, damage: 1.02 }, { hp: 2.05, damage: 1.12 }]),
    reinforce: [0, 0, .67, 1],
    // Warlocks dealt 30–55% of all player damage in every party size of the Alpha.10 matrix;
    // the Rot King killed more solo characters than any other boss.
    roleDamage: { warlock: .88, 'rot-king': .92 },
    roleHp: { 'rot-king': .9 },
    // Every hit reset a boss wind-up, so parties chained flinches and melted bosses. Solo keeps the
    // flinch: with armor the solo boss kill rate fell (High Priest 6 of 7 → 3 of 10 in the matrix).
    bossArmor: [false, true, true, true],
    // First bag: successful solo characters reached 400 g after 6–9 attempts (4–7 clears), most party members never did.
    prices: { pack10: 320 },
    // Drifter solo cleared 0–1 of 20–25 routes and dealt 3.7 damage/s against 7.0–7.7 for Farmer and Student:
    // the 0.99 reach dagger kept him inside every enemy's reach.
    rootWeapons: { drifter: { light: { damage: 18, reach: 1.22 }, heavy: { damage: 30, reach: 1.36 } } } },
  // Alpha.11: Alpha.10 party rules plus a bounded depth curve. Depth 1 is exactly Alpha.10.
  alpha11: undefined as unknown as BalanceProfile,
  // Alpha.12: Alpha.11 plus the user-approved contribution rewards (option D) as the shipped policy.
  alpha12: undefined as unknown as BalanceProfile
}
BALANCE.alpha11 = { ...BALANCE.alpha10, id: 'alpha11',
  drifterEvade: { window: 50, stamina: 10 }, bossMinions: [1, 2, 2, 2], aiSlots: 2,
  depth: {
  cap: 100,
  // depth 10 / 30 / 50 / 100: HP ×1.36 / ×1.80 / ×2.04 / ×2.29, damage ×1.18 / ×1.42 / ×1.56 / ×1.71
  hp: [.04, .022, .012, .005], damage: [.02, .012, .007, .003],
  // gold drops and kill XP: ×1.45 / ×1.85 / ×2.05 / ×2.30
  reward: [.05, .02, .01, .005], trap: [.03, .015, .008, .004],
  tempo: [.94, .9, .86], eliteExtra: 6, bossPosture: { from: 21, limit: 70 } } }
BALANCE.alpha12 = { ...BALANCE.alpha11, id: 'alpha12', rewards: { gold: 'contribution', xp: 'contribution' },
  depth: { ...BALANCE.alpha11.depth!, bossVariant: [11, 21, 31] },
  aiThreat: true, aiBackline: true, aiSearch: true }
export const DEFAULT_BALANCE: BalanceId = 'alpha12'
let active: BalanceProfile = BALANCE[DEFAULT_BALANCE]
/** Test and experiment hook. Production code never calls it, so the default profile is always used there. */
export function setBalanceProfile(id: BalanceId) {
  if (!Object.hasOwn(BALANCE, id)) throw new Error('Unknown balance profile ' + id)
  active = BALANCE[id]
}
export const balanceProfile = () => active
export const partyBand = (players: number) => Math.max(1, Math.min(4, Math.round(players) || 1))

interface Scalable { kind: string; role?: EnemyRole; summon?: unknown; hp: number; maxHp: number; damageScale?: number; steady?: number; minions?: number }
/** Applies the start-of-run party scale to the generated enemies of a fresh expedition simulation. */
export function applyPartyScale(actors: Scalable[], players: number, profile: BalanceProfile = active) {
  const band = partyBand(players) - 1
  for (const actor of actors) {
    if (actor.kind === 'human' || actor.summon) continue
    const scale = (BOSSES.has(actor.role ?? '') ? profile.boss : profile.enemy)[band]
    actor.hp = actor.maxHp = Math.max(1, Math.round(actor.maxHp * scale.hp * (actor.role ? profile.roleHp[actor.role] ?? 1 : 1)))
    const damage = Math.round(scale.damage * (actor.role ? profile.roleDamage[actor.role] ?? 1 : 1) * 1000) / 1000
    if (damage !== 1) actor.damageScale = damage
    if (BOSSES.has(actor.role ?? '') && profile.bossArmor[band]) actor.steady = 1
    if (BOSSES.has(actor.role ?? '') && profile.bossMinions) actor.minions = profile.bossMinions[band]
  }
  return band + 1
}

interface DepthActor extends Scalable { rewardScale?: number; tempo?: number; postureLimit?: number; variant?: number }
/** Applies the start-of-run depth scale to generated enemies (after the party scale). Locked like the party scale. */
export function applyDepthScale(actors: DepthActor[], depth: number, profile: BalanceProfile = active) {
  const scale = depthScale(depth, profile)
  if (!profile.depth) return scale
  for (const actor of actors) {
    if (actor.kind === 'human' || actor.summon) continue
    actor.hp = actor.maxHp = Math.max(1, Math.min(99_999, Math.round(actor.maxHp * scale.hp)))
    const damage = Math.round((actor.damageScale ?? 1) * scale.damage * 1000) / 1000
    if (damage !== 1) actor.damageScale = damage
    if (scale.reward !== 1) actor.rewardScale = scale.reward
    if (scale.tempo !== 1) actor.tempo = scale.tempo
    if (scale.bossPosture && BOSSES.has(actor.role ?? '')) actor.postureLimit = scale.bossPosture
    if (scale.bossTier && BOSSES.has(actor.role ?? '')) actor.variant = scale.bossTier
  }
  return scale
}

export interface Reinforcement { x: number; z: number; y: number; role?: EnemyRole }
interface Spawnable { dungeon?: { cells: { id: number; kind: string; x: number; z: number; floor?: number; elevation?: number }[] }; enemySpawns: { x: number; z: number; y?: number; role?: EnemyRole }[] }
/** Deterministic extra regular enemies for larger parties; the dungeon graph and checksum are untouched. */
export function reinforcements(lab: Spawnable, players: number, profile: BalanceProfile = active, depth = 1): Reinforcement[] {
  const share = profile.reinforce[partyBand(players) - 1] ?? 0
  const elites = depthScale(depth, profile).eliteExtra
  if ((!share && !elites) || !lab.dungeon) return []
  const rooms = lab.dungeon.cells.filter(cell => cell.kind === 'combat' || cell.kind === 'elite')
  return rooms.flatMap((cell, i) => {
    const party = share > 0 && Math.floor((i + 1) * share) !== Math.floor(i * share)
    if (!party && !(elites && cell.kind === 'elite')) return []
    const y = cell.elevation ?? (cell.floor ?? 0) * 1.1
    const resident = lab.enemySpawns.find(spawn => Math.abs(spawn.x - cell.x) < 4.8 && Math.abs(spawn.z - cell.z) < 4.8 && Math.abs((spawn.y ?? 0) - y) < 1)
    // Reinforcements are regular melee fighters; shooters and elites stay one per room.
    const role = !resident?.role || ['brute', 'knight'].includes(resident.role) || SHOOTERS.has(resident.role) ? undefined : resident.role
    return [{ x: cell.x - 1.2, z: cell.z + .4, y, role }]
  })
}

// Gold pickup rule. Since Alpha.12 the shipped rule comes from the balance profile: 'contribution'
// (user-approved option D). Items, gear, ammo and supplies always stay with whoever picks them up.
// The other rules exist only for side-by-side simulation (tests/alpha10-routes.mjs ABYSS_GOLD_RULE).
export type GoldRule = 'first-pickup' | 'party-split' | 'nearby-split' | 'contribution'
let gold: GoldRule | undefined
/** Test/experiment override; production never calls it. `undefined` returns to the profile policy. */
export function setGoldRule(rule: GoldRule | undefined) {
  if (rule !== undefined && rule !== 'first-pickup' && rule !== 'party-split' && rule !== 'nearby-split' && rule !== 'contribution') throw new Error('Unknown gold rule ' + rule)
  gold = rule
}
export const goldRule = (): GoldRule => gold ?? active.rewards?.gold ?? 'first-pickup'

const merged = new Map<string, WeaponRule>()
/** Root weapon rule with the active profile's override, cached per profile. */
export function rootWeapon(kit: RootKit, attack: 'light' | 'heavy', base: WeaponRule): WeaponRule {
  const override = active.rootWeapons[kit]?.[attack]
  if (!override) return base
  const key = active.id + ':' + kit + ':' + attack
  let rule = merged.get(key)
  if (!rule) merged.set(key, rule = { ...base, ...override })
  return rule
}

/** Merchant price with the active profile's override. */
export const priceOverride = (item: string) => active.prices[item]

// Kill XP rule. 'contribution' (shipped since Alpha.12) splits a kill's XP over the killer (summon kills
// credit the owner) and party members who contributed in the window; the total is conserved.
// 'last-hit' is the Alpha.11 rule, kept for old journals and rollback tests.
export type XpRule = 'last-hit' | 'contribution'
let xp: XpRule | undefined
export function setXpRule(rule: XpRule | undefined) {
  if (rule !== undefined && rule !== 'last-hit' && rule !== 'contribution') throw new Error('Unknown XP rule ' + rule)
  xp = rule
}
export const xpRule = (): XpRule => xp ?? active.rewards?.xp ?? 'last-hit'
export interface RewardPolicy { gold: GoldRule; xp: XpRule }
/** Policy a journal without a recorded policy was started under (Alpha.11 and older). */
export const LEGACY_REWARDS: RewardPolicy = Object.freeze({ gold: 'first-pickup', xp: 'last-hit' })
/** Policy a new expedition locks at its start. */
export const rewardPolicy = (): RewardPolicy => ({ gold: goldRule(), xp: xpRule() })
export const GOLD_RULES: readonly GoldRule[] = ['first-pickup', 'party-split', 'nearby-split', 'contribution']
export const XP_RULES: readonly XpRule[] = ['last-hit', 'contribution']
/** Contribution window (ticks, 60 Hz): damage to enemies, effective heal/protect on others, block/parry, debuff, revive. */
export const CONTRIBUTION_WINDOW = 1200
/** Deterministic integer split: everyone gets floor(total/n), the remainder goes to the first id (picker or killer). */
export function shareOut(total: number, ids: readonly string[]) {
  const unique = [...new Set(ids)]
  const share = Math.floor(total / unique.length)
  return new Map(unique.map((id, i) => [id, share + (i === 0 ? total - share * unique.length : 0)]))
}

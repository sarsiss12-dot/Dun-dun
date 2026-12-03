import { RACES, type Race } from './races.js'
import type { Affix } from './loot-quality.js'
import { template, type Gear } from './items.js'

export const STATS = ['strength','dexterity','endurance','intelligence','willpower','perception'] as const
export type Stats = Record<typeof STATS[number], number>
export const BASE_STATS: Stats = { strength: 5, dexterity: 5, endurance: 5, intelligence: 5, willpower: 5, perception: 5 }
export const STAT_SOFT_CAP = 15
/** Highest trained (base) value that still changes the game. Dexterity/Perception stop at the soft cap. */
export const trainLimit = (stat: typeof STATS[number]) => stat === 'dexterity' || stat === 'perception' ? STAT_SOFT_CAP : 99
/** A point is accepted only while the base stat is below its limit, so SP is never spent on a value with no effect. */
export const trainable = (stats: Stats, stat: typeof STATS[number]) => stats[stat] < trainLimit(stat)
const DODGE_COST = 26
export const XP_KILL = { skeleton: 38, guard: 64 }
export const XP_CLEAR = 90
export const xpForLevel = (level: number) => 50 * (level - 1) * level
export const levelForXp = (xp: number) => Math.min(100, Math.floor((1 + Math.sqrt(1 + Math.max(0,xp) / 12.5)) / 2))
export function statsFor(base: Stats, race: Race, equipment: Gear, skills: readonly string[] = []) {
  const affix=(key:Affix)=>Object.values(equipment).reduce((sum,item)=>sum+(item.affixes?.[key]??0),0)
  const stats=Object.fromEntries(STATS.map(stat=>[stat,base[stat]+affix(stat)])) as Stats
  const labor = skills.includes('farm-labor'), instinct = skills.includes('street-sense'), curiosity = skills.includes('curious-mind')
  const weight = Object.values(equipment).filter(item => template(item).slot !== 'bag').reduce((n,item) => n+template(item).weight,0)
  const load = weight/(stats.strength*3 || 1)
  // Dexterity and Perception: bounded, documented effects (reports/ALPHA10-STAT-EFFECTS.md). Points above 15 add nothing.
  const agility = Math.max(-4, Math.min(STAT_SOFT_CAP-5, stats.dexterity-5)), sense = Math.max(-4, Math.min(STAT_SOFT_CAP-5, stats.perception-5))
  const mobility = load >= 1 ? .68 : load > .68 ? .82 : load > .42 ? .92 : 1
  return {
    hp: 96 + 4 * stats.endurance + RACES[race].hp, stamina: 75 + 5 * stats.endurance + (labor ? 8 : 0), mana: 14 + stats.intelligence * 6 + (curiosity ? 10 : 0),
    physicalDamage: 1 + (stats.strength - 5) * .045 + (equipment.right?.rank ?? 0) * .08 - (equipment.right?.durability === 0 ? .25 : 0) + affix('physical')*.04, magicDamage: 1 + (stats.intelligence - 5) * .055 + affix('magic')*.04,
    physicalDefense: stats.endurance * .12 + affix('guard')*.45 + (equipment.torso?.template === 'plate' ? 3 : equipment.torso?.template === 'leather' ? 1 : equipment.torso ? template(equipment.torso).armor??0 : 0) + (equipment.torso?.rank ?? 0) * .65,
    magicDefense: stats.willpower * .2, staminaRegen: .39 + stats.endurance * .02 + (labor ? .06 : 0),
    manaRegen: (.1 + stats.willpower * .015 + (curiosity ? .05 : 0) + affix('focus')*.006) * (race === 'orc' ? .75 : 1),
    carryWeight: stats.strength * 3, equipmentWeight: weight, mobility,
    posture: 45 + 2 * stats.endurance, dodge: RACES[race].dodge * (instinct ? 1.10 : 1) * mobility * (1 + agility * .015),
    dodgeCost: Math.round(DODGE_COST * (1 - agility * .012) * 10) / 10,
    rangedDamage: Math.round((1 + sense * .02) * 1000) / 1000, trapWard: Math.max(0, Math.round(sense * .03 * 100) / 100),
    senseRange: sense >= 2 ? Math.round((2.4 + sense * .3) * 10) / 10 : 0
  }
}

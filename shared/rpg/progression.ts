import { RACES, type Race } from './races.js'
import { template, type Gear } from './items.js'

export const STATS = ['strength','dexterity','endurance','intelligence','willpower','perception'] as const
export type Stats = Record<typeof STATS[number], number>
export const BASE_STATS: Stats = { strength: 5, dexterity: 5, endurance: 5, intelligence: 5, willpower: 5, perception: 5 }
export const XP_KILL = { skeleton: 38, guard: 64 }
export const XP_CLEAR = 90
export const xpForLevel = (level: number) => 50 * (level - 1) * level
export const levelForXp = (xp: number) => Math.min(100, Math.floor((1 + Math.sqrt(1 + Math.max(0,xp) / 12.5)) / 2))
export function statsFor(stats: Stats, race: Race, equipment: Gear) {
  return {
    hp: 96 + 4 * stats.endurance + RACES[race].hp, stamina: 75 + 5 * stats.endurance, mana: 14 + stats.intelligence * 6,
    physicalDamage: 1 + (stats.strength - 5) * .045, magicDamage: 1 + (stats.intelligence - 5) * .055,
    physicalDefense: stats.endurance * .12 + (equipment.torso?.template === 'plate' ? 3 : equipment.torso?.template === 'leather' ? 1 : 0),
    magicDefense: stats.willpower * .2, staminaRegen: .39 + stats.endurance * .02,
    manaRegen: (.1 + stats.willpower * .015) * (race === 'orc' ? .75 : 1),
    carryWeight: stats.strength * 3, equipmentWeight: Object.values(equipment).reduce((n, item) => n + template(item).weight, 0),
    posture: 45 + 2 * stats.endurance, dodge: RACES[race].dodge
  }
}
export interface SkillDefinition { id: string; level: number; sp: number; classId?: string; prerequisites: readonly string[]; effect: string }
export const SKILLS: readonly SkillDefinition[] = [
  { id: 'steady-guard', level: 5, sp: 2, prerequisites: [], effect: 'Blok duruş maliyetini düşürür.' },
  { id: 'strong-grip', level: 5, sp: 2, classId: 'farmer-1', prerequisites: [], effect: 'Duruş hasarını artırır.' }
]

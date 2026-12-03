// Alpha.12 item comparison: selected item vs what is equipped in its slot. Every number comes from the game's
// own rules: the character is configured twice (current gear, gear with the candidate) with configureCharacter
// and statsFor, and weapon swings are read with combatRule. Mastery ranks, combos and buffs are not included.
import { configureCharacter } from '../combat/character.js'
import { combatRule, createActor, type Actor } from '../combat/simulation.js'
import { bagCapacity, template, type Item } from './items.js'
import { statsFor } from './progression.js'
import type { Character } from './save.js'

export interface CompareRow { key: string; label: string; now: number; next: number; unit?: string; /** true when the new value is better for the player */ better?: boolean }
export interface Comparison { slot: string; equipped?: Item; rows: CompareRow[] }

function measure(character: Character) {
  const actor: Actor = createActor('compare', 'human', { x: 0, z: 0 })
  configureCharacter(actor, character)
  actor.action = 'idle'
  const stats = statsFor(character.stats, character.race, character.gear, character.skills)
  const light = combatRule(actor, 'light'), heavy = combatRule(actor, 'heavy')
  const scale = actor.damageScale ?? 1
  const protection = Object.values(actor.protection ?? {}).reduce((sum, value) => sum + (value ?? 0), 0)
  return {
    light: Math.round(light.damage * scale), heavy: Math.round(heavy.damage * scale),
    reach: light.reach, lightTime: (light.windup + light.active + light.recovery) / 60, heavyTime: (heavy.windup + heavy.active + heavy.recovery) / 60,
    posture: heavy.posture, staminaCost: light.cost,
    defense: actor.defense ?? 0, protection, mobility: stats.mobility, weight: stats.equipmentWeight,
    bag: bagCapacity(character.gear), hp: actor.maxHp, stamina: actor.maxStamina ?? 100,
  }
}
const round = (value: number, digits = 2) => Math.round(value * 10 ** digits) / 10 ** digits

/** Undefined when the item cannot be equipped. Rows only list values that actually change. */
export function compareItem(character: Character, item: Item): Comparison | undefined {
  const slot = template(item).slot
  if (!slot) return
  const equipped = character.gear[slot]
  if (equipped?.id === item.id) return { slot, equipped, rows: [] }
  const now = measure(character)
  const next = measure({ ...character, gear: { ...character.gear, [slot]: item } })
  const spec: [keyof typeof now, string, 'up' | 'down', string?, number?][] = [
    ['light', 'Hafif vuruş hasarı', 'up'], ['heavy', 'Ağır vuruş hasarı', 'up'], ['reach', 'Menzil', 'up', 'm'],
    ['lightTime', 'Hafif vuruş süresi', 'down', 'sn'], ['heavyTime', 'Ağır vuruş süresi', 'down', 'sn'],
    ['posture', 'Ağır vuruş duruş hasarı', 'up'], ['staminaCost', 'Hafif vuruş stamina', 'down'],
    ['defense', 'Fiziksel savunma', 'up'], ['protection', 'Bölge koruması (toplam)', 'up'],
    ['mobility', 'Hareket çarpanı', 'up'], ['weight', 'Kuşanılan ağırlık', 'down', 'kg'], ['bag', 'Çanta yuvası', 'up'],
    ['hp', 'Can', 'up'], ['stamina', 'Stamina', 'up'],
  ]
  const rows = spec.flatMap(([key, label, direction, unit]) => {
    const a = round(now[key]), b = round(next[key])
    if (a === b) return []
    return [{ key, label, now: a, next: b, ...(unit ? { unit } : {}), better: direction === 'up' ? b > a : b < a }]
  })
  return { slot, equipped, rows }
}

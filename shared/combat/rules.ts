import { rootWeapon } from './tuning.js'
export const ATTACKS = {
  light: { windup: 14, active: 9, recovery: 20, cost: 19, damage: 29, posture: 32, reach: 1.64, arc: 1.24 },
  heavy: { windup: 25, active: 12, recovery: 26, cost: 33, damage: 47, posture: 57, reach: 1.85, arc: 1.09 },
  enemy: { windup: 33, active: 10, recovery: 34, cost: 0, damage: 23, posture: 28, reach: 1.72, arc: 1.04 }
} as const
export type Attack = keyof typeof ATTACKS
export const DODGE = { duration: 33, safeStart: 4, safeEnd: 20, cost: 26 }
export const PARRY = { duration: 31, start: 3, end: 13, cost: 11 }
export const STAMINA_DELAY = 52
export const heading = (x: number, z: number) => Math.atan2(x, z)
export const angleDelta = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b))
export const withinTicks = (tick: number, start: number, end: number) => tick >= start && tick < end

export interface WeaponRule {
  windup: number; active: number; recovery: number; cost: number; damage: number
  posture: number; reach: number; arc: number; targets: number
}
const ROOT_WEAPONS: Record<import('../characters/kit.js').RootKit, Record<'light' | 'heavy', WeaponRule>> = {
  farmer: {
    light: { windup: 17, active: 10, recovery: 23, cost: 20, damage: 19, posture: 24, reach: 1.74, arc: .70, targets: 2 },
    heavy: { windup: 29, active: 11, recovery: 30, cost: 31, damage: 32, posture: 44, reach: 1.94, arc: .72, targets: 2 }
  },
  drifter: {
    light: { windup: 10, active: 8, recovery: 16, cost: 14, damage: 15, posture: 15, reach: .99, arc: .92, targets: 1 },
    heavy: { windup: 18, active: 9, recovery: 21, cost: 24, damage: 24, posture: 27, reach: 1.14, arc: .79, targets: 1 }
  },
  student: {
    light: { windup: 16, active: 10, recovery: 24, cost: 17, damage: 13, posture: 25, reach: 1.54, arc: 1.07, targets: 2 },
    heavy: { windup: 26, active: 12, recovery: 29, cost: 28, damage: 23, posture: 40, reach: 1.68, arc: 1.18, targets: 2 }
  }
}
const BASIC = {
  light: { ...ATTACKS.light, targets: Infinity },
  heavy: { ...ATTACKS.heavy, targets: Infinity },
  enemy: { ...ATTACKS.enemy, targets: Infinity }
}
export function weaponRule(attack: Attack, kit: import('../characters/kit.js').Kit): WeaponRule {
  return attack === 'enemy' || kit === 'armor' ? BASIC[attack] : rootWeapon(kit, attack, ROOT_WEAPONS[kit][attack])
}

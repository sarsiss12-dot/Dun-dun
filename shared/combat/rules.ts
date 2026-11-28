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

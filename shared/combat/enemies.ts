import { ATTACKS, type WeaponRule } from './rules.js'
export type EnemyRole = 'archer' | 'brute' | 'mage' | 'boss'
const base = { ...ATTACKS.enemy, targets: Infinity }
export const ENEMIES = {
  archer: { hp: 69, move: .94, alert: 12, approach: 6.7, retreat: 2.5, cooldown: 120, gold: 8, xp: 54 },
  brute: { hp: 132, move: .73, alert: 8.5, approach: 1.85, retreat: 0, cooldown: 135, gold: 12, xp: 82 },
  mage: { hp: 81, move: .86, alert: 12, approach: 5.2, retreat: 2.2, cooldown: 128, gold: 13, xp: 89 },
  boss: { hp: 242, move: .82, alert: 12, approach: 2.35, retreat: 0, cooldown: 144, gold: 44, xp: 220 }
} satisfies Record<EnemyRole, Record<string, number>>
const strikes: Record<EnemyRole, readonly WeaponRule[]> = {
  archer: [{ ...base, windup: 43, active: 1, recovery: 42, reach: 8.6, arc: .055, damage: 17, posture: 12 }],
  brute: [{ ...base, windup: 51, active: 14, recovery: 49, reach: 2.22, arc: 1.17, damage: 35, posture: 47 }],
  mage: [{ ...base, windup: 58, active: 8, recovery: 39, reach: 6.3, arc: .29, damage: 27, posture: 22 }],
  boss: [
    { ...base, windup: 46, active: 16, recovery: 49, reach: 2.56, arc: 1.36, damage: 39, posture: 45 },
    { ...base, windup: 63, active: 13, recovery: 54, reach: 2.82, arc: Math.PI, damage: 46, posture: 51 },
    { ...base, windup: 38, active: 11, recovery: 42, reach: 2.37, arc: .58, damage: 35, posture: 36 }
  ]
}
export const enemyRule = (role?: EnemyRole, pattern = 0) => role ? strikes[role][pattern % strikes[role].length] : base
export const enemyAttackName = (role?: EnemyRole, pattern = 0) =>
  role === 'boss' ? ['Savuruş','Yere vuruş','İleri hamle'][pattern % 3] :
    role === 'archer' ? 'Ok hazırlanıyor' : role === 'mage' ? 'Lanet hazırlanıyor' : ''

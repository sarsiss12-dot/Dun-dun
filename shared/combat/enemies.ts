import { ATTACKS, type WeaponRule } from './rules.js'
export type EnemyRole = 'archer' | 'brute' | 'mage' | 'boss' | 'rotter' | 'knight' | 'bonebeast' | 'venomkin' | 'warlock' | 'rot-king' | 'high-priest'
const base = { ...ATTACKS.enemy, targets: Infinity }
export const ENEMIES = {
  archer: { hp: 69, move: .94, alert: 12, approach: 6.7, retreat: 2.5, cooldown: 120, gold: 8, xp: 54 },
  brute: { hp: 132, move: .73, alert: 8.5, approach: 1.85, retreat: 0, cooldown: 135, gold: 12, xp: 82 },
  mage: { hp: 81, move: .86, alert: 12, approach: 5.2, retreat: 2.2, cooldown: 128, gold: 13, xp: 89 },
  rotter: { hp:102,move:.54,alert:6.5,approach:1.38,retreat:0,cooldown:132,gold:9,xp:62 },
  knight: { hp:151,move:.69,alert:10,approach:1.83,retreat:0,cooldown:143,gold:15,xp:96 },
  bonebeast: { hp:87,move:1.18,alert:10,approach:2.1,retreat:0,cooldown:108,gold:10,xp:79 },
  venomkin: { hp:78,move:.98,alert:9.3,approach:1.53,retreat:1.15,cooldown:137,gold:8,xp:67 },
  warlock: { hp:97,move:.76,alert:14,approach:7.1,retreat:3.6,cooldown:145,gold:17,xp:111 },
  'rot-king': { hp:284,move:.68,alert:12,approach:2.7,retreat:0,cooldown:163,gold:53,xp:266 },
  'high-priest': { hp:243,move:.84,alert:15,approach:6.8,retreat:2.7,cooldown:153,gold:52,xp:252 },
  boss: { hp: 242, move: .82, alert: 12, approach: 2.35, retreat: 0, cooldown: 144, gold: 44, xp: 220 }
} satisfies Record<EnemyRole, Record<string, number>>
const strikes: Record<EnemyRole, readonly WeaponRule[]> = {
  archer: [{ ...base, windup: 43, active: 1, recovery: 42, reach: 8.6, arc: .055, damage: 17, posture: 12 }],
  brute: [{ ...base, windup: 51, active: 14, recovery: 49, reach: 2.22, arc: 1.17, damage: 35, posture: 47 }],
  mage: [{ ...base, windup: 58, active: 8, recovery: 39, reach: 6.3, arc: .29, damage: 27, posture: 22 }],
  rotter:[{...base,windup:46,active:17,recovery:45,reach:1.63,arc:.72,damage:24,posture:31}],
  knight:[{...base,windup:36,active:13,recovery:46,reach:2.18,arc:.96,damage:34,posture:36}],
  bonebeast:[{...base,windup:25,active:10,recovery:53,reach:2.42,arc:.58,damage:26,posture:25}],
  venomkin:[{...base,windup:28,active:10,recovery:42,reach:1.82,arc:.66,damage:17,posture:16}],
  warlock:[{...base,windup:53,active:1,recovery:46,reach:9.5,arc:.18,damage:25,posture:21}],
  'rot-king':[
    {...base,windup:58,active:15,recovery:51,reach:2.82,arc:1.28,damage:43,posture:53},
    {...base,windup:63,active:12,recovery:55,reach:3.24,arc:Math.PI,damage:36,posture:39},
    {...base,windup:46,active:13,recovery:54,reach:2.9,arc:1.42,damage:41,posture:48},
    // Alpha.12 depth variant (11+): rot pool on the target's position, poison that forces a move.
    {...base,windup:70,active:1,recovery:58,reach:2.4,arc:0,damage:18,posture:10}],
  'high-priest':[
    {...base,windup:42,active:1,recovery:55,reach:10.5,arc:.2,damage:26,posture:20},
    {...base,windup:62,active:1,recovery:53,reach:9.8,arc:.24,damage:30,posture:22},
    {...base,windup:35,active:1,recovery:43,reach:11.3,arc:.2,damage:28,posture:27},
    // Alpha.12 depth variant (11+): black seal, a long cast broken by enough damage; curses everyone in sight.
    {...base,windup:96,active:1,recovery:60,reach:9,arc:0,damage:14,posture:0}],
  boss: [
    { ...base, windup: 46, active: 16, recovery: 49, reach: 2.56, arc: 1.36, damage: 39, posture: 45 },
    { ...base, windup: 63, active: 13, recovery: 54, reach: 2.82, arc: Math.PI, damage: 46, posture: 51 },
    { ...base, windup: 38, active: 11, recovery: 42, reach: 2.37, arc: .58, damage: 35, posture: 36 },
    // Alpha.12 depth variant (11+): grave crack, a long straight ground line locked at commit; dodge or step aside.
    { ...base, windup: 72, active: 1, recovery: 66, reach: 5.6, arc: .7, damage: 40, posture: 50 }
  ]
}
export const enemyRule = (role?: EnemyRole, pattern = 0) => role ? strikes[role][pattern % strikes[role].length] : base
export const bossRole=(role?:EnemyRole)=>role==='boss'||role==='rot-king'||role==='high-priest'
export const bossName=(role?:EnemyRole)=>role==='rot-king'?'Çürümenin Efendisi':role==='high-priest'?'Lanetli Başrahip':'Mezar Muhafızı'
export const enemyShot=(role?:EnemyRole,pattern=0) =>
  role==='archer'?'arrow':role==='mage'||role==='warlock'?'soul':role==='high-priest'?(pattern===1?'snare':pattern===2?'ice':pattern===3?undefined:'soul'):undefined
const names:Partial<Record<EnemyRole,string[]>> = {
  boss:['Savuruş','Yere vuruş','İleri hamle','Mezar çatlağı'], 'rot-king':['Kök pençesi','Çürüme dalgası','Zehirli savuruş','Çürüme gölü'],
  'high-priest':['Ruh oku','Lanet mührü','Kırağı mızrağı','Kara mühür · vurarak kır'], archer:['Ok hazırlanıyor'], mage:['Lanet hazırlanıyor'],
  warlock:['Ruh saldırısı'], bonebeast:['Sıçrama'], venomkin:['Zehirli pençe']
}
/** Alpha.12 boss depth variants: tier 1 from depth 11, 2 from 21, 3 from 31 (locked at run start). */
export const BOSS_SPECIAL = 3
export const SEAL_BREAK = 30
export const specialEvery = (tier: number) => tier >= 2 ? 3 : 4
export const enemyAttackName = (role?: EnemyRole, pattern = 0) =>
  role ? names[role]?.[pattern%(names[role]?.length??1)]??'' : ''

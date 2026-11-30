import type { WeaponRule } from './rules.js'
import type { MasteryKey } from '../rpg/mastery.js'

const balanced:WeaponRule={windup:16,active:10,recovery:24,cost:18,damage:24,posture:27,reach:1.65,arc:1,targets:2}
function profile(light:Partial<WeaponRule>,heavy:Partial<WeaponRule>){
  return {light:{...balanced,...light},heavy:{...balanced,windup:28,active:12,recovery:34,cost:32,damage:39,posture:46,...heavy}}
}
export const FAMILIES = {
  longsword:profile({reach:1.92,damage:31,windup:17,recovery:23},{reach:2.15,damage:46,cost:31,arc:.86}),
  greatsword:profile({reach:2.04,damage:33,windup:24,recovery:31,cost:26,targets:3},{reach:2.33,damage:54,cost:39,arc:1.36,targets:4,windup:38,recovery:42}),
  axe:profile({reach:1.56,damage:29,posture:35,arc:1.19},{reach:1.68,damage:42,posture:52,windup:28,arc:1.08}),
  greataxe:profile({reach:1.83,windup:26,damage:38,posture:45,cost:28},{reach:2.13,windup:41,recovery:47,cost:44,damage:56,posture:68,arc:1.4,targets:4}),
  mace:profile({reach:1.35,targets:1,damage:23,posture:44},{reach:1.51,damage:35,posture:68,arc:.82,targets:1}),
  hammer:profile({reach:1.55,windup:22,damage:25,posture:50},{reach:1.67,windup:43,recovery:42,damage:42,posture:78,arc:.74,targets:1}),
  spear:profile({reach:2.12,arc:.42,targets:1,damage:25},{reach:2.35,arc:.49,targets:2,damage:42,windup:31}),
  warstaff:profile({reach:1.79,arc:1.22,posture:39,cost:17},{reach:1.95,arc:1.13,posture:60,damage:30,targets:3}),
  runestaff:profile({reach:1.65,damage:16,posture:28,cost:16},{reach:1.87,damage:26,posture:43,arc:1.1,cost:26}),
  unarmed:profile({reach:.86,arc:.92,damage:10,posture:14,windup:9,recovery:13,cost:9,targets:1},{reach:1.02,damage:18,posture:28,windup:15,recovery:23,cost:16,targets:1})
} satisfies Partial<Record<MasteryKey,Record<'light'|'heavy',WeaponRule>>>
export type SpecialtyWeapon=Exclude<keyof typeof FAMILIES,'unarmed'>
export const isSpecialtyWeapon=(key:string|undefined):key is SpecialtyWeapon => Boolean(key&&key!=='unarmed'&&Object.hasOwn(FAMILIES,key))
export const isTwoHanded=(key:string|undefined)=>key==='greatsword'||key==='greataxe'||key==='spear'||key==='warstaff'||key==='runestaff'

interface WeaponTechnique {
  pose:'slash'|'thrust'|'hook'|'crush'|'sweep'|'hand'
  follow:Partial<WeaponRule>
  window:number
}
const TECHNIQUES:Partial<Record<MasteryKey,WeaponTechnique>> = {
  sword:{pose:'slash',follow:{windup:12,recovery:21,arc:.92},window:24},
  longsword:{pose:'slash',follow:{windup:13,reach:2.04,recovery:23,arc:.86},window:25},
  greatsword:{pose:'sweep',follow:{windup:28,reach:2.22,posture:46,targets:4,recovery:37},window:33},
  dagger:{pose:'thrust',follow:{windup:7,active:7,recovery:13,reach:1.11,arc:.46,targets:1},window:15},
  axe:{pose:'hook',follow:{windup:19,active:12,recovery:25,arc:1.18,posture:41},window:25},
  greataxe:{pose:'sweep',follow:{windup:30,active:15,posture:57,reach:2.02,recovery:41},window:35},
  mace:{pose:'crush',follow:{windup:17,posture:54,recovery:26,targets:1},window:24},
  hammer:{pose:'crush',follow:{windup:26,posture:68,recovery:34,arc:.62,targets:1},window:30},
  spear:{pose:'thrust',follow:{windup:11,active:8,arc:.36,reach:2.28,targets:1},window:20},
  pitchfork:{pose:'thrust',follow:{windup:14,active:9,arc:.57,reach:2.06,targets:1},window:21},
  warstaff:{pose:'sweep',follow:{windup:13,active:10,arc:1.34,recovery:23,targets:3},window:25},
  staff:{pose:'hook',follow:{windup:13,posture:31,recovery:21,reach:1.79,targets:2},window:23},
  runestaff:{pose:'sweep',follow:{windup:15,arc:1.24,posture:39,recovery:23},window:23},
  unarmed:{pose:'hand',follow:{windup:8,active:6,reach:.93,recovery:11,targets:1},window:18}
}
export const weaponTechnique=(weapon:MasteryKey)=>TECHNIQUES[weapon]
export function comboRule(base:WeaponRule, weapon:MasteryKey, chain:number, attack:'light'|'heavy') {
  const technique=TECHNIQUES[weapon]
  if(!chain||!technique)return base
  if(attack==='light')return {...base,...technique.follow}
  return {...base,windup:Math.max(9,base.windup-(technique.pose==='thrust'?5:2)),
    recovery:base.recovery+(technique.pose==='sweep'?3:0),posture:base.posture+(technique.pose==='crush'?7:3)}
}

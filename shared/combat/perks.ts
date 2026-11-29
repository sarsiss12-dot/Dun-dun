import { ELITE_BY_ID } from '../rpg/advanced-abilities.js'
import type { CombatPerk, PerkCondition, PerkTrigger } from '../rpg/advanced-paths.js'
import type { Region } from '../characters/body.js'
import type { Shot } from '../rpg/class-abilities.js'
import type { Actor } from './simulation.js'
import { applyStatus, strength, type Status } from './status.js'

export interface PerkEvent { target?:Actor; region?:Region; shot?:Shot; status?:Status; livingSummon?:boolean }
const range = (a:Actor,b?:Actor) => b ? Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z) : Infinity
const condition:Record<PerkCondition,(actor:Actor,event:PerkEvent,tick:number)=>boolean> = {
  wounded: actor=>actor.hp<actor.maxHp*.6,
  heavy: actor=>actor.action==='heavy',
  stagger: (_,event)=>event.target?.action==='stagger',
  chain: (actor,_,tick)=>(actor.combo??0)>0&&(actor.chainUntil??0)>=tick,
  unarmed: actor=>actor.rpg?.weapon==='unarmed',
  spear: actor=>actor.rpg?.weapon==='spear',
  guarded: (actor,_,tick)=>strength(actor,'guard',tick)>0,
  veiled: (actor,_,tick)=>strength(actor,'veil',tick)>0,
  head: (_,event)=>event.region==='head',
  far: (actor,event)=>range(actor,event.target)>8,
  arrow: (_,event)=>event.shot==='arrow',
  mark: (_,event)=>event.status==='mark',
  'hurt-ally': (_,event)=>Boolean(event.target&&event.target.hp<event.target.maxHp*.48),
  'living-summon': (_,event)=>Boolean(event.livingSummon),
  slow: (_,event)=>event.status==='slow',
  weak: (_,event)=>event.status==='weak',
  bleed: (_,event,tick)=>Boolean(event.target&&strength(event.target,'bleed',tick)>0),
  near: (actor,event)=>range(actor,event.target)<1.8,
  melee: (actor,event)=>!event.shot&&range(actor,event.target)<2.5,
  rune: (_,event)=>event.shot==='snare',
}

export function triggeredPerk(actor:Actor,on:PerkTrigger,tick:number,event:PerkEvent):CombatPerk|undefined {
  const rpg=actor.rpg
  if (!rpg?.elite || actor.hp<=0 || (rpg.perkReady??0)>tick) return
  const perk=ELITE_BY_ID.get(rpg.elite)?.perk
  if (perk?.on!==on || perk.requires&&!condition[perk.requires](actor,event,tick)) return
  return perk
}

export function grantPerk(actor:Actor,recipient:Actor,perk:CombatPerk,tick:number) {
  switch(perk.gain) {
    case 'health': recipient.hp=Math.min(recipient.maxHp,recipient.hp+Math.floor(perk.amount*(recipient.rpg?.race==='ashborn'?.72:1))); break
    case 'stamina': recipient.stamina=Math.min(recipient.maxStamina??100,recipient.stamina+perk.amount); break
    case 'mana': recipient.mana=Math.min(recipient.maxMana??0,(recipient.mana??0)+perk.amount); break
    case 'souls': if(recipient.rpg)recipient.rpg.souls=Math.min(5,recipient.rpg.souls+perk.amount); break
    default: applyStatus(recipient,perk.gain,actor.id,tick,perk.duration??60,perk.amount)
  }
}

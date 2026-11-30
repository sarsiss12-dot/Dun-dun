import type { Region } from '../characters/body.js'
import type { SummonKind } from '../combat/summons.js'
import { ADVANCED } from './advanced-abilities.js'
import type { MasteryKey } from './mastery.js'
import { SPECIALIZATIONS } from './specializations.js'
import type { Status } from '../combat/status.js'

type AbilityKind = 'strike'|'shot'|'heal'|'protect'|'self'|'mark'|'snare'|'summon'|'support'
export type Shot='spark'|'fire'|'ice'|'soul'|'arrow'|'bolt'|'snare'
export type Passive='armor'|'anger'|'flow'|'opportunist'|'aim'|'tracking'|'discipline'|'faith'|'harvest'
export interface Ability {
  id:string; branch:string; title:string; description:string; slot:1|2; kind:AbilityKind
  windup:number; cooldown:number; stamina?:number; mana?:number; reach:number; damage?:number; posture?:number
  arc?:number; push?:number; dash?:number; execute?:number; leech?:number; region?:Region
  ammoCost?:number; speedScale?:number; cleanse?:Status[]
  extraEffect?:Status; extraPower?:number; extraDuration?:number
  selfEffect?:Status; selfPower?:number; selfDuration?:number
  summon?:SummonKind; summonCount?:number
  health?:number; weapon?:MasteryKey; spread?:number; regenerate?:boolean; restoreStamina?:number; effect?:Status; duration?:number; power?:number; shot?:Shot; shield?:boolean; counter?:boolean; souls?:number; area?:boolean
}
export const CLASS_PASSIVES = [
  ['farmer-1','armor','Sağlam Duruş','Blokta duruş maliyeti azalır.'],
  ['farmer-2','anger','Savaş Öfkesi','Can azaldığında fiziksel hasar artar.'],
  ['farmer-3','flow','Akıcı Hareket','Yakın saldırıların stamina maliyeti azalır.'],
  ['drifter-1','opportunist','Fırsatçı','Darbeye açık rakibe ek hasar.'],
  ['drifter-2','aim','Dengeli Nişan','Yay ve arbalet atışında hazırlık kısalır.'],
  ['drifter-3','tracking','Avcı Sezgisi','İşaretli hedefe daha yüksek isabet hasarı.'],
  ['student-1','discipline','Mana Disiplini','Mana daha hızlı yenilenir.'],
  ['student-2','faith','İnanç','Şifa ve koruma güçlenir.'],
  ['student-3','harvest','Ruh Hasadı','Yenilen düşmanlardan ruh kazanılır.']
] as const satisfies readonly (readonly [string,Passive,string,string])[]

const BASIC_ABILITIES:readonly Ability[]=[
  {id:'shield-bash',branch:'farmer-1',title:'Kalkan Darbesi',description:'Kalkanla güçlü duruş baskısı.',slot:1,kind:'strike',windup:12,cooldown:240,stamina:16,reach:1.55,damage:11,posture:48,shield:true},
  {id:'riposte',branch:'farmer-1',title:'Karşı Saldırı',description:'Başarılı blok veya parry penceresinde güçlü vuruş.',slot:2,kind:'strike',windup:8,cooldown:160,stamina:10,reach:1.9,damage:35,posture:20,counter:true},
  {id:'cleave',branch:'farmer-2',title:'Yıkıcı Savuruş',description:'Yay içindeki birden çok rakibe ağır hasar.',slot:1,kind:'strike',windup:28,cooldown:310,stamina:32,reach:2.35,damage:36,posture:40,area:true},
  {id:'rage',branch:'farmer-2',title:'Öfke Patlaması',description:'Kısa süre vuruş gücünü yükseltir.',slot:2,kind:'self',windup:10,cooldown:480,stamina:18,reach:0,effect:'rage',duration:240,power:.25},
  {id:'flurry',branch:'farmer-3',title:'Seri Yumruk',description:'Çok kısa hazırlıklı ve düşük maliyetli darbe.',slot:1,kind:'strike',windup:6,cooldown:88,stamina:8,reach:1.1,damage:15,posture:12},
  {id:'trip-kick',branch:'farmer-3',title:'Sarsıcı Tekme',description:'Rakibin hareketini ve dengesini bozar.',slot:2,kind:'strike',windup:12,cooldown:230,stamina:15,reach:1.35,damage:9,posture:36,effect:'slow',duration:130,power:.44},
  {id:'venom-edge',branch:'drifter-1',title:'Zehirli Bıçak',description:'Yakın hedefte süreli zehir.',slot:1,kind:'strike',windup:10,cooldown:205,stamina:14,reach:1.28,damage:12,posture:10,effect:'poison',duration:250,power:3},
  {id:'shadow-step',branch:'drifter-1',title:'Gölge Hamlesi',description:'Kısa süre hızlı ve daha az fark edilen hareket.',slot:2,kind:'self',windup:6,cooldown:310,stamina:14,reach:0,effect:'veil',duration:130,power:.25},
  {id:'power-shot',branch:'drifter-2',title:'Güçlü Atış',description:'Daha uzun hazırlıkla güçlü fiziksel ok.',slot:1,kind:'shot',windup:32,cooldown:135,stamina:24,reach:18,damage:35,posture:25,shot:'arrow'},
  {id:'quick-shot',branch:'drifter-2',title:'Hızlı Atış',description:'Düşük hasarlı ama seri fiziksel atış.',slot:2,kind:'shot',windup:9,cooldown:80,stamina:11,reach:13,damage:15,posture:8,shot:'arrow'},
  {id:'hunt-mark',branch:'drifter-3',title:'Av İşareti',description:'Görüşteki hedef sonraki saldırılarda daha çok hasar alır.',slot:1,kind:'mark',windup:10,cooldown:280,stamina:10,reach:15,effect:'mark',duration:360,power:.15},
  {id:'set-snare',branch:'drifter-3',title:'Kapan Kur',description:'Yere kapan yerleştirir. Yaklaşan rakibi yavaşlatır.',slot:2,kind:'snare',windup:23,cooldown:360,stamina:16,reach:1,damage:9,effect:'slow',duration:210,power:.55,shot:'snare'},
  {id:'firebolt',branch:'student-1',title:'Ateş Mermisi',description:'İsabetten sonra yanma hasarı.',slot:1,kind:'shot',windup:18,cooldown:150,mana:14,reach:15,damage:26,posture:12,effect:'burn',duration:180,power:4,shot:'fire'},
  {id:'ice-lance',branch:'student-1',title:'Buz Mızrağı',description:'Hızlı mermi hedefi yavaşlatır.',slot:2,kind:'shot',windup:25,cooldown:215,mana:17,reach:19,damage:22,posture:22,effect:'slow',duration:170,power:.38,shot:'ice'},
  {id:'mend',branch:'student-2',title:'Şifa',description:'Yakındaki yaralı takım arkadaşına veya kendine şifa.',slot:1,kind:'heal',windup:28,cooldown:270,mana:18,reach:6,power:29},
  {id:'ward',branch:'student-2',title:'Kutsal Koruma',description:'Görüşteki yakın takıma süreli koruma.',slot:2,kind:'protect',windup:24,cooldown:360,mana:22,reach:5,effect:'guard',duration:240,power:.24,area:true},
  {id:'frailty',branch:'student-3',title:'Zayıflık Laneti',description:'Görüşteki rakibin verdiği hasarı düşürür.',slot:1,kind:'mark',windup:19,cooldown:260,mana:12,reach:12,effect:'weak',duration:285,power:.28},
  {id:'soul-bolt',branch:'student-3',title:'Ruh Mermisi',description:'Bir ruhla yüksek fiziksel olmayan mermi.',slot:2,kind:'shot',windup:21,cooldown:200,mana:11,reach:15,damage:32,posture:28,shot:'soul',souls:1}
]
export const ABILITIES:readonly Ability[]=[...BASIC_ABILITIES,...[...SPECIALIZATIONS,...ADVANCED].map(node=>({...node.active,branch:node.branch,slot:1 as const}))]
const byId = new Map(ABILITIES.map(ability=>[ability.id,ability]))
export const abilityAt=(id:string)=>byId.get(id)
export const basicClass=(classId:string)=>classId.split('-').slice(0,2).join('-')
export const branchAllows=(classId:string,branch:string)=>classId===branch || classId.startsWith(branch+'-')
export const classPassive=(branch:string)=>CLASS_PASSIVES.find(entry=>entry[0]===branch)

export function rankedAbility(ability:Ability, rawRank=1):Ability {
  const rank=Math.min(3,Math.max(1,rawRank))-1
  if(!rank)return ability
  return {...ability, restoreStamina:ability.restoreStamina===undefined?undefined:Math.round(ability.restoreStamina*(1+rank*.1)), windup:Math.max(4,ability.windup-rank*2), cooldown:Math.round(ability.cooldown*(1-rank*.08)),
    damage:ability.damage===undefined?undefined:Math.round(ability.damage*(1+rank*.13)),
    power:ability.power===undefined?undefined:ability.power*(1+rank*.11),
    duration:ability.duration===undefined?undefined:Math.round(ability.duration*(1+rank*.09))}
}

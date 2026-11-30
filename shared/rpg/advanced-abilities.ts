import { NEW_PATHS, type CombatPerk } from './advanced-paths.js'
import type { Ability } from './class-abilities.js'

export type EliteGift = 'sentinel' | 'blade-flow' | 'toxic' | 'bolt-drill' | 'fire-keeper' | 'soul-surgeon' | typeof NEW_PATHS[number]['gift']
type Advanced = {
  branch:string
  gift:EliteGift
  perk?:CombatPerk
  title:string
  text:string
  active:Omit<Ability,'branch'|'slot'>
}

export const ADVANCED: readonly Advanced[] = [
  { branch:'farmer-1-1-1', gift:'sentinel', title:'Siper Nöbeti',
    text:'Koruma etkisi sürerken kalkanla karşılanan darbelerin duruş maliyeti azalır.',
    active:{ id:'vault-aegis',title:'Son Siper',description:'Yakın gruba kısa fakat kuvvetli koruma sağlar.',kind:'protect',
      windup:25,cooldown:670,stamina:35,reach:5.2,shield:true,duration:145,power:.46 } },
  { branch:'farmer-1-2-1', gift:'blade-flow', title:'Çelik Akışı',
    text:'Kılıçla ikinci ve üçüncü kombo vuruşunun stamina maliyeti azalır.',
    active:{ id:'fuller-cut',title:'Oluk Açan Kesik',description:'Kılıçla duruş kırma ve kanama birleştiren ağır kesik.',kind:'strike',
      windup:28,cooldown:410,stamina:29,reach:2.34,damage:39,posture:46,effect:'bleed',duration:250,power:5,area:true,weapon:'sword' } },
  { branch:'drifter-1-1-2', gift:'toxic', title:'Zehir Ustalığı',
    text:'Uygulanan zehir daha uzun sürer ve güçlenir.',
    active:{ id:'three-venoms',title:'Üç Zehir',description:'Yakındaki birden çok yaratığa zehir bırakır.',kind:'strike',
      windup:22,cooldown:410,stamina:26,reach:1.67,damage:15,posture:12,effect:'poison',duration:315,power:7,area:true } },
  { branch:'drifter-2-2-1', gift:'bolt-drill', title:'Sürgü Talimi',
    text:'Arbalet doldurmanın stamina maliyeti ve süresi azalır.',
    active:{ id:'armour-piercer',title:'Göğüslük Delen',description:'Yüklenmiş arbaletle menzilli duruş kırıcı atış yapar.',
      kind:'shot',windup:18,cooldown:275,stamina:23,reach:22,damage:51,posture:55,shot:'bolt',weapon:'crossbow' } },
  { branch:'student-1-1-1', gift:'fire-keeper', title:'Kor Taşıyıcı',
    text:'Düşmanı yakan isabetten sonra az miktarda mana geri kazanılır.',
    active:{ id:'fuel-explosion',title:'Kor Yağmuru',description:'Çatallanan üç ateş mermisi tutuşma yaratır.',
      kind:'shot',windup:39,cooldown:515,mana:33,reach:14,damage:19,posture:16,shot:'fire',effect:'burn',duration:250,power:6,spread:.17 } },
  { branch:'student-2-2-1', gift:'soul-surgeon', title:'Ruh Bağı',
    text:'Takım arkadaşını canlandırma süresi ve mana bedeli azalır.',
    active:{ id:'reattach',title:'Onarma Ayini',description:'Yakındaki en yaralı gezgini iyileştirir ve bir uzvunu geri getirir.',
      kind:'heal',windup:51,cooldown:760,mana:31,reach:7,power:39,regenerate:true } },
  ...NEW_PATHS
]
export const ELITE_BY_ID=new Map(ADVANCED.map(entry=>[entry.gift,entry]))

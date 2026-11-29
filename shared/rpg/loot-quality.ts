import { seededRandom } from '../world/random.js'
import { template, type Item } from './items.js'

export const RARITIES = ['ordinary','uncommon','rare','epic','legendary'] as const
export type Rarity=typeof RARITIES[number]
export const RARITY_NAMES:Record<Rarity,string>={ordinary:'Sıradan',uncommon:'Kaliteli',rare:'Nadir',epic:'Destansı',legendary:'Efsanevi'}
export const AFFIXES = ['strength','dexterity','endurance','intelligence','willpower','perception','physical','magic','guard','focus'] as const
export type Affix=typeof AFFIXES[number]
export const AFFIX_LABELS:Record<Affix,string>={strength:'Güç',dexterity:'Çeviklik',endurance:'Dayanıklılık',intelligence:'Zekâ',
  willpower:'İrade',perception:'Algı',physical:'Fiziksel hasar',magic:'Büyü hasarı',guard:'Savunma',focus:'Mana yenilenmesi'}
export const MAX_AFFIXES=3

export function rollQuality(item:Item,seed:number,entity:number,depth:number):Item {
  if (!template(item).slot || template(item).slot==='bag') return item
  const rng=seededRandom((seed^Math.imul(entity+193,0x9e3779b1)^Math.imul(depth+13,0x8c2d4d))>>>0)
  const elite=Math.min(depth,14)
  const roll=rng()
  const rarity:Rarity=depth>=5&&roll<.0015*elite?'legendary':depth>=2&&roll<.014+elite*.005?'epic':
    roll<.082+elite*.011?'rare':roll<.38+elite*.015?'uncommon':'ordinary'
  const index=Math.max(RARITIES.indexOf(rarity),RARITIES.indexOf(template(item).rarity))
  if(index===0)return item
  const affixes:Partial<Record<Affix,number>>={}
  const pool=[...AFFIXES]
  for(let i=0;i<Math.min(index,MAX_AFFIXES);i++){
    const [key]=pool.splice(Math.floor(rng()*pool.length),1)
    affixes[key]=1+Math.floor(rng()*index)
  }
  return {...item,rarity:RARITIES[index],affixes}
}

export function validQuality(item:Item) {
  if(item.rarity!==undefined && !RARITIES.includes(item.rarity))return false
  if(item.affixes===undefined)return true
  if(!template(item).slot || !item.affixes||typeof item.affixes!=='object'||Array.isArray(item.affixes))return false
  const entries=Object.entries(item.affixes)
  return entries.length<=MAX_AFFIXES&&entries.every(([key,value])=>-1!==AFFIXES.indexOf(key as Affix)&&Number.isSafeInteger(value)&&value>=1&&value<=4)
}

export function qualityLabel(item:Item) {
  if(!item.rarity&&!item.affixes)return ''
  const affixes=Object.entries(item.affixes??{}).map(([key,value])=>AFFIX_LABELS[key as Affix]+' +'+value)
  return [RARITY_NAMES[item.rarity??template(item).rarity],...affixes].join(' · ')
}

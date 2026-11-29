import type { Affix, Rarity } from './loot-quality.js'
import type { Kit } from '../characters/kit.js'

export const GEAR_SLOTS = ['head','torso','shoulders','gloves','legs','feet','cape','right','left','bag','ring','necklace','talisman'] as const
export type Slot = typeof GEAR_SLOTS[number]
type Template = { name: string; slot?: Slot; weight: number; rarity: Rarity; weapon?: Kit; stack: number; price?: number; capacity?: number; armor?:number }
export const ITEMS = {
  rags: { name: 'Yamalı paçavra', slot: 'torso', weight: 1.1, rarity: 'ordinary', stack: 1 },
  leather: { name: 'Yıpranmış deri', slot: 'torso', weight: 2.5, rarity: 'ordinary', stack: 1 },
  plate: { name: 'Eski metal göğüslük', slot: 'torso', weight: 4.8, rarity: 'uncommon', stack: 1 },
  chain: { name:'Kör halkalı zincir', slot:'torso', weight:3.6, rarity:'rare', stack:1, armor:2.25, price:145 },
  hood: { name:'Keçe başlık', slot:'head', weight:.45, rarity:'ordinary', stack:1, armor:.65, price:29 },
  helm: { name:'Kırık demir miğfer', slot:'head', weight:1.8, rarity:'uncommon', stack:1, armor:3, price:86 },
  pauldron: { name:'Eski omuzluklar', slot:'shoulders', weight:1.8, rarity:'uncommon', stack:1, armor:2.3, price:68 },
  gloves: { name:'Dikilmiş bileklik', slot:'gloves', weight:.45, rarity:'ordinary', stack:1, armor:.85, price:25 },
  greaves: { name:'Perçinli tozluklar', slot:'legs', weight:2.2, rarity:'uncommon', stack:1, armor:2.4, price:68 },
  boots: { name:'Kalın tabanlı eski bot', slot:'feet', weight:.8, rarity:'ordinary', stack:1, armor:.8, price:36 },
  cape: { name:'Solgun küllük', slot:'cape', weight:.8, rarity:'uncommon', stack:1, armor:1, price:49 },
  sword: { name: 'Eski kılıç', slot: 'right', weight: 2.8, rarity: 'uncommon', weapon: 'armor', stack: 1 },
  longsword:{name:'Uzun çelik kılıç',slot:'right',weight:3.3,rarity:'uncommon',weapon:'armor',stack:1,price:118},
  greatsword:{name:'Çift elli demir kılıç',slot:'right',weight:6.2,rarity:'rare',weapon:'armor',stack:1,price:186},
  axe:{name:'Yarık ağızlı balta',slot:'right',weight:2.7,rarity:'ordinary',weapon:'armor',stack:1,price:51},
  greataxe:{name:'İki elli savaş baltası',slot:'right',weight:6.5,rarity:'rare',weapon:'armor',stack:1,price:179},
  mace:{name:'Dilme başlı topuz',slot:'right',weight:3.2,rarity:'uncommon',weapon:'armor',stack:1,price:83},
  hammer:{name:'Perçinli savaş çekici',slot:'right',weight:4.7,rarity:'uncommon',weapon:'armor',stack:1,price:134},
  spear:{name:'Dar uçlu mızrak',slot:'right',weight:2.9,rarity:'uncommon',weapon:'farmer',stack:1,price:72},
  warstaff:{name:'Demir çemberli savaş asası',slot:'right',weight:2.4,rarity:'ordinary',weapon:'student',stack:1,price:55},
  runestaff:{name:'Rünlü karaağaç asa',slot:'right',weight:2.2,rarity:'rare',weapon:'student',stack:1,price:161},
  longbow:{name:'Uzun porsuk yayı',slot:'right',weight:2.3,rarity:'uncommon',stack:1,price:96},
  doublet:{name:'Kapitoneli kumaş kaftan',slot:'torso',weight:1.6,rarity:'ordinary',armor:1.2,stack:1,price:45},
  hardleather:{name:'Perçinli sert deri',slot:'torso',weight:3.3,rarity:'uncommon',armor:2.1,stack:1,price:103},
  ironshield:{name:'Solgun metal kalkan',slot:'left',weight:4.1,rarity:'rare',armor:1.45,stack:1,price:121},
  ring:{name:'Eski bakır yüzük',slot:'ring',weight:.1,rarity:'uncommon',stack:1,price:58},
  pendant:{name:'Kül taşı kolye',slot:'necklace',weight:.15,rarity:'rare',stack:1,price:91},
  talisman:{name:'Kemik düğümlü tılsım',slot:'talisman',weight:.13,rarity:'uncommon',stack:1,price:69},
  pitchfork: { name: 'Eski dirgen', slot: 'right', weight: 2.2, rarity: 'ordinary', weapon: 'farmer', stack: 1 },
  dagger: { name: 'Paslı hançer', slot: 'right', weight: .5, rarity: 'ordinary', weapon: 'drifter', stack: 1 },
  bow: { name: 'Kısa porsuk yayı', slot:'right', weight:1.5, rarity:'ordinary', stack:1, price:42 },
  crossbow: { name: 'Yıpranmış arbalet', slot:'right', weight:3.6, rarity:'uncommon', stack:1, price:110 },
  arrow: { name: 'Tüylü ok', weight:.08, rarity:'ordinary', stack:25, price:3 },
  bolt: { name: 'Arbalet oku', weight:.13, rarity:'ordinary', stack:20, price:5 },
  staff: { name: 'Budaklı ahşap asa', slot: 'right', weight: 1.3, rarity: 'ordinary', weapon: 'student', stack: 1 },
  buckler: { name: 'Ahşap kalkan', slot: 'left', weight: 2, rarity: 'ordinary', stack: 1 },
  bandage: { name: 'Soluk keten sargı', weight: .18, rarity: 'ordinary', stack: 5, price: 12 },
  health: { name: 'Küçük can iksiri', weight: .25, rarity: 'ordinary', stack: 4, price: 30 },
  mana: { name: 'Küçük mana iksiri', weight: .25, rarity: 'ordinary', stack: 4, price: 28 },
  vigor: { name: 'Stamina iksiri', weight: .25, rarity: 'ordinary', stack: 4, price: 24 },
  antidote: { name: 'Panzehir', weight: .18, rarity: 'uncommon', stack: 3, price: 36 },
  cleanse: { name: 'Lanet giderme parşömeni', weight: .18, rarity: 'uncommon', stack: 3, price: 44 },
  regeneration: { name:'Uzuv Onarma Parşömeni', weight:.21, rarity:'rare', stack:2, price:175 },
  pack6: { name: 'Yıpranmış çanta', slot:'bag', weight:.4, rarity:'ordinary', stack:1, price:0, capacity:6 },
  pack10: { name: 'Gezgin çantası', slot:'bag', weight:.6, rarity:'ordinary', stack:1, price:400, capacity:10 },
  pack14: { name: 'Maceracı çantası', slot:'bag', weight:.8, rarity:'uncommon', stack:1, price:1200, capacity:14 },
  pack18: { name: 'Sefer çantası', slot:'bag', weight:1.0, rarity:'uncommon', stack:1, price:3000, capacity:18 },
  pack24: { name: 'Uçurum çantası', slot:'bag', weight:1.3, rarity:'rare', stack:1, price:7500, capacity:24 },
  pack30: { name: 'Boyutsal çanta', slot:'bag', weight:1.5, rarity:'rare', stack:1, price:15000, capacity:30 }
} as const satisfies Record<string, Template>
export type ItemKey = keyof typeof ITEMS
export interface Item { id: string; template: ItemKey; durability: number; rank?: number; quantity?: number; rarity?:Rarity; affixes?:Partial<Record<Affix,number>> }
export type Gear = Partial<Record<Slot, Item>>
export const BAG_CAPACITY = 6
export const bagCapacity = (gear: Gear) => gear.bag ? template(gear.bag).capacity ?? BAG_CAPACITY : BAG_CAPACITY
export const STARTER_WEAPON = { farmer: 'pitchfork', drifter: 'dagger', student: 'staff' } as const
export const itemTemplate = (id: ItemKey): Template => ITEMS[id]
export const template = (item: Item) => itemTemplate(item.template)
export const quantity = (item: Item) => item.quantity ?? 1
export const itemName = (item: Item) => template(item).name + (quantity(item) > 1 ? ' ×' + quantity(item) : '')
export const itemUnits = (items: readonly Item[], key: ItemKey) =>
  items.reduce((units,item) => units + (item.template === key ? quantity(item) : 0), 0)
export const validQuantity = (value: unknown, key: ItemKey): value is number | undefined =>
  value === undefined || (typeof value === 'number' && Number.isSafeInteger(value) && value >= 1 && value <= itemTemplate(key).stack)
export const withQuantity = (item: Item, units: number): Item => ({ ...item, quantity: units === 1 ? undefined : units })

export function storeStack(items: Item[], item: Item, capacity: number) {
  if (!validQuantity(item.quantity,item.template) || items.some(entry => entry.id === item.id)) return false
  const limit = template(item).stack
  const merge = limit > 1 && items.find(entry => entry.template === item.template && entry.durability === item.durability &&
    entry.rank === item.rank && entry.rarity===item.rarity && !entry.affixes&&!item.affixes && quantity(entry) + quantity(item) <= limit)
  if (merge) items[items.indexOf(merge)] = withQuantity(merge,quantity(merge)+quantity(item))
  else {
    if (items.length >= capacity) return false
    items.push(item)
  }
  return true
}

export function takeStack(items: Item[], id: string, units?: number, splitId?: string): Item | undefined {
  const index = items.findIndex(item => item.id === id)
  const item = items[index]
  if (!item) return
  const taken = units ?? quantity(item)
  if (!Number.isSafeInteger(taken) || taken < 1 || taken > quantity(item)) return
  if (taken === quantity(item)) return items.splice(index,1)[0]
  if (!splitId || items.some(entry => entry.id === splitId)) return
  items[index] = withQuantity(item, quantity(item) - taken)
  return withQuantity({ ...item, id:splitId }, taken)
}

export function moveStack(source: Item[], target: Item[], id: string, capacity: number, units?: number, splitId?: string) {
  const updated = source.slice()
  const item = takeStack(updated,id,units,splitId)
  if (!item || !storeStack(target,item,capacity)) return false
  source.splice(0,source.length,...updated)
  return true
}
export function equipItem(gear: Gear, bag: Item[], id: string) {
  const index = bag.findIndex(item => item.id === id)
  if (index < 0) return false
  const item = bag[index], slot = template(item).slot
  if (!slot) return false
  const previous = gear[slot]
  if (slot === 'bag' && bag.length - 1 + Number(Boolean(previous)) > (template(item).capacity ?? BAG_CAPACITY)) return false
  bag.splice(index, 1)
  gear[slot] = item
  if (previous) bag.push(previous)
  return true
}
export function unequipItem(gear: Gear, bag: Item[], slot: Slot) {
  const item = gear[slot]
  if (!item || bag.length >= (slot === 'bag' ? BAG_CAPACITY : bagCapacity(gear))) return false
  bag.push(item)
  delete gear[slot]
  return true
}

export const CONSUMABLES = {
  bandage: { ticks:75, effect:18 }, health: { ticks:49, effect:34 }, mana: { ticks:49, effect:25 },
  vigor: { ticks:41, effect:38 }, antidote: { ticks:56, effect:0 }, cleanse: { ticks:66, effect:0 }, regeneration: { ticks:112, effect:0 }
} as const
export type Consumable = keyof typeof CONSUMABLES
export const isConsumable = (id: unknown): id is Consumable => typeof id === 'string' && Object.hasOwn(CONSUMABLES,id)

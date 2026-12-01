import { priceOverride } from '../combat/tuning.js'
import { bagCapacity, isConsumable, itemTemplate, quantity, storeStack, takeStack, template, validQuantity, withQuantity, type ItemKey } from './items.js'
import { RACES } from './races.js'
import type { Character } from './save.js'

export const BAGS = ['pack6','pack10','pack14','pack18','pack24','pack30'] as const
const CORE_STOCK = ['bandage','health','mana','vigor','antidote','cleanse','buckler','leather','bow','arrow','bolt','hood','gloves','boots','axe','warstaff','doublet'] as const
const EQUIPMENT_PRICES: Partial<Record<ItemKey, number>> = {
  rags: 8, sword: 85, leather: 65, plate: 175, buckler: 38, pitchfork: 21, dagger: 23, staff: 23
}
export const buyPrice = (id: ItemKey) => priceOverride(id) ?? itemTemplate(id).price ?? EQUIPMENT_PRICES[id] ?? 0
export const salePrice = (id: ItemKey) => Math.floor(buyPrice(id) * .38)
export const stock = (depth: number): ItemKey[] => [...CORE_STOCK, ...BAGS,
  ...(depth >= 1 ? ['sword','plate','crossbow','chain','helm','pauldron','greaves','cape','longsword','spear','mace','longbow','hardleather','ring','talisman'] as const : []), ...(depth >= 2 ? ['regeneration','greatsword','greataxe','hammer','runestaff','ironshield','pendant'] as const : [])]
export const supplyCount = (character: Character) => character.bag.reduce((count,item) => count+(isConsumable(item.template)?quantity(item):0),0)
export const supplyLimit = (character: Character) => RACES[character.race].consumables

export function buy(character: Character, id: ItemKey, instance: string, depth: number, count = 1) {
  const price = buyPrice(id) * count
  if (!validQuantity(count,id) || !stock(depth).includes(id) || !price || character.gold < price ||
      [...character.bag,...Object.values(character.gear)].some(item => item.id === instance) ||
      !storeStack(character.bag,withQuantity({ id:instance,template:id,durability:100 },count),bagCapacity(character.gear))) return false
  character.gold -= price
  return true
}
export function sell(character: Character, id: string, count?: number) {
  const item = character.bag.find(item => item.id === id)
  if (!item) return false
  const price = salePrice(item.template)
  if (!price || !takeStack(character.bag,id,count,'units-sold')) return false
  character.gold += price * (count ?? quantity(item))
  return true
}
export function smith(character: Character, id: string, mode: 'repair' | 'upgrade') {
  const item = [...Object.values(character.gear),...character.bag].find(item => item.id === id)
  if (!item || !['right','left','torso'].includes(template(item).slot ?? '')) return false
  const rank = item.rank ?? 0
  if (mode === 'repair' && item.durability >= 100 || mode === 'upgrade' && (rank >= 3 || item.durability !== 100)) return false
  const price = mode === 'repair' ? Math.ceil((100-item.durability)/6) : 60 * (rank+1)
  if (character.gold < price) return false
  character.gold -= price
  if (mode === 'repair') item.durability = 100
  else item.rank = rank + 1
  return true
}

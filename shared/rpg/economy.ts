import { bagCapacity, isConsumable, itemTemplate, template, type ItemKey } from './items.js'
import { RACES } from './races.js'
import type { Character } from './save.js'

export const BAGS = ['pack6','pack10','pack14','pack18','pack24','pack30'] as const
const CORE_STOCK = ['bandage','health','mana','vigor','antidote','cleanse','buckler','leather','bow','arrow','bolt','hood','gloves','boots'] as const
const EQUIPMENT_PRICES: Partial<Record<ItemKey, number>> = {
  rags: 8, sword: 85, leather: 65, plate: 175, buckler: 38, pitchfork: 21, dagger: 23, staff: 23
}
export const buyPrice = (id: ItemKey) => itemTemplate(id).price ?? EQUIPMENT_PRICES[id] ?? 0
export const salePrice = (id: ItemKey) => Math.floor(buyPrice(id) * .38)
export const stock = (depth: number): ItemKey[] => [...CORE_STOCK, ...BAGS,
  ...(depth >= 1 ? ['sword','plate','crossbow','chain','helm','pauldron','greaves','cape'] as const : [])]
export const supplyCount = (character: Character) => character.bag.filter(item => isConsumable(item.template)).length
export const supplyLimit = (character: Character) => RACES[character.race].consumables

export function buy(character: Character, id: ItemKey, instance: string, depth: number) {
  const price = buyPrice(id)
  if (!stock(depth).includes(id) || !price || character.bag.length >= bagCapacity(character.gear) || character.gold < price ||
      [...character.bag,...Object.values(character.gear)].some(item => item.id === instance)) return false
  character.gold -= price
  character.bag.push({ id:instance,template:id,durability:100 })
  return true
}
export function sell(character: Character, id: string) {
  const index = character.bag.findIndex(item => item.id === id)
  if (index < 0) return false
  const price = salePrice(character.bag[index].template)
  if (!price) return false
  character.bag.splice(index,1)
  character.gold += price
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

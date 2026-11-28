import type { Kit } from '../characters/kit.js'

export const GEAR_SLOTS = ['head','torso','shoulders','gloves','legs','feet','cape','right','left','bag'] as const
export type Slot = typeof GEAR_SLOTS[number]
type Template = { name: string; slot?: Slot; weight: number; rarity: 'ordinary' | 'uncommon' | 'rare'; weapon?: Kit; stack: number }
export const ITEMS = {
  rags: { name: 'Yamalı paçavra', slot: 'torso', weight: 1.1, rarity: 'ordinary', stack: 1 },
  leather: { name: 'Yıpranmış deri', slot: 'torso', weight: 2.5, rarity: 'ordinary', stack: 1 },
  plate: { name: 'Eski metal göğüslük', slot: 'torso', weight: 4.8, rarity: 'uncommon', stack: 1 },
  sword: { name: 'Eski kılıç', slot: 'right', weight: 2.8, rarity: 'uncommon', weapon: 'armor', stack: 1 },
  pitchfork: { name: 'Eski dirgen', slot: 'right', weight: 2.2, rarity: 'ordinary', weapon: 'farmer', stack: 1 },
  dagger: { name: 'Paslı hançer', slot: 'right', weight: .5, rarity: 'ordinary', weapon: 'drifter', stack: 1 },
  staff: { name: 'Budaklı ahşap asa', slot: 'right', weight: 1.3, rarity: 'ordinary', weapon: 'student', stack: 1 },
  buckler: { name: 'Ahşap kalkan', slot: 'left', weight: 2, rarity: 'ordinary', stack: 1 },
  bandage: { name: 'Soluk keten sargı', weight: .18, rarity: 'ordinary', stack: 1 }
} as const satisfies Record<string, Template>
export type ItemKey = keyof typeof ITEMS
export interface Item { id: string; template: ItemKey; durability: number }
export type Gear = Partial<Record<Slot, Item>>
export const BAG_CAPACITY = 6
export const STARTER_WEAPON = { farmer: 'pitchfork', drifter: 'dagger', student: 'staff' } as const
export const template = (item: Item): Template => ITEMS[item.template]
export function equipItem(gear: Gear, bag: Item[], id: string) {
  const index = bag.findIndex(item => item.id === id)
  if (index < 0) return false
  const item = bag[index], slot = template(item).slot
  if (!slot) return false
  const previous = gear[slot]
  bag.splice(index, 1)
  gear[slot] = item
  if (previous) bag.push(previous)
  return true
}
export function unequipItem(gear: Gear, bag: Item[], slot: Slot) {
  const item = gear[slot]
  if (!item || bag.length >= BAG_CAPACITY) return false
  bag.push(item)
  delete gear[slot]
  return true
}

import type { Biome } from '../world/dungeon-options.js'
import { seededRandom } from '../world/random.js'
import type { ItemKey } from '../rpg/items.js'
import { bossRole, type EnemyRole } from './enemies.js'

const LOOT:Record<EnemyRole|'skeleton',readonly ItemKey[]>={
  skeleton:['bandage','gloves','hood','boots'],
  archer:['arrow','arrow','arrow','bow','gloves'],
  brute:['greaves','pauldron','leather'],
  mage:['mana','cleanse','cape'],
  rotter:['bandage','antidote','leather'], knight:['helm','chain','sword'], bonebeast:['greaves','vigor'],
  venomkin:['antidote','gloves','bandage'], warlock:['mana','staff','cleanse'],
  'rot-king':['regeneration','chain','plate'], 'high-priest':['regeneration','cleanse','helm','staff'],
  boss:['chain','helm','plate','crossbow']
}
export function encounterLoot(role:EnemyRole|undefined,biome:Biome,seed:number,index:number):ItemKey|undefined{
  const random=seededRandom((seed^Math.imul(index+3,0x12be3997))>>>0)
  const list=LOOT[role??'skeleton']
  if(!bossRole(role)&&random()>(biome==='rot'?.39:.32))return
  return list[Math.floor(random()*list.length)]
}

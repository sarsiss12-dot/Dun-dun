import { DEFAULT_LOOK } from '../../shared/rpg/races.js'
import type { Outfit } from './starting-kit.js'
import type { Race, Appearance } from '../../shared/rpg/races.js'
import type { Gear, ItemKey, Slot } from '../../shared/rpg/items.js'

interface Resident { name:string; station:'merchant'|'smith'|'training'|'stash'|'teacher'; race:Race; outfit:Outfit;
  look:Partial<Appearance>; gear:Partial<Record<Slot,ItemKey>>; offset:number; line:string }
export const RESIDENTS:readonly Resident[]=[
  {name:'Şule',station:'merchant',race:'human',outfit:'drifter',look:{hair:2,beard:0,eyes:2},gear:{torso:'leather',bag:'pack14'},offset:0,
    line:'Hazırlığını burada yap. Mahzende sana ikinci bir tezgâh açamam.'},
  {name:'Boran',station:'smith',race:'dwarf',outfit:'farmer',look:{build:2,hair:0,beard:2},gear:{gloves:'gloves',torso:'leather'},offset:0,
    line:'Çeliği masaya koy. Pasın altında hâlâ kullanılabilir bir ağız var mı, bakalım.'},
  {name:'Yalım',station:'training',race:'orc',outfit:'farmer',look:{build:1,hair:0,beard:0},gear:{shoulders:'pauldron'},offset:.54,
    line:'Duruşunu toparla. İlk adımın dövüşün kalanını belirler.'},
  {name:'Mira',station:'teacher',race:'ashborn',outfit:'student',look:{hair:2,beard:0,hairColor:2},gear:{cape:'cape'},offset:-.65,
    line:'Kıvılcımı çağırmadan önce nefesini tut. Sonrasını titreyen eller belirler.'},
  {name:'Derin',station:'stash',race:'elf',outfit:'student',look:{hair:1,beard:0,eyes:1},gear:{torso:'leather'},offset:0,
    line:'Kasadaki eşyalar senin gezginlerinindir. Anahtarı bende, hakkı sende.'}
]
export function residentAvatar(npc:Resident){
  const gear=Object.fromEntries(Object.entries(npc.gear).map(([slot,template])=>[slot,{id:slot,template,durability:100}])) as Gear
  return {race:npc.race,look:{...DEFAULT_LOOK,...npc.look},gear}
}

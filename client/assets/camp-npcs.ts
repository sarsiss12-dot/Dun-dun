import { DEFAULT_LOOK } from '../../shared/rpg/races.js'
import type { Outfit } from './starting-kit.js'
import type { Race, Appearance } from '../../shared/rpg/races.js'
import type { Gear, ItemKey, Slot } from '../../shared/rpg/items.js'

interface Resident { name:string; station:'merchant'|'smith'|'training'|'stash'|'teacher'; race:Race; outfit:Outfit;
  look:Partial<Appearance>; gear:Partial<Record<Slot,ItemKey>>; offset:number; line:string
  /** Alpha.12 short contextual tutorial: one fact the player needs at this station (short, no wall of text). */
  tip:{ title:string; text:string } }
export const RESIDENTS:readonly Resident[]=[
  {name:'Şule',station:'merchant',race:'human',outfit:'drifter',look:{hair:2,beard:0,eyes:2},gear:{torso:'leather',bag:'pack14'},offset:0,
    line:'Hazırlığını burada yap. Mahzende sana ikinci bir tezgâh açamam.',
    tip:{title:'Parti ödülü',text:'Altın ve XP; hasar, etkili şifa, koruma ve canlandırma katkısına göre bölünür. AFK pay almaz. Yerden ilk alan eşyanın sahibidir.'}},
  {name:'Boran',station:'smith',race:'dwarf',outfit:'farmer',look:{build:2,hair:0,beard:2},gear:{gloves:'gloves',torso:'leather'},offset:0,
    line:'Çeliği masaya koy. Pasın altında hâlâ kullanılabilir bir ağız var mı, bakalım.',
    tip:{title:'Yükseltme',text:'Önce tam onar. Silah rütbesi hasarı, gövde rütbesi savunmayı artırır. Kıyas kartı farkı sayı ile gösterir.'}},
  {name:'Yalım',station:'training',race:'orc',outfit:'farmer',look:{build:1,hair:0,beard:0},gear:{shoulders:'pauldron'},offset:.54,
    line:'Duruşunu toparla. İlk adımın dövüşün kalanını belirler.',
    tip:{title:'SP',text:'SP hem eğitim hem teknik için harcanır. Yeni teknik için SP ayır. Çeviklik ve Algı 15’te durur.'}},
  {name:'Mira',station:'teacher',race:'ashborn',outfit:'student',look:{hair:2,beard:0,hairColor:2},gear:{cape:'cape'},offset:-.65,
    line:'Kıvılcımı çağırmadan önce nefesini tut. Sonrasını titreyen eller belirler.',
    tip:{title:'Teknik',text:'Öğrendiğin teknik boş Z/X yuvasına girer. Düğmeye dokun; bekleme süresi düğmenin üstünde görünür.'}},
  {name:'Derin',station:'stash',race:'elf',outfit:'student',look:{hair:1,beard:0,eyes:1},gear:{torso:'leather'},offset:0,
    line:'Kasadaki eşyalar senin gezginlerinindir. Anahtarı bende, hakkı sende.',
    tip:{title:'Derinlik',text:'11, 21 ve 31. derinlikte boss yeni saldırı kazanır. Yerdeki işaretten çık, Kara mühürü vurarak kır.'}}
]
export function residentAvatar(npc:Resident){
  const gear=Object.fromEntries(Object.entries(npc.gear).map(([slot,template])=>[slot,{id:slot,template,durability:100}])) as Gear
  return {race:npc.race,look:{...DEFAULT_LOOK,...npc.look},gear}
}
/** The resident's line and the station tip card; text only, so it works in local, verified and online panels alike. */
export function residentNote(npc:Resident){
  const box=document.createElement('div')
  const line=document.createElement('p')
  line.className='resident-line'
  line.textContent=npc.name+' · '+npc.line
  const tip=document.createElement('p')
  tip.className='resident-tip'
  const title=document.createElement('b')
  title.textContent=npc.tip.title
  tip.append(title,' '+npc.tip.text)
  box.append(line,tip)
  return box
}

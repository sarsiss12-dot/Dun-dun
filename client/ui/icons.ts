import { ITEMS, itemTemplate, type ItemKey, type Slot } from '../../shared/rpg/items.js'
import { abilityAt } from '../../shared/rpg/class-abilities.js'
import { SKILLS } from '../../shared/rpg/skills.js'
import { classNode } from '../../shared/rpg/classes.js'

const glyphs = {
  dice: 'M6 10 16 5l10 5v12l-10 5-10-5zm0 0 10 5 10-5m-10 5v12M11 17h.1m10 1h.1m-4-9h.1',
  sword: 'M5 27l4-4m-1-4 6 6m-3-3L25 6l3-2-1 5-13 15M6 25l3 3',
  dagger: 'M6 26l6-6m-3-3 6 6m-3-3 5-11 9-3-3 9-10 6',
  axe: 'M6 27 23 8m-7 4 3-8 8 3 2 6-8 5-3-6',
  hammer: 'm6 28 14-17m-7-1 5-6 10 7-4 6z',
  mace: 'M6 27 19 13m0 0-3-4 4-1 1-4 4 2 4-1-1 4 2 3-4 2-3 3z',
  spear: 'M5 28 22 11m-2 2 1-7 7-3-3 7z',
  fork: 'M6 27 20 13m-6-6 5 6 5-5m-8 4 7-8m1 4 4-4',
  staff: 'M7 28 19 12m0 0-2-4 2-4 5 1 3 5-5 4z',
  bow: 'M8 4c20 1 22 23 3 25L8 4zm-1 18L28 8m-6 1 6-1-2 6',
  crossbow: 'M5 7c9 1 16 7 20 19M5 7l20 19M4 24 25 5m-5 0h5v5m-21 9 7 7',
  arrow: 'M5 27 27 5m-9 2 9-2-2 8M5 21v6h6',
  shield: 'M16 4 26 8v8c0 6-5 10-10 13C11 26 6 22 6 16V8zm0 3v17m-6-13h12',
  helm: 'M6 23V12c0-5 4-9 10-9s10 4 10 9v11l-5 5-2-6h-6l-2 6zm2-8h16m-8 0v5',
  armor: 'M12 5 5 8l2 8 4-1-1 12h12l-1-12 4 1 2-8-7-3-4 5zM11 21h10',
  gloves: 'M10 27l-2-13 3-1 2 3 1-10 3 1v6l2-8 3 1-1 9 3-5 3 2-3 14zm1-5h12',
  legs: 'M9 4h14l2 24h-7l-2-14-2 14H7zm1 6h12',
  boots: 'M8 5h11v14l8 3v5H5v-6l4-2zm1 7h10',
  cape: 'M11 5 4 27l7-3 5 4 7-4 5 3-6-22zm4 5-3 10m7-10 3 10',
  jewel: 'm16 5 8 8-8 11-8-11zm-9 8H4v10l6 5h12l6-5V13h-3',
  bag: 'M11 9V7c0-5 10-5 10 0v2M8 9h16l4 8-3 10H7L4 17zm0 6 8 5 8-5m-8 3v5',
  potion: 'M12 4h8m-7 1v6L7 19v6l4 3h10l4-3v-6l-6-8V5M8 20h16',
  scroll: 'M11 5H6v5h5m0-5h12v20h4v4H10c-4 0-5-4-2-5h15M14 11h6m-6 5h6',
  bandage: 'M7 10h15c6 0 6 12 0 12H7c-5 0-5-12 0-12zm0 0c5 0 5 12 0 12m5-10 2 8m4-8 2 8',
  heart: 'M16 27 6 17c-8-9 4-16 10-8 6-8 18-1 10 8z',
  bolt: 'm18 3-11 15h8l-1 11 11-17h-8z',
  eye: 'M3 16c7-10 19-10 26 0-7 10-19 10-26 0zm16 0a3 3 0 1 0-6 0 3 3 0 0 0 6 0z',
  book: 'M4 7c6-2 9-1 12 2 3-3 6-4 12-2v17c-6-1-9 0-12 3-3-3-6-4-12-3zm12 2v18',
  flame: 'M16 3c3 8 12 11 10 19c-3 8-17 9-20 1-2-7 6-9 6-14l3 5z',
  frost: 'M16 4v24M6 10l20 12M6 22l20-12M12 6l4 4 4-4m-8 20 4-4 4 4',
  skull: 'M10 25v-5c-9-4-6-16 6-16s15 12 6 16v5zm1-11h2m6 0h2m-7 8v4m4-4v4',
  spark: 'm16 3 3 10 10 3-10 3-3 10-3-10-10-3 10-3z',
  trap: 'M4 24h24M6 21l4-12 4 12 4-12 4 12 4-12 2 12',
  arch: 'M6 27V14a10 10 0 0 1 20 0v13M10 27V15a6 6 0 0 1 12 0v12M4 27h24',
  mountain: 'M3 27 12 9l5 8 4-12 8 22zm5-7 5 2 3-4m4-3 4 3',
  paw: 'M8 22c0-4 4-8 8-8s8 4 8 8-4 5-8 3-8 2-8-3zM6 13l-2-4m8 1-1-6m9 6 1-6m5 9 2-4',
  fist: 'M10 25 6 19v-7l4-1 2-4h11l3 4v9l-5 5zm2-14v5m4-7v6m4-6v6',
  step: 'M7 19 15 6l7 4-6 13-5 4H5v-5zm12 5 6-6 4 5-4 5h-6',
  coin: 'M27 16a11 11 0 1 1-22 0 11 11 0 0 1 22 0zM16 8v16m4-11h-7l-1 3 8 2-1 3h-7',
  lock: 'M9 14V9a7 7 0 0 1 14 0v5M7 14h18v13H7zm9 4v5',
  hand: 'm9 23-4-7 3-2 5 3V6l3-2 2 3v6l3-2 6 3v9l-5 5h-9z',
  camera: 'M3 9h6l3-4h8l3 4h6v16H3zm18 8a5 5 0 1 0-10 0 5 5 0 0 0 10 0',
  check: 'M6 17l6 6 14-14',
  empty: 'M9 16h14m-7-7v14'
} as const

type Glyph = keyof typeof glyphs
const itemGlyph: Partial<Record<ItemKey, Glyph>> = {
  sword:'sword', longsword:'sword', greatsword:'sword', dagger:'dagger', axe:'axe', greataxe:'axe',
  hammer:'hammer', mace:'mace', spear:'spear', pitchfork:'fork', warstaff:'staff', runestaff:'staff', staff:'staff',
  bow:'bow', longbow:'bow', crossbow:'crossbow', arrow:'arrow', bolt:'arrow', bandage:'bandage',
  health:'potion', mana:'potion', vigor:'potion', antidote:'potion', cleanse:'scroll', regeneration:'scroll'
}
export const slotGlyph: Record<Slot, Glyph> = {
  head:'helm', torso:'armor', shoulders:'armor', gloves:'gloves', legs:'legs', feet:'boots', cape:'cape',
  right:'sword', left:'shield', bag:'bag', ring:'jewel', necklace:'jewel', talisman:'jewel'
}
const symbols: Record<string, Glyph> = {
  strength:'fist', dexterity:'step', endurance:'shield', intelligence:'book', willpower:'flame', perception:'eye',
  human:'helm', elf:'bow', dwarf:'hammer', orc:'fist', ashborn:'flame', reptile:'paw',
  farmer:'fork', drifter:'dagger', student:'book', ash:'arch', rot:'skull', ritual:'spark', frost:'frost',
  mine:'hammer', scarlet:'mountain', hp:'heart', stamina:'bolt', mana:'spark', gold:'coin', attack:'sword', block:'shield',
  'second-wind':'bolt', 'wind-step':'step', quake:'hammer', 'war-cry':'fist', 'soul-burst':'skull', 'shed-skin':'paw',
  dodge:'step', interact:'hand', danger:'trap', boss:'skull', learn:'book', lock:'eye', camera:'camera', pack:'bag'
}
const tree = { farmer:['shield','axe','fist'], drifter:['dagger','bow','paw'], student:['flame','spark','skull'] } as const
const tones = ['#d5ba82','#c9cdd5','#c38867','#9cc1bb','#aeadd9']
function accent(key: string) {
  let hash = 0
  for (const letter of key) hash = (Math.imul(hash,31)+letter.charCodeAt(0))>>>0
  return hash
}
export function iconGlyph(key: string): Glyph {
  if (Object.hasOwn(ITEMS,key)) {
    const item = key as ItemKey
    const slot = itemTemplate(item).slot
    return itemGlyph[item] ?? (slot ? slotGlyph[slot] : 'bag')
  }
  if (Object.hasOwn(symbols,key)) return symbols[key]
  const node = classNode(key)
  if (node && node.parent) return tree[node.root][Number(key.split('-')[1])-1]
  const ability = abilityAt(key)
  if (ability) {
    if (ability.shot) return ({ fire:'flame', ice:'frost', arrow:'arrow', bolt:'crossbow', spark:'spark', soul:'skull', snare:'trap' } as const)[ability.shot]
    if (ability.kind === 'summon') return ability.summon==='hound'?'paw':'skull'
    if (ability.kind === 'protect') return 'shield'
    if (ability.kind === 'heal') return 'heart'
    return ({ farmer:'fist', drifter:'dagger', student:'spark' } as const)[ability.branch.split('-')[0] as keyof typeof tree]
  }
  const skill = SKILLS.find(entry=>entry.id===key)
  return skill ? skill.branch ? iconGlyph(skill.branch) : symbols[skill.root] : Object.hasOwn(glyphs,key) ? key as Glyph : 'empty'
}

// Cached inline vectors share path source and never allocate a canvas or a WebGL context.
const cache = new Map<string,string>()
export function glyphSvg(key: string) {
  let svg = cache.get(key)
  if (svg) return svg
  const hash = accent(key)
  const item = Object.hasOwn(ITEMS,key)
  const color = key==='health'?'#e79186':key==='mana'?'#9fafe3':key==='vigor'?'#b7c98c':tones[hash%tones.length]
  const motif = (hash & 7) + 1
  svg = '<svg class="abyss-icon" viewBox="0 0 32 32" aria-hidden="true" focusable="false" style="--icon-ink:'+color+'">'+
    (item || !Object.hasOwn(symbols,key)?'<path class="icon-seal" d="M3 19v10h'+(3+motif)+'m'+(17-motif)+'-26h'+(3+motif)+'v10"/>' : '')+
    '<path class="icon-ink" d="'+glyphs[iconGlyph(key)]+'"/></svg>'
  if(cache.size<384) cache.set(key,svg)
  return svg
}
export function icon(key: string) {
  const template = document.createElement('template')
  template.innerHTML = glyphSvg(key)
  return template.content.firstElementChild!
}

import { itemTemplate, itemName, quantity, template, GEAR_SLOTS, type Gear, type Item, type ItemKey, type Slot } from '../../shared/rpg/items.js'
import { AFFIX_LABELS, RARITY_NAMES, type Affix } from '../../shared/rpg/loot-quality.js'
import { statsFor, trainable, trainLimit, type Stats } from '../../shared/rpg/progression.js'
import type { Character } from '../../shared/rpg/save.js'
import { compareItem } from '../../shared/rpg/compare.js'
import { glyphSvg, icon, slotGlyph } from './icons.js'

export const SLOT_NAMES: Record<Slot,string> = {
  head:'Baş',torso:'Gövde',shoulders:'Omuz',gloves:'Eller',legs:'Bacak',feet:'Ayak',cape:'Pelerin',
  right:'Sağ el',left:'Sol el',bag:'Çanta',ring:'Yüzük',necklace:'Kolye',talisman:'Tılsım'
}
export const STAT_NAMES: Record<keyof Stats,string> = {
  strength:'Güç', dexterity:'Çeviklik', endurance:'Dayanıklılık', intelligence:'Zekâ', willpower:'İrade', perception:'Algı'
}
const derived = {
  hp:'Can',stamina:'Dayanma gücü',mana:'Mana',physicalDamage:'Fiziksel hasar çarpanı',
  magicDamage:'Büyü hasarı çarpanı',physicalDefense:'Fiziksel savunma',magicDefense:'Büyü savunması',
  staminaRegen:'Dayanma gücü yenilenmesi',manaRegen:'Mana yenilenmesi',carryWeight:'Taşıma eşiği',
  equipmentWeight:'Kuşanılan ağırlık',mobility:'Hareket çarpanı',posture:'Duruş',dodge:'Kaçınma mesafesi çarpanı',
  dodgeCost:'Kaçınma stamina bedeli',rangedDamage:'Yay/arbalet hasarı çarpanı',trapWard:'Tuzak hasarı azaltma',senseRange:'Düzenek sezme mesafesi'
} as const satisfies Record<keyof ReturnType<typeof statsFor>,string>
const formatter = new Intl.NumberFormat('tr-TR',{maximumFractionDigits:3})
export const number = (value:number) => formatter.format(value)
export function statDifferences(character: Character, stat: keyof Stats) {
  const { stats, race, gear, skills } = character
  const next = { ...stats, [stat]: Math.min(99, stats[stat]+1) }
  const before = statsFor(stats,race,gear,skills), after = statsFor(next,race,gear,skills)
  return (Object.keys(derived) as Array<keyof typeof derived>)
    .filter(key => before[key] !== after[key]).map(key=>({ key, name: derived[key], before: before[key], after: after[key] }))
}
// Short, true descriptions of what each point changes, including the indirect effects.
export const STAT_HINTS: Record<keyof Stats,string> = {
  strength:'Yakın/menzilli fiziksel hasar ve taşıma eşiği; ağır yük hareket ve kaçınmayı yavaşlatır.',
  dexterity:'Kaçınma mesafesi ve kaçınma stamina bedeli. 15 üstü etkisizdir.',
  endurance:'Can, stamina, stamina yenilenmesi, duruş ve fiziksel savunma.',
  intelligence:'Mana ve büyü hasarı.',
  willpower:'Mana yenilenmesi ve büyü savunması.',
  perception:'Yay/arbalet hasarı, tuzak hasarı azaltma; 7 ve üstünde yakındaki düzenek ve gizli geçitleri sezersin. 15 üstü etkisizdir.'
}
export function statCard(character: Character, stat: keyof Stats, control: HTMLButtonElement) {
  const card = document.createElement('article')
  card.className = 'stat-card'
  card.dataset.stat = stat
  card.innerHTML = '<div class="stat-title">'+glyphSvg(stat)+'<strong>'+STAT_NAMES[stat]+'</strong><b>'+character.stats[stat]+'</b></div>'
  const list = document.createElement('div')
  list.className = 'stat-changes'
  const rows = statDifferences(character,stat)
  for (const row of rows) {
    const value = document.createElement('span')
    value.textContent = row.name+' '+number(row.before)+' → '+number(row.after)
    list.append(value)
  }
  const capped = !trainable(character.stats, stat)
  const affix = Object.values(character.gear).reduce((sum, item) => sum + (item.affixes?.[stat] ?? 0), 0)
  if (capped) list.textContent = 'Etkili tavan ' + trainLimit(stat) + ' · daha fazla puan etki etmez, SP korunur'
  else if (!rows.length) list.textContent = affix > 0 ? 'Ekipman niteliğiyle tavanda · niteliği çıkarınca bu puan etkili olur' : 'Bu artışta özet değerler sabit'
  const hint = document.createElement('small')
  hint.className = 'stat-hint'
  hint.textContent = STAT_HINTS[stat] + ' Bedel: 1 SP, yalnız Abyss eğitmeninde.'
  control.disabled = character.sp < 1 || capped
  control.title = capped ? 'Etkili tavana ulaşıldı' : character.sp < 1 ? '1 SP gerekli' : 'Bir puan harca'
  card.append(list,hint,control)
  return card
}

export function emptySlot(label='Boş yuva', art='empty') {
  const empty=document.createElement('div')
  empty.className='item-empty'
  empty.append(icon(art))
  const name=document.createElement('small')
  name.textContent=label
  empty.append(name)
  return empty
}
export function itemGrid(label:string) {
  const grid=document.createElement('div')
  grid.className='item-grid'
  grid.setAttribute('aria-label',label)
  return grid
}
export function fillEmpty(grid: HTMLElement, count: number) {
  const fragment=document.createDocumentFragment()
  for(let i=0;i<count;i++)fragment.append(emptySlot())
  grid.append(fragment)
}

export function itemCard(item: Item | ItemKey, actions: readonly HTMLElement[], gear?: Gear, state: boolean | 'reserved'=false, price?:number) {
  const key=typeof item==='string'?item:item.template
  const def=itemTemplate(key)
  const rarity=(typeof item==='string'?undefined:item.rarity)??def.rarity
  const card=document.createElement('article')
  card.className='item-card'
  card.dataset.itemTemplate=key
  card.dataset.rarity=rarity
  const summary=document.createElement('summary')
  const label=document.createElement('span')
  label.className='item-label'
  label.textContent=typeof item==='string'?def.name:itemName(item)
  const meta=document.createElement('small')
  meta.textContent=(state==='reserved'?'Teklifte · ':state?'Kuşanıldı · ':'')+RARITY_NAMES[rarity]+(typeof item!=='string'&&item.rank ? ' · +'+item.rank : '')
  const tile=document.createElement('div')
  tile.className='item-tile'
  tile.append(icon(key))
  if (typeof item!=='string'&&quantity(item)>1) {
    const count=document.createElement('b')
    count.textContent=String(quantity(item))
    tile.append(count)
  }
  const titles=document.createElement('span')
  titles.append(label,meta)
  summary.append(tile,titles)
  const facts=document.createElement('div')
  facts.className='item-facts'
  const impact=typeof item==='string'?[]:Object.entries(item.affixes??{}).map(([key, value])=>AFFIX_LABELS[key as Affix]+' +'+value)
  const comparison=def.slot&&gear?.[def.slot]
  const weightDifference=comparison&&comparison.id!==(typeof item==='string'?'':item.id)?def.weight-template(comparison).weight:0
  const armor=def.armor??(key==='plate'?3:key==='leather'?1:undefined)
  const labels=[def.slot&&SLOT_NAMES[def.slot], number(def.weight)+' kg', armor!==undefined&&'Zırh '+number(armor),
    def.capacity&&def.capacity+' yuva', typeof item!=='string'&&'Dayanıklılık %'+item.durability,
    price!==undefined&&number(price)+' altın/adet',weightDifference!==0&&(weightDifference>0?'+':'')+number(weightDifference)+' kg kuşanılan eşyaya göre',
    ...impact].filter(Boolean)
  for(const value of labels) {
    const row=document.createElement('span')
    row.textContent=String(value)
    facts.append(row)
  }
  if(typeof item!=='string'){
    const meter=document.createElement('meter')
    meter.min=0
    meter.max=100
    meter.value=item.durability
    meter.setAttribute('aria-label','Dayanıklılık')
    facts.append(meter)
  }
  const detail=document.createElement('details')
  detail.append(summary,facts)
  card.append(detail)
  if(actions.length){
    const control=document.createElement('div')
    control.className='rpg-slot item-actions'
    control.append(...actions)
    card.append(control)
  }
  return card
}

/** Alpha.12: selected item vs the equipped one in that slot, real values from the game's own rules. */
export function attachComparison(card: HTMLElement, character: Character, item: Item | ItemKey) {
  const candidate: Item = typeof item === 'string' ? { id: 'preview-' + item, template: item, durability: 100 } : item
  const result = compareItem(character, candidate)
  if (!result || character.gear[result.slot as Slot]?.id === candidate.id) return card
  const box = document.createElement('section')
  box.className = 'item-compare'
  const head = document.createElement('h4')
  head.textContent = result.equipped ? 'Kuşanılanla kıyas · ' + itemName(result.equipped) : 'Kıyas · ' + SLOT_NAMES[result.slot as Slot] + ' boş'
  box.append(head)
  if (!result.rows.length) {
    const same = document.createElement('p')
    same.textContent = 'Ölçülen değerlerde fark yok.'
    box.append(same)
  }
  const fmt = (value: number, unit?: string) => value.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + (unit ? ' ' + unit : '')
  for (const row of result.rows) {
    const line = document.createElement('div')
    line.dataset.compare = row.key
    line.dataset.better = String(row.better)
    const name = document.createElement('span'), value = document.createElement('b')
    name.textContent = row.label + ' · '
    value.textContent = fmt(row.now, row.unit) + ' → ' + fmt(row.next, row.unit) + (row.better ? ' ▲' : ' ▼')
    line.append(name, value)
    box.append(line)
  }
  const note = document.createElement('small')
  note.textContent = 'Ustalık, kombo ve geçici etkiler dahil değil.'
  box.append(note)
  ;(card.querySelector('.item-facts') ?? card).append(box)
  card.dataset.compared = String(result.rows.length)
  return card
}

export function equippedGrid(gear: Gear, actions: (item:Item, slot:Slot)=>HTMLElement[]) {
  const grid=itemGrid('Ekipman')
  for (const slot of GEAR_SLOTS) {
    const item=gear[slot]
    grid.append(item?itemCard(item,actions(item,slot),gear,true):emptySlot(SLOT_NAMES[slot],slotGlyph[slot]))
  }
  return grid
}

/** Arms only the chosen action and clears it when a different value or control is selected. */
export function confirmAction(button: HTMLButtonElement, label: string, value: string) {
  if(button.dataset.confirmValue===value){
    button.textContent=button.dataset.originalLabel??button.textContent
    delete button.dataset.confirmValue
    return true
  }
  const scope=button.closest('dialog')
  for(const pending of scope?.querySelectorAll<HTMLButtonElement>('[data-confirm-value]')??[]){
    pending.textContent=pending.dataset.originalLabel??pending.textContent
    delete pending.dataset.confirmValue
  }
  button.dataset.originalLabel=button.textContent??''
  button.dataset.confirmValue=value
  button.textContent=label
  return false
}

export function gearJournal(equipment:HTMLElement, bag:HTMLElement) {
  const layout=document.createElement('div')
  layout.className='gear-journal'
  for(const [name,grid] of [['Kuşanılanlar',equipment],['Çanta',bag]] as const){
    const column=document.createElement('section')
    const title=document.createElement('h3')
    title.textContent=name
    column.append(title,grid)
    layout.append(column)
  }
  return layout
}

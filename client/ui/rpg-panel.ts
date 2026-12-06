import { chosenQuantity, quantitySelect } from './quantity.js'
import { RESIDENTS, residentNote } from '../assets/camp-npcs.js'
import { buy, buyPrice, sell, salePrice, smith, stock } from '../../shared/rpg/economy.js'
import { activeSlots, canSlot, advanceClass, bindSkill, learnNotice, learnSkill, rankableSkill, rankPrice, skillRank, SKILLS, skillsFor, slotState, upgradeSkill } from '../../shared/rpg/skills.js'
import { BIOME_NAMES, routesFor, type Route } from '../../shared/rpg/routes.js'
import { localId } from '../persistence/local-id.js'
import { ROOTS, classNode } from '../../shared/rpg/classes.js'
import { bagCapacity, equipItem, itemTemplate, quantity, template, unequipItem, ITEMS, type ItemKey, type Slot } from '../../shared/rpg/items.js'
import { DEFAULT_LOOK, RACES, type Appearance, type Race } from '../../shared/rpg/races.js'
import { levelForXp, statsFor, trainable, xpForLevel, STATS, type Stats } from '../../shared/rpg/progression.js'
import { newCharacter, validName, transferStash, MAX_SAVE_BYTES, type Character, type Save, type World } from '../../shared/rpg/save.js'
import type { RootKit } from '../../shared/characters/kit.js'
import { DUNGEON_VERSION } from '../../shared/world/dungeon.js'
import { dungeonOptions } from '../../shared/world/dungeon-options.js'
import type { RpgStore } from '../persistence/rpg-store.js'
import { changeAppearance, creationControls, shiftCreationControl, syncCreationControls, creationNotes, readCreation } from './creation-controls.js'
import { CharacterPreview } from './character-preview.js'
import { glyphSvg, icon } from './icons.js'
import { classTree } from './class-tree.js'
import { localRouteCard } from './route-card.js'
import type { PanelLayout } from './panel-layout.js'
import { attachComparison, confirmAction, equippedGrid, fillEmpty, gearJournal, itemCard, itemGrid, statCard } from './rpg-visuals.js'

const field = (name: string, label: string, options: [string | number, string][]) =>
  '<label>' + label + '<select name="' + name + '">' + options.map(([id, text]) =>
    '<option value="' + id + '">' + text + '</option>').join('') + '</select></label>'

export class RpgPanel {
  /** Opt-in movable layout for the gear view only. */
  layout?: Pick<PanelLayout, 'attach' | 'detach'>
  readonly dialog = document.createElement('dialog')
  private preview?: CharacterPreview
  private previewFrame = 0
  private notice = ''
  private view: 'slots' | 'worlds' | 'create' | 'gear' | 'classes' | 'stash' | 'training' | 'merchant' | 'smith' | 'teacher' = 'slots'
  private slot = 0
  private busy = false
  constructor(root: HTMLElement, private save: Save, private store: RpgStore,
    private update: (save: Save) => void, private explore: (character: Character, world: World, route?: Route) => void, private camp: (character: Character) => void, private inAbyss: () => boolean) {
    this.dialog.className = 'rpg-dialog'
    root.append(this.dialog)
    this.dialog.addEventListener('close', () => { if (!this.dialog.open) this.release() })
    this.dialog.addEventListener('click', e => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button')
      if (b) void this.action(b).catch(error => this.message(error instanceof Error ? error.message : 'İşlem tamamlanamadı.'))
    })
    this.dialog.addEventListener('input', e => {
      const input = e.target as HTMLInputElement
      if (input.name === 'name' && validName(input.value) && this.notice.startsWith('Ad 2–24')) this.message('')
    })
    this.dialog.addEventListener('change', e => {
      const input = e.target as HTMLInputElement
      if (input.type === 'file' && input.files?.[0]) {
        if (input.files[0].size > MAX_SAVE_BYTES) { this.message('Kayıt dosyası çok büyük.'); return }
        const text = input.files[0].text()
        void this.perform(async () => this.store.import(await text), 'Kayıt içe aktarıldı.').catch(e => this.message(e.message))
      } else if (this.view === 'create') this.schedulePreview()
    })
  }

  open(view: 'slots' | 'worlds' | 'gear' | 'stash' | 'training' | 'merchant' | 'smith' | 'teacher' = 'slots') {
    this.notice = ''
    this.view = view
    if (!this.dialog.open) this.dialog.showModal()
    this.render()
  }
  refresh(save: Save) { this.save = save }
  private release() {
    cancelAnimationFrame(this.previewFrame)
    this.preview?.dispose()
    this.preview = undefined
  }
  dispose() { this.release(); this.dialog.remove() }
  private get selected() { return this.save.slots.find(c => c?.id === this.save.active) }
  private message(text: string) {
    this.notice = text
    const output = this.dialog.querySelector('output')
    if (output) output.textContent = text
  }
  private async perform(operation: () => Promise<Save>, notice = '') {
    if (this.busy) return
    this.busy = true
    try {
      this.save = await operation()
      this.update(this.save)
      this.notice = notice
      this.render()
    } finally { this.busy = false }
  }
  private change(update: (save: Save) => void, notice = '', lockCharacter = false) {
    const id = this.selected?.id
    return this.perform(() => this.store.change(save => {
      if (lockCharacter && save.runs.some(run => run.character === id)) throw new Error('Önce bu gezginin seferini tamamla.')
      update(save)
    }), notice)
  }
  private render() {
    this.release()
    const title = { slots: 'Gezginler', worlds: 'Kayıtlı Dünyalar', create: 'Yeni Gezgin', gear: 'Ekipman ve Çanta', classes: 'Sınıf Ağacı', stash: 'Ortak Depo', training: 'Eğitim', teacher:'Büyü Öğretmeni', merchant: 'Tüccar', smith: 'Demirci' }[this.view]
    this.dialog.classList.toggle('creator', this.view === 'create')
    this.dialog.classList.toggle('journal', this.view !== 'create' && this.view !== 'slots')
    this.dialog.innerHTML = '<header class="dialog-head"><h2>' + title + '</h2><button data-rpg="close">Kapat</button></header>' +
      '<output class="rpg-note" aria-live="polite"></output><div class="rpg-layout"><section class="rpg-fields"></section>' +
      '<section class="rpg-preview"><div class="rpg-orbit"><button data-rpg="turn">Döndür</button><button data-rpg="zoom-in" aria-label="Yakınlaştır">+</button>' +
      '<button data-rpg="zoom-out" aria-label="Uzaklaştır">−</button><button data-rpg="angle">Açı</button></div></section></div>'
    this.message(this.notice)
    const fields = this.dialog.querySelector<HTMLElement>('.rpg-fields')!
    const self = this.selected
    if (this.view === 'create') {
      fields.innerHTML = '<form id="creator-form" aria-label="Gezgin görünümü">' + creationControls() + '</form>'
      const form = fields.querySelector('form')!
      const layout = this.dialog.querySelector('.rpg-layout')!
      layout.insertAdjacentHTML('beforeend','<aside class="race-notes" aria-live="polite"></aside>')
      this.dialog.insertAdjacentHTML('beforeend','<footer class="creator-footer"><button data-rpg="slots">Geri</button>' +
        '<label>Karakter adı <input name="name" form="creator-form" maxlength="24" required autocomplete="off"></label>' +
        '<button data-rpg="save">Karakteri kaydet</button></footer>')
      this.dialog.querySelector('.rpg-orbit')!.insertAdjacentHTML('afterbegin',
        '<button data-rpg="portrait">Yüz</button><button data-rpg="bust">Gövde</button><button data-rpg="preview-scale" aria-pressed="false">Eş ölçek</button><button data-rpg="preview-weapon" aria-pressed="false">Silahı gizle</button>')
      for (const [name,value] of Object.entries(DEFAULT_LOOK)) (fields.querySelector('[name="' + name + '"]') as HTMLSelectElement).value = String(value)
      form.addEventListener('submit', e => e.preventDefault())
      this.schedulePreview()
    } else if (this.view === 'slots') {
      this.save.slots.forEach((c, i) => {
        const row = document.createElement('div')
        row.className = 'rpg-slot'
        const text = document.createElement('span')
        text.textContent = c ? c.name + ' · ' + RACES[c.race].name + ' · ' + (classNode(c.classId)?.name ?? ROOTS[c.root]) + ' · Sv. ' +
          levelForXp(c.xp) + ' · ' + Math.floor(c.playSeconds / 60) + ' dk' : 'Boş yuva ' + (i + 1)
        const button = document.createElement('button')
        button.dataset.rpg = c ? 'select' : 'new'
        button.dataset.index = String(i)
        button.textContent = c?.id === self?.id && c ? 'Seçili' : c ? 'Seç' : 'Oluştur'
        row.append(text, button)
        fields.append(row)
      })
      if (self) {
        const details = document.createElement('p')
        const level = levelForXp(self.xp)
        details.textContent = self.xp + ' XP / ' + xpForLevel(level + 1) + ' XP · ' + self.sp + ' SP · ' + self.gold + ' altın · ' + (self.updated ? new Date(self.updated).toLocaleDateString('tr-TR') : '')
        fields.append(details)
        fields.insertAdjacentHTML('beforeend','<div class="rpg-actions"><button data-rpg="camp">Abyss’e gir</button><button data-rpg="worlds">Dünyalar ve devam</button><button data-rpg="gear">Ekipman</button><button data-rpg="classes">Sınıf ağacı</button></div>' +
          '<details><summary>Karakteri sil</summary><label>Adı tekrar yaz <input name="confirm" maxlength="24" autocomplete="off"></label><button data-rpg="delete">Seçili karakteri sil</button></details>')
      }
      fields.insertAdjacentHTML('beforeend','<div class="rpg-actions"><button data-rpg="export">Kayıt dışa aktar</button></div>' +
        '<details><summary>Kayıt içe aktar</summary><label>Mevcut yerel kayıtların yerine yedek yükle <input type="file" accept=".json,application/json"></label></details>')
    } else if (this.view === 'worlds') {
      if (!self) fields.innerHTML = '<p>Önce bir gezgin oluştur ve seç.</p>'
      else {
        for (const world of this.save.worlds) {
          const row = document.createElement('div'), text = document.createElement('span'), button = document.createElement('button')
          row.className = 'rpg-slot'
          text.textContent = world.name + ' · Seed ' + world.seed + ' · Derinlik ' + world.depth
          button.textContent = this.save.runs.some(run => run.character === self.id && run.world === world.id) ? 'Sefere devam et' : 'Yükle'; button.dataset.rpg = 'load'; button.dataset.id = world.id
          row.append(text)
          const active = this.save.runs.find(run => run.character === self.id)
          if (active?.world === world.id || world.depth === 0) row.append(button)
          fields.append(row)
          if(active?.world===world.id)row.classList.add('world-active')
          if (!active) {
            const routes=document.createElement('div')
            routes.className='route-grid'
            for (const route of routesFor(world))
              routes.append(localRouteCard(route,this.actionButton('route','Rotaya gir',world.id + '/' + route.id)))
            fields.append(routes)
          }
        }
        fields.insertAdjacentHTML('beforeend','<form><label>Dünya adı <input name="world-name" maxlength="24" required></label>' +
          '<label>Seed <input name="seed" type="number" min="0" max="4294967295" step="1"></label>' +
          field('length','Uzunluk',[['short','Kısa'],['normal','Normal'],['long','Uzun']]) +
          field('biome','Biyom',Object.entries(BIOME_NAMES)) +
          field('floors','Kat',[[1,'Tek'],[2,'İki seviye']]) +
          field('difficulty','Zorluk',[[1,'I'],[2,'II'],[3,'III']]) +
          '<button type="button" data-rpg="world-save">Dünyayı kaydet</button></form>')
        fields.querySelector('form')!.addEventListener('submit', e => e.preventDefault())
      }
      fields.insertAdjacentHTML('beforeend','<button data-rpg="slots">Gezginlere dön</button>')
    } else if (self && this.view === 'stash') {
      fields.innerHTML = '<p>Depo ' + this.save.stash.length + '/100 · Çanta ' + self.bag.length + '/' + bagCapacity(self.gear) + '</p>'
      fields.append(residentNote(RESIDENTS.find(npc=>npc.station==='stash')!))
      for (const [label, items, capacity, action, title] of [['Çanta',self.bag,bagCapacity(self.gear),'deposit','Depola'],['Ortak depo',this.save.stash,100,'withdraw','Çantaya al']] as const) {
        const heading=document.createElement('h3')
        heading.textContent=label
        const grid=itemGrid(label)
        for (const item of items) grid.append(itemCard(item,this.itemControls(action,title,item.id,quantity(item),quantity(item)),self.gear))
        fillEmpty(grid,capacity-items.length)
        fields.append(heading,grid)
      }
    } else if (self && (this.view === 'training'||this.view==='teacher')) {
      fields.innerHTML = '<p>' + self.sp + ' SP · Artış başına 1 SP</p>'
      if(this.view==='teacher') {
        fields.append(residentNote(RESIDENTS.find(npc=>npc.station==='teacher')!))
      }
      if(this.view==='training'){
        fields.append(residentNote(RESIDENTS.find(npc=>npc.station==='training')!))
        const stats=document.createElement('section')
        stats.className='stat-grid'
        for (const stat of STATS) stats.append(statCard(self,stat,this.actionButton('train','Geliştir · 1 SP',stat)))
        fields.append(stats)
      }
      for (const skill of skillsFor(self)) {
        const state=slotState(self,skill.id)
        const kindLabel=state.kind==='passive'?'Pasif · otomatik çalışır, buton gerekmez':'Aktif · savaşta buton'
        const note = skill.name + ' · ' + kindLabel + ' · ' + skill.text + ' · Sv. ' + skill.level + ' · ' + skill.sp + ' SP' +
          (skill.prerequisite ? ' · Ön koşul: ' + SKILLS.find(entry => entry.id === skill.prerequisite)?.name : '')
        if (!self.skills.includes(skill.id)) this.appendAction(fields, note, 'learn', 'Öğren', skill.id)
        else {
          const line = document.createElement('p')
          const ability=rankableSkill(skill.id), rank=skillRank(self,skill.id)
          line.className='skill-note'
          line.dataset.skill=skill.id
          line.dataset.kind=state.kind
          line.dataset.slot=state.key??''
          line.innerHTML=glyphSvg(skill.id)
          const where=state.kind==='passive'?'Pasif · otomatik çalışır, buton gerekmez':
            state.key==='G'?'Aktif · G / Teknik düğmesi':state.key?'Aktif · '+state.key+' yuvasında':'Aktif · atanmadı, aşağıdan yuvaya ata'
          line.append(skill.name + ' · Öğrenildi · ' + where + (ability?' · Rütbe '+rank+'/3':''))
          fields.append(line)
          if(canSlot(self,skill.id)){
            if(ability&&rank<3)this.appendAction(fields,'Rütbe '+(rank+1)+' · '+rankPrice(rank)+' SP · Sv. '+(skill.level+rank*2),'rank','Yükselt',skill.id)
            const slots=activeSlots(self)
            for(const slot of [1,2]){
              const key=slot===1?'Z':'X', current=slots[slot-1]
              const replaces=current&&current!==skill.id?SKILLS.find(entry=>entry.id===current)?.name??current:undefined
              this.appendAction(fields,key+(replaces?' · şu an '+replaces:current===skill.id?' · bu yetenek':' · boş'),'bind',
                current===skill.id?'Yuvayı boşalt':replaces?'Değiştir':'Yuvaya ata',slot+':'+(current===skill.id?'none':skill.id))
            }
          }
        }
      }
      fields.insertAdjacentHTML('beforeend','<button data-rpg="classes">Sınıf ağacı</button>')
    } else if (self && this.view === 'merchant') {
      const resident=RESIDENTS.find(npc=>npc.station==='merchant')!
      fields.innerHTML = '<p>' + self.gold + ' altın · Çanta ' + self.bag.length + '/' + bagCapacity(self.gear) + '</p>'
      fields.append(residentNote(resident))
      const depth = Math.max(0,...this.save.worlds.map(world => world.depth))
      const store=itemGrid('Satın al')
      for (const id of stock(depth)) {
        const item = itemTemplate(id), price = buyPrice(id)
        store.append(attachComparison(itemCard(id,price?this.itemControls('buy','Satın al',id,item.stack,1,price):[],self.gear, false, price),self,id))
      }
      const sales=itemGrid('Sat')
      for (const item of self.bag) if (salePrice(item.template)) sales.append(itemCard(item,
        this.itemControls('sell','Sat',item.id,quantity(item),quantity(item),salePrice(item.template)),self.gear,false,salePrice(item.template)))
      fields.append(store,sales)
    } else if (self && this.view === 'smith') {
      const resident=RESIDENTS.find(npc=>npc.station==='smith')!
      fields.innerHTML = '<p>' + self.gold + ' altın · Ekipman tamiri ve geliştirme</p>'
      fields.append(residentNote(resident))
      const grid=itemGrid('Tamir ve geliştirme')
      for (const item of [...Object.values(self.gear),...self.bag]) {
        if (!['right','left','torso'].includes(template(item).slot ?? '')) continue
        const repair=item.durability<100
        const cost=repair?Math.ceil((100-item.durability)/6):60*((item.rank??0)+1)
        grid.append(itemCard(item,repair||(item.rank??0)<3?[this.actionButton(repair?'repair':'upgrade',(repair?'Tamir':'Geliştir')+' · '+cost+' altın',item.id)]:[],self.gear))
      }
      fields.append(grid)
    } else if (self && this.view === 'gear') {
      const stats = statsFor(self.stats, self.race, self.gear,self.skills)
      fields.innerHTML = '<p>Çanta ' + self.bag.length + '/' + bagCapacity(self.gear) + ' · Can ' + stats.hp + ' · Ekipman ' + stats.equipmentWeight.toFixed(1) + ' kg</p>'
      const equipped=equippedGrid(self.gear,(_,slot)=>slot==='right'?[]:[this.actionButton('unequip','Çıkar',slot)])
      const bag=itemGrid('Çanta')
      for (const item of self.bag)
        bag.append(attachComparison(itemCard(item,template(item).slot?[this.actionButton('equip','Kuşan',item.id)]:[],self.gear),self,item))
      fillEmpty(bag,bagCapacity(self.gear)-self.bag.length)
      fields.append(gearJournal(equipped,bag),this.actionButton('slots','Geri',''))
    } else if(this.view==='classes'){
      fields.append(classTree(self??undefined,this.inAbyss(),id=>{
        fields.querySelector('.class-confirmation')?.remove()
        const box=document.createElement('section')
        box.className='class-confirmation'
        this.appendAction(box,classNode(id)!.name+' · Önceki yetenekler korunur.','advance','Sınıf geçişini onayla',id)
        fields.append(box)
        box.scrollIntoView({block:'nearest'})
      }),this.actionButton('slots','Geri',''))
    }
    if(this.view==='slots'&&self)this.showPreview(self)
    else if(this.view!=='create')this.dialog.querySelector('.rpg-preview')?.remove()

    if (this.view === 'gear') this.layout?.attach(this.dialog)
    else this.layout?.detach(this.dialog)
  }

  private actionButton(action:string,label:string,id:string){
    const button=document.createElement('button')
    button.type='button'
    button.dataset.rpg=action
    button.dataset.id=id
    button.textContent=label
    return button
  }
  private itemControls(action:string,title:string,id:string,stack=1,initial=1,price?:number){
    return [...(stack>1?[quantitySelect(stack,initial,price)]:[]),this.actionButton(action,title,id)]
  }
  private appendAction(container: HTMLElement, label: string, action: string, title: string, id: string, stack=1, initial=1, price?:number) {
    const row = document.createElement('div')
    row.className = 'rpg-slot'
    if(action==='learn'||action==='rank')row.append(icon(id))
    const copy=document.createElement('span')
    copy.textContent=label
    row.append(copy,...this.itemControls(action,title,id,stack,initial,price))
    container.append(row)
  }
  private draft(): Character {
    return readCreation(this.dialog.querySelector('form')!,this.save.profileId)!
  }
  private schedulePreview() {
    cancelAnimationFrame(this.previewFrame)
    this.previewFrame = requestAnimationFrame(() => {
      syncCreationControls(this.dialog)
      const c=this.draft()
      creationNotes(this.dialog.querySelector('.race-notes')!,c)
      this.showPreview(c)
    })
  }
  private showPreview(character: Character) {
    try {
      this.preview ??= new CharacterPreview(this.dialog.querySelector('.rpg-preview')!)
      this.preview.show(character)
    } catch { this.message('3D önizleme bu cihazda açılamadı.') }
  }

  private async action(button: HTMLButtonElement) {
    const action = button.dataset.rpg
    if (!action) return
    const self = this.selected
    const amount=chosenQuantity(button)
    const index = Number(button.dataset.index), id = button.dataset.id
    if (action==='sell'&&!confirmAction(button,'Satışı onayla',String(amount??1)))return
    if (self && this.save.runs.some(run => run.character === self.id) &&
        ['deposit','withdraw','train','learn','advance','rank','bind','buy','sell','repair','upgrade','equip','unequip'].includes(action)) {
      this.message('Bu gezginin seferi açık. Ekipmanı ve gelişimi Abyss’e dönüşte değiştir.')
      return
    }
    if (action === 'camp' && self) { this.dialog.close(); this.camp(self) }
    if (action === 'deposit' || action === 'withdraw') await this.change(save => {
      if (!self || !id || !transferStash(save,self.id,id,action==='deposit',amount,localId())) throw new Error('Aktarım tamamlanamadı. Kapasiteyi kontrol et.')
    }, '', true)
    // A bind that would replace another skill needs a second tap: no silent overwrite.
    if (action === 'bind' && id && self && !id.endsWith(':none')) {
      const current = activeSlots(self)[Number(id[0])-1]
      if (current && current !== id.slice(2) && !confirmAction(button, 'Değiştirmeyi onayla', id)) return
    }
    if (['learn','advance','rank','bind'].includes(action) && id) await this.change(save => {
      const c = save.slots.find(c => c?.id === self?.id)
      const applied = c && (action === 'advance' ? advanceClass(c,id,this.inAbyss()) :
        action==='rank'?upgradeSkill(c,id,this.inAbyss()):action==='bind'?bindSkill(c,id,this.inAbyss()):learnSkill(c,id,this.inAbyss()))
      if (!applied) throw new Error('Abyss, sınıf, seviye veya SP koşulu karşılanmadı.')
    }, action === 'advance' ? 'Sınıf geçişi tamamlandı.' : 'Yetenek düzeni güncellendi.', true)
    if (action === 'learn' && id) {
      const learned = this.selected
      if (learned?.skills.includes(id)) this.message(learnNotice(learned, id))
    }
    if (action === 'train' && id && STATS.includes(id as keyof Stats)) await this.change(save => {
      const c = save.slots.find(c => c?.id === self?.id)
      const stat = id as keyof Stats
      if (!this.inAbyss() || !c || c.sp < 1 || !trainable(c.stats, stat)) throw new Error('Yeterli SP yok veya bu stat etkili tavanında.')
      c.stats[stat]++; c.sp--
    }, '', true)
    if (id && ['buy','sell','repair','upgrade'].includes(action)) await this.change(save => {
      const c = save.slots.find(c => c?.id === self?.id)
      if (!c || !this.inAbyss()) throw new Error('Bu işlem Abyss’te yapılır.')
      const depth = Math.max(0,...save.worlds.map(world => world.depth))
      const applied = action === 'buy' ? Object.hasOwn(ITEMS,id) && buy(c,id as ItemKey,localId(),depth,amount??1) :
        action === 'sell' ? sell(c,id,amount) : smith(c,id,action === 'repair' ? 'repair' : 'upgrade')
      if (!applied) throw new Error('Altın, stok, dayanıklılık veya çanta alanı yetersiz.')
    }, 'İşlem kaydedildi.', true)
    if (action === 'close') this.dialog.close()
    if (action === 'choice') shiftCreationControl(button)
    if(this.view==='create'&&(action==='random-look'||action==='undo-look'))changeAppearance(this.dialog.querySelector('form')!,action==='undo-look')
    if (action === 'portrait' || action === 'bust') this.preview?.frameOn(action === 'portrait' ? 'face' : 'torso')
    if(action==='preview-scale')button.setAttribute('aria-pressed',String(this.preview?.toggleScale()??false))
    if(action==='preview-weapon')button.setAttribute('aria-pressed',String(this.preview?.toggleWeapon()??false))
    if (action === 'turn') this.preview?.rotate(Math.PI / 2)
    if (action === 'angle') this.preview?.reset()
    if (action === 'zoom-in' || action === 'zoom-out') this.preview?.zoom(action === 'zoom-in' ? -.35 : .35)
    if (action === 'slots' || action === 'worlds' || action === 'gear' || action === 'classes') { this.view = action; this.render() }
    if (action === 'new') { this.slot = index; this.view = 'create'; this.render() }
    if (action === 'select') await this.change(save => { save.active = save.slots[index]?.id })
    if (action === 'save') {
      const name = this.dialog.querySelector<HTMLInputElement>('[name=name]')!.value
      if (!validName(name)) { this.message('Ad 2–24 karakter olmalı ve harfle başlamalı.'); return }
      const draft = this.draft()
      await this.change(save => {
        if (save.slots[this.slot]) throw new Error('Bu yuva dolu.')
        const character = newCharacter(localId(), save.profileId, name, draft.race, draft.root,draft.look)
        save.slots[this.slot] = character; save.active = character.id
        this.view = 'slots'
      }, 'Karakter kaydedildi.')
    }
    if (action === 'delete' && self) {
      if (this.dialog.querySelector<HTMLInputElement>('[name=confirm]')?.value.trim() !== self.name) {
        this.message('Silmek için seçili karakterin adını yaz.')
        return
      }
      await this.change(save => {
        save.runs = save.runs.filter(run => run.character !== self.id)
        save.slots = save.slots.map(c => c?.id === self.id ? null : c)
        if (save.active === self.id) save.active = undefined
      }, 'Karakter silindi. Dünya kayıtları kullanılabilir.')
    }
    if (action === 'equip' || action === 'unequip') await this.change(save => {
      const c = save.slots.find(c => c?.id === self?.id)
      if (!c || !id) return
      const changed = action === 'equip' ? equipItem(c.gear,c.bag,id) : unequipItem(c.gear,c.bag,id as Slot)
      if (!changed) throw new Error('Ekipman değiştirilemedi. Çanta kapasitesini kontrol et.')
    }, '', true)
    if (action === 'world-save') {
      const data = new FormData(this.dialog.querySelector('form')!)
      const name = data.get('world-name'), raw = data.get('seed'), seed = raw ? Number(raw) : crypto.getRandomValues(new Uint32Array(1))[0]
      if (!validName(name) || !Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) { this.message('Geçerli bir dünya adı ve seed gir.'); return }
      await this.change(save => {
        if (save.worlds.length >= 80) throw new Error('Dünya kayıt sınırı dolu.')
        save.worlds.push({ v: 1, id: localId(), name: name.trim(), seed, generator: DUNGEON_VERSION, depth: 0, wins: 0,
          options: dungeonOptions({ length: data.get('length'), biome: data.get('biome'), difficulty: Number(data.get('difficulty')), floors: Number(data.get('floors')) }) })
      }, 'Dünya bağımsız kayıt olarak oluşturuldu.')
    }
    if (action === 'route' && self && id) {
      const [worldId, routeId] = id.split('/')
      const world = this.save.worlds.find(entry => entry.id === worldId)
      const route = world && routesFor(world).find(entry => entry.id === routeId)
      if (world && route) { this.dialog.close(); this.explore(self, world, route) }
    }
    if (action === 'load' && self) {
      const world = this.save.worlds.find(world => world.id === id)
      if (world) { this.dialog.close(); this.explore(self, world) }
    }
    if (action === 'export') {
      const url = URL.createObjectURL(new Blob([JSON.stringify(this.save)], { type: 'application/json' }))
      const link = document.createElement('a')
      link.href = url; link.download = 'abyss-kayit.json'; link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    }
  }
}

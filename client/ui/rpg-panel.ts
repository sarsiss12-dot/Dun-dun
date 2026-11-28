import { localId } from '../persistence/local-id.js'
import { CLASSES, ROOTS, classNode } from '../../shared/rpg/classes.js'
import { equipItem, template, unequipItem, type Slot } from '../../shared/rpg/items.js'
import { DEFAULT_LOOK, RACES, RACE_IDS, type Appearance, type Race } from '../../shared/rpg/races.js'
import { levelForXp, statsFor, xpForLevel, STATS, type Stats } from '../../shared/rpg/progression.js'
import { newCharacter, validName, transferStash, type Character, type Save, type World } from '../../shared/rpg/save.js'
import type { RootKit } from '../../shared/characters/kit.js'
import { DUNGEON_VERSION } from '../../shared/world/dungeon.js'
import { dungeonOptions } from '../../shared/world/dungeon-options.js'
import type { RpgStore } from '../persistence/rpg-store.js'
import { CharacterPreview } from './character-preview.js'

const field = (name: string, label: string, options: [string | number, string][]) =>
  '<label>' + label + '<select name="' + name + '">' + options.map(([id, text]) =>
    '<option value="' + id + '">' + text + '</option>').join('') + '</select></label>'
const numbered = (labels: string[]): [number, string][] => labels.map((label, i) => [i, label])

export class RpgPanel {
  readonly dialog = document.createElement('dialog')
  private preview?: CharacterPreview
  private previewFrame = 0
  private notice = ''
  private view: 'slots' | 'worlds' | 'create' | 'gear' | 'classes' | 'stash' | 'training' | 'merchant' = 'slots'
  private slot = 0
  private busy = false
  constructor(root: HTMLElement, private save: Save, private store: RpgStore,
    private update: (save: Save) => void, private explore: (character: Character, world: World) => void, private camp: (character: Character) => void) {
    this.dialog.className = 'rpg-dialog'
    root.append(this.dialog)
    this.dialog.addEventListener('close', () => this.release())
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
        if (input.files[0].size > 192_000) { this.message('Kayıt dosyası çok büyük.'); return }
        const text = input.files[0].text()
        void this.perform(async () => this.store.import(await text), 'Kayıt içe aktarıldı.').catch(e => this.message(e.message))
      } else if (this.view === 'create') this.schedulePreview()
    })
  }

  open(view: 'slots' | 'worlds' | 'gear' | 'stash' | 'training' | 'merchant' = 'slots') {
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
  private change(update: (save: Save) => void, notice = '') { return this.perform(() => this.store.change(update), notice) }
  private render() {
    this.release()
    const title = { slots: 'Gezginler', worlds: 'Kayıtlı Dünyalar', create: 'Yeni Gezgin', gear: 'Ekipman ve Çanta', classes: 'Sınıf Ağacı', stash: 'Ortak Depo', training: 'Eğitim', merchant: 'Tüccar' }[this.view]
    this.dialog.innerHTML = '<header class="dialog-head"><h2>' + title + '</h2><button data-rpg="close">Kapat</button></header>' +
      '<output class="rpg-note" aria-live="polite"></output><div class="rpg-layout"><section class="rpg-fields"></section>' +
      '<section class="rpg-preview"><div class="rpg-orbit"><button data-rpg="turn">Döndür</button><button data-rpg="zoom-in" aria-label="Yakınlaştır">+</button>' +
      '<button data-rpg="zoom-out" aria-label="Uzaklaştır">−</button><button data-rpg="angle">Açı</button></div></section></div>'
    this.message(this.notice)
    const fields = this.dialog.querySelector<HTMLElement>('.rpg-fields')!
    const self = this.selected
    if (this.view === 'create') {
      fields.innerHTML = '<form><label>Karakter adı <input name="name" maxlength="24" required></label>' +
        field('race','Irk',RACE_IDS.map(id => [id, RACES[id].name])) +
        field('root','Kök meslek',Object.entries(ROOTS)) +
        field('build','Vücut',numbered(['Dengeli','Geniş','İri'])) + field('skin','Ten veya pul',numbered(['I','II','III','IV'])) +
        field('face','Yüz',numbered(['Dengeli','Belirgin çene','Geniş çene'])) +
        field('hair','Saç',numbered(['Tıraşlı','Kısa','Uzun'])) + field('hairColor','Saç rengi',numbered(['Koyu','Kestane','Kır','Siyah'])) +
        field('beard','Sakal',numbered(['Yok','Kısa','Uzun'])) + field('eyes','Göz',numbered(['Yeşil','Mavi','Kahve','Kehribar'])) +
        '</form><p class="race-notes"></p><div class="rpg-actions"><button data-rpg="save">Karakteri kaydet</button><button data-rpg="slots">Geri</button></div>'
      for (const [name,value] of Object.entries(DEFAULT_LOOK)) (fields.querySelector('[name="' + name + '"]') as HTMLSelectElement).value = String(value)
      fields.querySelector('form')!.addEventListener('submit', e => e.preventDefault())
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
          button.textContent = 'Yükle'; button.dataset.rpg = 'load'; button.dataset.id = world.id
          row.append(text, button); fields.append(row)
        }
        fields.insertAdjacentHTML('beforeend','<form><label>Dünya adı <input name="world-name" maxlength="24" required></label>' +
          '<label>Seed <input name="seed" type="number" min="0" max="4294967295" step="1"></label>' +
          field('length','Uzunluk',[['short','Kısa'],['normal','Normal'],['long','Uzun']]) +
          field('biome','Biyom',[['ash','Kül Mahzeni'],['rot','Çürümüş Yeraltı Mezarlığı'],['ritual','Lanetli Ritüel Tapınağı']]) +
          field('floors','Kat',[[1,'Tek'],[2,'İki seviye']]) +
          field('difficulty','Zorluk',[[1,'I'],[2,'II'],[3,'III']]) +
          '<button type="button" data-rpg="world-save">Dünyayı kaydet</button></form>')
        fields.querySelector('form')!.addEventListener('submit', e => e.preventDefault())
      }
      fields.insertAdjacentHTML('beforeend','<button data-rpg="slots">Gezginlere dön</button>')
    } else if (self && this.view === 'stash') {
      fields.innerHTML = '<p>Depo ' + this.save.stash.length + '/100 · Çanta ' + self.bag.length + '/6</p>'
      for (const [items, action, title] of [[self.bag, 'deposit', 'Depola'], [this.save.stash, 'withdraw', 'Çantaya al']] as const) {
        for (const item of items) this.appendAction(fields,template(item).name,action,title,item.id)
      }
    } else if (self && this.view === 'training') {
      const names = {strength:'Güç',dexterity:'Çeviklik',endurance:'Dayanıklılık',intelligence:'Zekâ',willpower:'İrade',perception:'Algı'}
      fields.innerHTML = '<p>' + self.sp + ' SP · Artış başına 1 SP</p>'
      for (const stat of STATS) this.appendAction(fields,names[stat] + ' · ' + self.stats[stat],'train','Geliştir',stat)
    } else if (self && this.view === 'merchant') {
      fields.innerHTML = '<p>' + self.gold + ' altın · Çanta ' + self.bag.length + '/6</p>'
      this.appendAction(fields,'Soluk keten sargı · 12 altın','buy','Satın al','bandage')
    } else if (self && this.view === 'gear') {
      const stats = statsFor(self.stats, self.race, self.gear)
      fields.innerHTML = '<p>Çanta ' + self.bag.length + '/6 · Can ' + stats.hp + ' · Ekipman ' + stats.equipmentWeight.toFixed(1) + ' kg</p>'
      for (const [slot,item] of Object.entries(self.gear)) {
        const row = document.createElement('div')
        row.className = 'rpg-slot'
        row.textContent = template(item).name
        if (slot !== 'right') {
          const button = document.createElement('button')
          button.textContent = 'Çıkar'; button.dataset.rpg = 'unequip'; button.dataset.id = slot
          row.append(button)
        }
        fields.append(row)
      }
      for (const item of self.bag) {
        const row = document.createElement('div')
        row.className = 'rpg-slot'
        row.textContent = template(item).name
        if (template(item).slot) {
          const button = document.createElement('button')
          button.textContent = 'Kuşan'; button.dataset.rpg = 'equip'; button.dataset.id = item.id; row.append(button)
        }
        fields.append(row)
      }
      fields.insertAdjacentHTML('beforeend','<button data-rpg="slots">Geri</button>')
    } else {
      fields.innerHTML = '<p>Seviye eşikleri 1, 5, 15 ve 30. Sınıf geçişi Abyss eğitimine bağlanacak.</p>'
      for (const root of Object.keys(ROOTS)) {
        const list = document.createElement('details'), label = document.createElement('summary')
        label.textContent = ROOTS[root as RootKit]; list.append(label)
        if (self?.root === root) list.open = true
        for (const node of CLASSES.filter(c => c.root === root && c.parent)) {
          const line = document.createElement('p')
          line.textContent = node.name + ' · Sv. ' + node.level
          line.style.marginInlineStart = (node.level === 5 ? 0 : node.level === 15 ? 12 : 25) + 'px'
          list.append(line)
        }
        fields.append(list)
      }
      fields.insertAdjacentHTML('beforeend','<button data-rpg="slots">Geri</button>')
    }
    if (this.view !== 'create' && self) this.showPreview(self)
    else if (this.view !== 'create') this.dialog.querySelector('.rpg-preview')?.setAttribute('hidden','')
  }

  private appendAction(container: HTMLElement, label: string, action: string, title: string, id: string) {
    const row = document.createElement('div'), button = document.createElement('button')
    row.className = 'rpg-slot'; row.textContent = label
    button.dataset.rpg = action; button.dataset.id = id; button.textContent = title
    row.append(button); container.append(row)
  }
  private draft(): Character {
    const data = new FormData(this.dialog.querySelector('form')!)
    const name = data.get('name')
    const look = Object.fromEntries(Object.keys(DEFAULT_LOOK).map(key => [key, Number(data.get(key))])) as unknown as Appearance
    return newCharacter('preview', this.save.profileId, validName(name) ? name : 'Gezgin', data.get('race') as Race, data.get('root') as RootKit, look)
  }
  private schedulePreview() {
    cancelAnimationFrame(this.previewFrame)
    this.previewFrame = requestAnimationFrame(() => {
      const c = this.draft(), race = RACES[c.race]
      this.dialog.querySelector('.race-notes')!.textContent = race.passives.map(([,name]) => name).join(' · ') + ' · ' + race.active[1] + ' · ' + race.weakness +
        ' | ' + template(c.gear.right!).name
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
    const index = Number(button.dataset.index), id = button.dataset.id
    if (action === 'camp' && self) { this.dialog.close(); this.camp(self) }
    if (action === 'deposit' || action === 'withdraw') await this.change(save => {
      if (!self || !id || !transferStash(save,self.id,id,action === 'deposit')) throw new Error('Aktarım tamamlanamadı. Kapasiteyi kontrol et.')
    })
    if (action === 'train' && id && STATS.includes(id as keyof Stats)) await this.change(save => {
      const c = save.slots.find(c => c?.id === self?.id)
      const stat = id as keyof Stats
      if (!c || c.sp < 1 || c.stats[stat] >= 99) throw new Error('Yeterli SP veya istatistik alanı yok.')
      c.stats[stat]++; c.sp--
    })
    if (action === 'buy' && id === 'bandage') await this.change(save => {
      const c = save.slots.find(c => c?.id === self?.id)
      if (!c || c.gold < 12 || c.bag.length >= 6) throw new Error('Altın veya çanta alanı yetersiz.')
      c.gold -= 12; c.bag.push({id:localId(),template:'bandage',durability:100})
    })
    if (action === 'close') this.dialog.close()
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
        save.slots = save.slots.map(c => c?.id === self.id ? null : c)
        if (save.active === self.id) save.active = undefined
      }, 'Karakter silindi. Dünya kayıtları kullanılabilir.')
    }
    if (action === 'equip' || action === 'unequip') await this.change(save => {
      const c = save.slots.find(c => c?.id === self?.id)
      if (!c || !id) return
      const changed = action === 'equip' ? equipItem(c.gear,c.bag,id) : unequipItem(c.gear,c.bag,id as Slot)
      if (!changed) throw new Error('Ekipman değiştirilemedi. Çanta kapasitesini kontrol et.')
    })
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

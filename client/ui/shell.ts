import { levelForXp, xpForLevel } from '../../shared/rpg/progression.js'
import { BIOME_NAMES } from '../../shared/rpg/routes.js'
import { glyphSvg } from './icons.js'
import { routeCard } from './route-card.js'
import { ROOT_TECHNIQUE, SKILLS } from '../../shared/rpg/skills.js'
import { abilityAt } from '../../shared/rpg/class-abilities.js'
import type { Technique } from '../../shared/combat/simulation.js'
import { CAMP_POINTS } from '../../shared/rpg/camp.js'
import { loadOnlineProfile } from './online-profile.js'
import { dungeonOptions, type DungeonOptions } from '../../shared/world/dungeon-options.js'
import { DungeonMap } from './dungeon-map.js'
import type { Dungeon } from '../../shared/world/dungeon.js'
import type { Join, Snapshot } from '../../shared/protocol/messages.js'
import { ROOT_KITS, isRootKit } from '../../shared/characters/kit.js'
import { CAMERA_KEYS, type CameraMode } from '../camera/settings.js'
import { applyHudLayout, combatButtons, HudEditor } from './hud-editor.js'
import type { Outfit } from '../assets/starting-kit.js'
import type { Actor } from '../../shared/combat/simulation.js'
import { LAB_SEED } from '../../shared/world/lab.js'
import type { Style } from '../assets/materials.js'
import type { Preferences } from '../persistence/preferences.js'
import { QUALITY, type Profile, type Quality } from '../rendering/quality.js'
import { tr } from './tr.js'

const settingOptions: { key: keyof Quality; label: string; values: [number | boolean, string][] }[] = [
  { key: 'resolution', label: tr.options.resolution, values: [[.64, '%64'], [.86, '%86'], [1, '%100'], [1.25, '%125']] },
  { key: 'fps', label: tr.options.fps, values: [[30, '30 FPS'], [60, '60 FPS'], [120, '120 FPS']] },
  { key: 'shadow', label: tr.options.shadow, values: [[0, tr.values.off], [512, '512 px'], [1024, '1024 px'], [2048, '2048 px']] },
  { key: 'lights', label: tr.options.lights, values: [[0, '0'], [2, '2'], [4, '4'], [6, '6'], [9, '9']] },
  { key: 'detail', label: tr.options.detail, values: [[0, tr.values.base], [1, tr.values.detailed]] },
  { key: 'decor', label: tr.options.decor, values: [[false, tr.values.little], [true, tr.values.dense]] },
  { key: 'particles', label: tr.options.particles, values: [[28, '28'], [56, '56'], [88, '88'], [128, '128']] },
  { key: 'blood', label: tr.options.blood, values: [[0, tr.values.off], [.3, tr.values.little], [.7, tr.values.moderate], [1, tr.values.full]] },
  { key: 'decals', label: tr.options.decals, values: [[0, '0'], [8, '8'], [16, '16'], [24, '24'], [36, '36']] },
  { key: 'bloom', label: tr.options.bloom, values: [[false, tr.values.off], [true, tr.values.on]] },
  { key: 'fog', label: tr.options.fog, values: [[false, tr.values.off], [true, tr.values.on]] },
  { key: 'shake', label: tr.options.shake, values: [[false, tr.values.off], [true, tr.values.on]] }
]
const select = (key: string, label: string, values: [unknown, string][]) => `<label>${label}<select data-setting="${key}" aria-label="${label}">${values.map(([v, name]) => `<option value="${v}">${name}</option>`).join('')}</select></label>`

export interface ShellActions {
  presentation: (kind: 'camera' | 'fullscreen' | 'install') => void; clearInput: () => void;
  enter: (lab: boolean) => void; explore: (seed: number, options?: DungeonOptions) => void; menu: () => void; restart: () => void
  settings: (preferences: Preferences) => void; outfit: (outfit: Outfit) => void; inspect: (active: boolean) => void; connect: (request: Omit<Join, 'type' | 'v' | 'token'>) => void
  trade:()=>void; inventory: () => void; technique: (kind: Technique) => void; spectate: () => void; rpg: (mode: 'slots' | 'worlds') => void; roomAction: (action: 'ready' | 'start' | 'reset' | 'camp-return' | 'route', index?: number) => void
}
export class Shell {
  readonly host: HTMLElement
  readonly joystick: HTMLElement
  readonly touch: HTMLElement
  readonly settings: HTMLDialogElement
  readonly map: DungeonMap
  private readonly editor: HudEditor
  private readonly menu: HTMLElement
  private readonly hud: HTMLElement
  private readonly perf: HTMLElement
  private readonly dead: HTMLElement
  private readonly status: HTMLElement
  private noticeTimer = 0
  private lastNotice = ''
  private noticeQueue: string[] = []
  private victoryShown = false
  private readonly dialog: HTMLDialogElement
  private readonly barHp: HTMLElement
  private readonly barSp: HTMLElement
  private readonly gold: HTMLElement
  private readonly prompt: HTMLElement
  private inspecting = false
  private skillsOpen=true
  private cameraMode: CameraMode = 'tps'
  private currentHp = -1
  private currentStamina = -1
  private prevGold = -1
  private priorMana = -1
  constructor(private root: HTMLElement, private value: Preferences, private actions: ShellActions) {
    root.innerHTML = `
      <div class="viewport"></div>
      <section class="menu">
        <div class="menu-content">
          <div class="eyebrow"><i class="diamond"></i>${tr.realm}</div>
          <h1><small>${tr.title}</small>${tr.subtitle}</h1>
          <div class="engraving" aria-hidden="true"><i></i></div>
          <p>${tr.menuDesc}</p>
          <nav aria-label="${tr.back}">
            <button class="primary" data-enter="game"><i class="diamond"></i>${tr.play}</button>
            <button class="labor" data-enter="lab"><i class="diamond"></i>${tr.labor}</button>
            <div class="menu-grid">
              <button data-page="characters">${tr.characters}</button>
              <button data-page="worlds">Prosedürel keşif</button>
              <button data-page="multiplayer">${tr.multiplayer}</button>
              <button data-page="settings">${tr.settings}</button>
              <button data-page="notes">${tr.notes}</button>
            </div>
          </nav>
          <div class="menu-kit">${select('rootKit', 'Başlangıç kökü', ROOT_KITS.map(kit => [kit, tr.outfit[kit]]))}</div>
          <div class="menu-platform"><button data-action="fullscreen">Tam ekran</button><button data-action="install">Uygulamayı yükle</button></div>
          <footer><span>${tr.build}</span><span>v${tr.version}</span></footer>
        </div>
        <div class="scene-caption"><i class="diamond"></i><div><strong>${tr.vault}</strong><small>${tr.seed} ${LAB_SEED}</small></div></div>
      </section>
      <section class="hud" hidden>
        <div class="hud-top">
          <div class="vitals-stack"><div class="vitals"><div class="hud-place"><i class="diamond"></i>${tr.vault}</div>
            <div class="resource-line">${glyphSvg('hp')}<div class="meter hp" title="${tr.health}"><i></i></div></div>
            <div class="resource-line">${glyphSvg('stamina')}<div class="meter stamina" title="${tr.stamina}"><i></i></div></div>
            <div class="resource-line">${glyphSvg('mana')}<div class="meter mana" title="Mana" hidden><i></i></div></div>
            <div class="gold">${glyphSvg('gold')}<span>0</span> ${tr.gold}</div><small class="rpg-progress" hidden></small><div class="xp-meter" hidden><i></i></div>
            <div class="quick-techniques" hidden><button data-action="skill-palette" aria-expanded="true" aria-controls="skill-bar">Yetenekler</button><button data-action="combat-bag" title="Sefer çantası · H">${glyphSvg('pack')}Çanta</button></div>
          </div><canvas class="dungeon-map" hidden width="176" height="126" aria-label="Dungeon rota haritası"></canvas><button class="map-floor" data-action="map-floor" aria-label="Harita katını değiştir" hidden></button></div>
          <div class="hud-actions"><button class="mouse-lock" data-action="mouse">${tr.mouseCapture}</button><button data-action="reset-room" class="room-reset" hidden>Odayı yenile</button><button data-action="camp-return" class="camp-return" hidden>Abyss’e dön</button><button data-page="settings">${tr.settings}</button><button data-action="menu">${tr.back}</button></div>
        </div>
        <div class="lab-tools">
          <button data-action="restart">${tr.restart}</button>
          <div class="lab-options">
            ${select('outfit', tr.outfitLabel, Object.entries(tr.outfit))}
            <button data-action="inspect" hidden>${tr.inspect}</button>
            <details><summary>${tr.compare}</summary><div>${(['A','B','C'] as const).map(style => `<button data-style="${style}" aria-label="${tr.style[style]}">${style}</button>`).join('')}</div><small class="style-name"></small></details>
          </div>
        </div>
        <section class="room-lobby" hidden>
          <h2>Co-op hazırlığı</h2><p class="room-code"></p>
          <div class="room-controls"><button data-action="ready">Hazırım</button><button data-action="start">Başlat</button><button data-action="copy-room">Kodu kopyala</button><button data-action="trade-nearby" hidden>Takas</button></div>
          <details class="reward-rule"><summary>Ganimet paylaşımı</summary><p>Altın: bulan ve son 20 sn içinde düşmana hasar veren, başkasını iyileştiren, koruyan, vuruş bloklayan, düşmanı zayıflatan veya dirilten herkes eşit bölüşür. Öldürme XP'si aynı kuralla bölünür. Sefer sonu XP'si herkese. Eşyalar ilk alanın. Yalnız yakında durmak pay vermez.</p></details>
          <p class="portal-hint" hidden></p><ul class="room-members"></ul><div class="room-routes" hidden></div>
        </section>
        <div class="fps-reticle"  aria-hidden="true"></div><aside class="perf" hidden></aside>
        <div class="boss-meter" hidden><span>Mezar Muhafızı</span><div><i></i></div></div><div class="screen-status" aria-live="polite"></div><div class="loot-prompt"></div><output class="exploration-sense" hidden></output>
        <div class="defeat" hidden><h2>${tr.defeat}</h2><button data-action="restart">${tr.restart}</button><button data-action="spectate" hidden>Sonraki gezgini izle</button></div>
        <div class="controls-hint">${tr.controls}</div>
        <div class="joystick" data-control="stick" aria-label="${tr.movement}"><span></span></div>
        <div class="touch-buttons">${combatButtons()}</div>
        <div class="rotate-hint">${tr.hud.rotate}</div>
      </section>
      <dialog class="settings">
        <div class="dialog-head"><div><div class="eyebrow">${tr.realm}</div><h2>${tr.settings}</h2></div><button data-close>${tr.close}</button></div>
        <p>${tr.settingsDesc}</p>
        <div class="setting-list">
          ${select('profile', tr.quality, Object.entries(tr.profile))}
          ${settingOptions.map(({ key, label, values }) => select(key, label, values)).join('')}
          ${select('cameraMode', 'Varsayılan kamera', [['tps', 'TPS'], ['fps', 'FPS']])}
          ${select('cameraKey', 'Kamera kısayolu', CAMERA_KEYS.map(key => [key, key.slice(3)]))}
          ${select('fpsFov', 'FPS görüş açısı', [[60,'60°'],[70,'70°'],[80,'80°'],[90,'90°']])}
          ${select('tpsFov', 'TPS görüş açısı', [[50,'50°'],[57,'57°'],[65,'65°'],[75,'75°']])}
          ${select('shoulderOffset', 'Omuz ofseti', [[-.53,'Sol geniş'],[-.43,'Sol'],[0,'Orta'],[.43,'Sağ'],[.53,'Sağ geniş']])}
          ${select('fpsSensitivity', 'FPS hassasiyeti', [[.62,'Yavaş'],[1,'Normal'],[1.45,'Hızlı']])}
          ${select('invertX', 'X eksenini ters çevir', [[false,'Kapalı'],[true,'Açık']])}
          ${select('invertY', 'Y eksenini ters çevir', [[false,'Kapalı'],[true,'Açık']])}
          ${select('shakeIntensity', 'Kamera sarsıntısı yoğunluğu', [[0,'Kapalı'],[.5,'Az'],[1,'Normal']])}
          ${select('headBob', 'FPS adım salınımı', [[0,'Kapalı'],[.45,'Az'],[1,'Normal']])}
          ${select('motion', 'Hareketli kamera ve görüş açısı', [[0,'Kapalı'],[.35,'Az'],[.7,'Normal']])}
          ${select('fpsSway', 'FPS nefes salınımı', [[0,'Kapalı'],[.35,'Az'],[1,'Normal']])}
          ${select('smoothing', 'Kamera yumuşatma', [[.55,'Hızlı'],[1,'Normal'],[1.65,'Yumuşak']])}
          ${select('separateHud', 'Kamera başına HUD', [[false,'Ortak'],[true,'Ayrı']])}
          ${select('adaptiveResolution', 'Dinamik çözünürlük', [[false,'Kapalı'],[true,'Açık']])}
          ${select('cameraDistance', tr.options.cameraDistance, [[2.6, tr.values.near], [3.1, tr.values.normal], [3.45, 'Geniş'], [4.6, tr.values.far]])}
          ${select('sensitivity', tr.options.sensitivity, [[.62, tr.values.slow], [1, tr.values.normal], [1.45, tr.values.fast]])}
          ${select('brightness', tr.brightness, [[.95, '76%'], [1.1, '88%'], [1.25, '100%'], [1.5, '120%'], [1.75, '140%']])}
          ${select('vibration', tr.vibration, [[false, tr.values.off], [true, tr.values.on]])}
          ${select('sound', tr.options.sound, [[false, tr.values.off], [true, tr.values.on]])}
          ${[['masterVolume','Genel ses'],['musicVolume','Müzik'],['ambientVolume','Ambiyans'],['effectsVolume','Savaş ve dünya'],['uiVolume','Arayüz']].map(([id,label])=>select(id,label,[[0,'Kapalı'],[.25,'25%'],[.5,'50%'],[.75,'75%'],[1,'100%']])).join('')}
        </div>
        <footer class="settings-footer"><button data-action="perf">${tr.perf}</button><button data-action="hud-edit">${tr.hud.edit}</button><button data-action="fullscreen">Tam ekran</button></footer>
      </dialog>
      <output class="platform-status" aria-live="polite" hidden></output>
      <dialog class="hud-editor-dialog"></dialog>
      <dialog class="information"></dialog>`
    const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!
    this.host = find('.viewport'); this.joystick = find('.joystick'); this.touch = find('.touch-buttons')
    this.settings = find<HTMLDialogElement>('.settings'); this.dialog = find<HTMLDialogElement>('.information')
    this.editor = new HudEditor(find<HTMLDialogElement>('.hud-editor-dialog'), hud => {
      const next = this.value.separateHud && this.cameraMode === 'fps' ? { ...this.value, fpsHud: hud } : { ...this.value, hud }
      this.sync(next)
      this.actions.settings(next)
    })
    this.editor.dialog.addEventListener('close', () => {
      if (!this.editor.dialog.open && !this.settings.open) this.settings.showModal()
    })
    this.map = new DungeonMap(find<HTMLCanvasElement>('.dungeon-map'),find<HTMLButtonElement>('.map-floor'))
    this.menu = find('.menu'); this.hud = find('.hud'); this.perf = find('.perf')
    this.dead = find('.defeat'); this.status = find('.screen-status')
    this.barHp = find('.hp i'); this.barSp = find('.stamina i'); this.gold = find('.gold span'); this.prompt = find('.loot-prompt')
    this.sync(value)
    root.addEventListener('click', e => {
      if (!(e.target instanceof HTMLElement)) return
      const button = e.target.closest<HTMLButtonElement>('button')
      if (!button) return
      const { enter, page, action, style, close } = button.dataset
      if (enter) this.actions.enter(enter === 'lab')
      if (page === 'settings') {
        this.actions.clearInput()
        if (document.pointerLockElement) document.exitPointerLock()
        this.settings.showModal()
      }
      else if (page === 'characters') this.actions.rpg('slots')
      else if (page) this.showPage(page)
      if (action === 'rpg-worlds') { this.dialog.close(); this.actions.rpg('worlds') }
      if (action === 'fullscreen' || action === 'install') this.actions.presentation(action)
      if (action === 'menu') this.actions.menu()
      if (action === 'restart') this.actions.restart()
      if(action==='map-floor')this.map.switchFloor()
      if(action==='trade-nearby')this.actions.trade()
      if (action === 'combat-bag') this.actions.inventory()
      if(action==='skill-palette')this.skillPalette(!this.skillsOpen)
      if (action === 'spectate') this.actions.spectate()
      if (action === 'mouse') {
        const canvas = this.host.querySelector('canvas')
        if (document.pointerLockElement) document.exitPointerLock()
        else void Promise.resolve(canvas?.requestPointerLock()).catch(() => undefined)
      }
      if (action === 'hud-edit') {
        this.settings.close()
        this.actions.clearInput()
        this.editor.open(this.currentHud())
      }
      if (action === 'inspect') {
        this.inspect(!this.inspecting)
        this.actions.inspect(this.inspecting)
      }
      if (action === 'perf') { this.perf.hidden = !this.perf.hidden; this.settings.close() }
      if (style) this.change('style', style)
      if (close !== undefined) button.closest('dialog')?.close()
      if (action === 'connect' || action === 'create-room') {
        const code = this.dialog.querySelector<HTMLInputElement>('[name=room]')!
        const name = this.dialog.querySelector<HTMLInputElement>('[name=traveller]')!
        if (name.reportValidity() && (action === 'create-room' || code.reportValidity())) {
          const characterId = this.dialog.querySelector<HTMLSelectElement>('[name="online-character"]')?.value || undefined
          const worldId = action === 'create-room' && characterId ?
            this.dialog.querySelector<HTMLSelectElement>('[name="online-world"]')?.value || undefined : undefined
          this.dialog.close()
          this.actions.connect({ mode: action === 'create-room' ? 'create' : 'join', room: code.value, name: name.value, kit: this.value.rootKit,
            world: worldId || this.dialog.querySelector<HTMLInputElement>('[name=shared-camp]')?.checked ? 'camp' :
              this.dialog.querySelector<HTMLInputElement>('[name=procedural]')?.checked ? 'dungeon' : 'lab',
            characterId, worldId })
        }
      }
      if (action === 'explore') {
        const seed = this.dialog.querySelector<HTMLInputElement>('[name=seed]')!
        if (seed.reportValidity()) {
          this.dialog.close()
          const data = new FormData(this.dialog.querySelector('form')!)
          this.actions.explore(seed.value ? Number(seed.value) : crypto.getRandomValues(new Uint32Array(1))[0],
            dungeonOptions({ length: data.get('length'), biome: data.get('biome'), difficulty: Number(data.get('difficulty')),
              floors: Number(data.get('floors')), traps: Number(data.get('traps')) }))
        }
      }
      if (action === 'ready' || action === 'start' || action === 'reset-room') this.actions.roomAction(action === 'reset-room' ? 'reset' : action)
      if (action === 'camp-return') this.actions.roomAction('camp-return')
      if (action === 'select-route') this.actions.roomAction('route',Number(button.dataset.index))
      if (action === 'copy-room') {
        void navigator.clipboard?.writeText(this.roomCode).then(() => this.message('Oda kodu kopyalandı.'),
          () => this.message('Oda kodu · ' + this.roomCode))
      }
      if (!this.hud.hidden && !this.settings.open && !this.dialog.open) button.blur()
    })
    document.addEventListener('pointerlockchange', () => {
      root.querySelector<HTMLButtonElement>('.mouse-lock')!.textContent = document.pointerLockElement ? tr.mouseRelease : tr.mouseCapture
    })
    this.settings.addEventListener('close', () => {
      if (!this.settings.open && !this.hud.hidden) this.host.querySelector('canvas')?.focus()
    })
    root.querySelector<HTMLSelectElement>('[data-setting="outfit"]')!.addEventListener('change', e => {
      const outfit = (e.target as HTMLSelectElement).value as Outfit
      this.actions.outfit(outfit)
      if (outfit === 'armor' && this.inspecting) this.actions.inspect(false)
      this.inspect(outfit !== 'armor' && this.inspecting)
      ;(e.target as HTMLSelectElement).blur()
    })
    root.querySelector<HTMLSelectElement>('[data-setting=rootKit]')!.addEventListener('change', e => this.change('rootKit', (e.target as HTMLSelectElement).value))
    this.settings.addEventListener('change', e => {
      const field = e.target as HTMLSelectElement
      if (field.dataset.setting) this.change(field.dataset.setting, field.value)
    })
  }

  private showPage(page: string) {
    const name = page === 'worlds' ? 'Prosedürel Keşif' : tr[page as 'characters' | 'worlds' | 'multiplayer' | 'notes']
    this.dialog.innerHTML = `<div class="dialog-head"><h2>${name}</h2><button data-close>${tr.close}</button></div>` +
      (page === 'multiplayer'
        ? '<div class="online-profile"><output aria-live="polite"></output><code hidden></code><details hidden></details></div>' +
          '<label>Gezgin adı <input name="traveller" value="Gezgin" maxlength="24" required></label>' +
          '<label>Oda kodu <input name="room" maxlength="16" autocomplete="off" required></label>' +
          '<label><input type="checkbox" name="procedural"> Prosedürel oda</label><label><input type="checkbox" name="shared-camp"> Ortak Abyss’ten başla</label><button data-action="create-room">Oda oluştur</button> <button data-action="connect">Odaya katıl</button>'
        : page === 'worlds'
          ? '<p>Her seed aynı mahzeni üretir. Boş bırakırsan yeni bir seed seçilir.</p>' +
            '<form><label>Seed <input type="number" name="seed" min="0" max="4294967295" step="1" inputmode="numeric"></label>' +
            '<label>Uzunluk <select name="length"><option value="short">Kısa</option><option value="normal">Normal</option><option value="long">Uzun</option></select></label>' +
            '<label>Biyom <select name="biome">'+Object.entries(BIOME_NAMES).map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('')+'</select></label>' +
            '<label>Zorluk <select name="difficulty"><option value="1">I</option><option value="2">II</option><option value="3">III</option></select></label>' +
            '<label>Kat <select name="floors"><option value="1">Tek</option><option value="2">İki seviye</option></select></label><label>Tuzak <select name="traps"><option value="0">Kapalı</option><option value="1" selected>Normal</option><option value="2">Yoğun</option></select></label></form>' +
            '<button type="button" data-action="explore">Mahzene in</button> <button data-action="rpg-worlds">Kayıtlı dünyalar</button>'
          : `<p>${page === 'notes' ? tr.notesText : tr.stage}</p>`)
    this.dialog.showModal()
    const online = this.dialog.querySelector<HTMLElement>('.online-profile')
    if (online) void loadOnlineProfile(online,(room,characterId)=>{
      this.dialog.close()
      this.actions.connect({mode:'join',room,characterId,kit:this.value.rootKit,name:'Gezgin'})
    })
  }
  private change(key: string, raw: string) {
    const next = { ...this.value, quality: { ...this.value.quality } }
    if (key === 'profile') {
      next.profile = raw as Profile
      next.quality = { ...QUALITY[next.profile] }
    } else if (key === 'style') next.style = raw as Style
    else if (key === 'rootKit' && isRootKit(raw)) next.rootKit = raw
    else if (key === 'cameraMode') next.cameraMode = raw === 'fps' ? 'fps' : 'tps'
    else if (key === 'cameraKey') next.cameraKey = raw
    else if (key === 'sound' || key === 'vibration' || key === 'invertX' || key === 'invertY' || key === 'adaptiveResolution' || key === 'separateHud') next[key] = raw === 'true'
    else if(key==='masterVolume'||key==='musicVolume'||key==='ambientVolume'||key==='effectsVolume'||key==='uiVolume') next[key]=Number(raw)
    else if (key === 'cameraDistance' || key === 'sensitivity' || key === 'brightness' || key === 'fpsFov' || key === 'tpsFov' || key === 'shoulderOffset' || key === 'fpsSensitivity' || key === 'shakeIntensity' || key === 'headBob' || key === 'fpsSway' || key === 'motion' || key === 'smoothing') next[key] = Number(raw)
    else Object.assign(next.quality, { [key]: raw === 'true' ? true : raw === 'false' ? false : Number(raw) })
    this.sync(next)
    this.actions.settings(next)
  }
  sync(value: Preferences) {
    this.value = value
    this.root.querySelector<HTMLSelectElement>('[data-setting=rootKit]')!.value = value.rootKit
    applyHudLayout(this.hud, this.currentHud())
    this.root.querySelector<HTMLElement>('.style-name')!.textContent = tr.style[value.style]
    for (const element of this.root.querySelectorAll<HTMLButtonElement>('[data-style]')) {
      element.setAttribute('aria-pressed', String(element.dataset.style === value.style))
    }
    for (const field of this.settings.querySelectorAll<HTMLSelectElement>('[data-setting]')) {
      const key = field.dataset.setting!
      field.value = String(key in value ? value[key as keyof Preferences] : value.quality[key as keyof Quality])
    }
  }
  currentHud() { return this.cameraMode === 'fps' && this.value.separateHud ? this.value.fpsHud : this.value.hud }
  setCamera(mode: CameraMode) {
    this.cameraMode = mode
    this.hud.dataset.camera = mode
    applyHudLayout(this.hud, this.currentHud())
  }
  platformStatus(text: string) {
    const output = this.root.querySelector<HTMLOutputElement>('.platform-status')!
    output.textContent = text
    output.hidden = false
    const dialog = this.root.querySelector<HTMLDialogElement>('dialog[open]')
    if (dialog) {
      let feedback = dialog.querySelector('output.platform-feedback')
      if (!feedback) { feedback = document.createElement('output'); feedback.className = 'platform-feedback'; dialog.prepend(feedback) }
      feedback.textContent = text
    }
    window.clearTimeout(this.platformTimer)
    this.platformTimer = window.setTimeout(() => { output.hidden = true }, 6500)
  }
  private platformTimer?: number
  fullscreen(active: boolean) {
    for (const button of this.root.querySelectorAll<HTMLButtonElement>('[data-action=fullscreen]')) button.textContent = active ? 'Tam ekrandan çık' : 'Tam ekran'
  }
  private inspect(active: boolean) {
    this.inspecting = active
    const button = this.hud.querySelector<HTMLButtonElement>('[data-action="inspect"]')!
    button.hidden = this.hud.querySelector<HTMLSelectElement>('[data-setting="outfit"]')!.value === 'armor'
    button.textContent = active ? tr.inspectBack : tr.inspect
  }
  private roomCode = ''
  updateLobby(packet: Snapshot, self: string) {
    this.roomCode = packet.room
    const section = this.hud.querySelector<HTMLElement>('.room-lobby')!
    section.hidden = packet.stage === 'playing'
    section.classList.toggle('shared-camp',packet.stage === 'camp')
    this.hud.classList.toggle('camp-mode',packet.stage === 'camp')
    const routes = section.querySelector<HTMLElement>('.room-routes')!
    routes.hidden = !packet.camp
    const routeSignature = JSON.stringify([packet.host,packet.camp])
    if (packet.camp && routes.dataset.signature !== routeSignature) {
      routes.dataset.signature = routeSignature
      const map = document.createElement('p')
      const selected = packet.camp.options[packet.camp.selected]
      map.className='route-depth'
      map.textContent = 'Derinlik ' + (packet.camp.depth+1)
      routes.replaceChildren(map)
      for (const [i,route] of packet.camp.options.entries()) {
        if(packet.host!==self&&route!==selected)continue
        const biome=(Object.keys(BIOME_NAMES) as Array<keyof typeof BIOME_NAMES>).find(key=>
          route.title===BIOME_NAMES[key]||route.title.startsWith(BIOME_NAMES[key]+' · '))??'ash'
        const [rooms,difficulty,floors,risk,reward,...rest]=route.preview.split(' · ')
        const button = document.createElement('button')
        button.textContent = packet.camp.selected === i ? 'Seçili rota' : 'Rotayı öner'
        button.dataset.action = 'select-route'; button.dataset.index = String(i)
        button.disabled = packet.host!==self||packet.camp.selected===i
        routes.append(routeCard(biome,[rooms,difficulty,floors].filter(Boolean).join(' · '),
          risk??'', [reward,...rest].filter(Boolean).join(' · '),button))
      }
    }
    const reset = this.hud.querySelector<HTMLButtonElement>('.room-reset')!
    reset.hidden = packet.stage !== 'playing' || packet.host !== self
    reset.disabled = packet.result === 'active' && packet.members.some(member => member.avatar)
    const campReturn = this.hud.querySelector<HTMLButtonElement>('.camp-return')!
    campReturn.hidden = packet.stage !== 'playing' || packet.result === 'active' || packet.host !== self || section.dataset.campRoom !== packet.room
    if (packet.stage === 'camp') section.dataset.campRoom = packet.room
    reset.hidden ||= section.dataset.campRoom === packet.room
    const ready = section.querySelector<HTMLButtonElement>('[data-action=ready]')!
    const mine = packet.members.find(member => member.id === self)
    section.querySelector<HTMLButtonElement>('[data-action=trade-nearby]')!.hidden=packet.stage!=='camp'||!mine?.avatar
    ready.textContent = mine?.ready ? 'Hazır değilim' : 'Hazırım'
    const start = section.querySelector<HTMLButtonElement>('[data-action=start]')!
    const peer = packet.peers.find(actor => actor.id === self), portal = CAMP_POINTS[0]
    const near = packet.stage !== 'camp' || Boolean(peer && Math.hypot(peer.x-portal.x,peer.z-portal.z) <= 1.65)
    start.disabled = !near || packet.host !== self || packet.members.some(member => !member.ready || !member.connected)
    const hint = section.querySelector<HTMLElement>('.portal-hint')!
    hint.hidden = packet.stage !== 'camp'
    if (!hint.hidden) {
      const text = packet.host !== self ? 'Ev sahibi portalı açar.' : near ? 'Portalın yanındasın.' : 'Başlatmak için portala yaklaş.'
      if (hint.textContent !== text) hint.textContent = text
    }
    const description = 'Oda ' + packet.room + ' · ' + packet.members.length + '/4'
    section.querySelector('.room-code')!.textContent = description
    const members = section.querySelector<HTMLUListElement>('.room-members')!
    const signature = JSON.stringify(packet.members)
    if (members.dataset.signature === signature) return
    members.dataset.signature = signature
    members.replaceChildren(...packet.members.map(member => {
      const line = document.createElement('li')
      line.textContent = member.name + ' · ' + tr.outfit[member.kit] + ' · ' +
        (!member.connected ? 'Bağlantısı kesildi' : member.ready ? 'Hazır' : 'Bekliyor') +
        (member.id === packet.host ? ' · Oda sahibi' : '')
      return line
    }))
  }
  campTitle() { this.hud.querySelector('.hud-place')!.lastChild!.textContent = 'Abyss' }
  setDungeon(dungeon?: Dungeon) {
    this.map.set(dungeon)
    this.hud.querySelector('.hud-place')!.lastChild!.textContent = dungeon ? 'Mahzen Zinciri' : tr.vault
  }
  scene(mode: 'menu' | 'lab' | 'game' | 'dungeon' | 'abyss' | 'online' | 'lobby') {
    this.hud.classList.toggle('camp-mode',mode === 'abyss')
    this.menu.hidden = mode !== 'menu'
    this.hud.hidden = mode === 'menu'
    this.hud.querySelector<HTMLElement>('.room-lobby')!.hidden = true
    this.hud.querySelector<HTMLButtonElement>('.room-reset')!.hidden = true
    this.root.dataset.mode = mode
    this.dead.hidden = true
    this.inspect(false)
    window.clearTimeout(this.noticeTimer)
    this.noticeQueue = []
    this.lastNotice = ''
    this.victoryShown = false
    this.status.textContent = ''
    this.prompt.textContent = ''
  }
  boss(hp?: number, max?: number, attack = '', bossLabel='Mezar Muhafızı') {
    const meter = this.hud.querySelector<HTMLElement>('.boss-meter')!
    meter.hidden = !hp
    if (!hp || !max) return
    const name = meter.querySelector('span')!
    const label = bossLabel + (attack ? ' · ' + attack : '')
    if (name.textContent !== label) name.textContent = label
    meter.querySelector('i')!.style.transform = 'scaleX(' + hp / max + ')'
  }
  spectating(name?: string, online = false) {
    const label = this.dead.querySelector('h2')!
    const text = name ? 'Seyirci · ' + name : tr.defeat
    if (label.textContent !== text) label.textContent = text
    this.dead.querySelector<HTMLButtonElement>('[data-action=spectate]')!.hidden = !name
    this.dead.querySelector<HTMLButtonElement>('[data-action=restart]')!.hidden = online
  }
  progress(text = '', xp?:number) {
    const el = this.root.querySelector<HTMLElement>('.rpg-progress')!
    if (el.textContent===text&&el.dataset.xp===String(xp))return
    el.hidden = !text
    el.textContent = text
    el.dataset.xp=String(xp)
    const meter=this.hud.querySelector<HTMLElement>('.xp-meter')!
    meter.hidden=xp===undefined
    if(xp!==undefined){
      const level=levelForXp(xp)
      const threshold=xpForLevel(level)
      const next=xpForLevel(level+1)
      meter.title='Deneyim · '+xp+' / '+next
      meter.style.setProperty('--xp',String(Math.min(1,(xp-threshold)/(next-threshold))))
    }
  }
  private skillPalette(open:boolean) {
    this.skillsOpen=open
    for(const toggle of this.hud.querySelectorAll('[data-action=skill-palette],[data-skill-toggle]'))toggle.setAttribute('aria-expanded',String(open))
    this.hud.querySelector<HTMLElement>('.skill-bar')?.classList.toggle('collapsed',!open)
  }
  showSkillReadiness(actor:Actor,tick:number, active?:readonly (string|null)[]) {
    if(!this.skillsOpen)return
    const remote=actor.skillTimers?.split('/').map(Number)
    for(const [key,index] of [['race',-2],['class',-1],['primary',0],['secondary',1]] as const){
      const button=this.hud.querySelector<HTMLButtonElement>('.skill-bar [data-technique='+key+']')
      if(!button||button.hidden)continue
      const rpg=actor.rpg,id=index>=0?(active??rpg?.abilities)?.[index]:undefined, skill=id?abilityAt(id):undefined
      const root=Boolean(id&&rpg?.technique&&id===ROOT_TECHNIQUE[rpg.technique])
      const wait=Math.max(0, remote ? remote[index+2]-tick : index===-2?rpg?.raceCooldown??0:index===-1||root?rpg?.classCooldown??0:id?(rpg?.abilityReady?.[id]??0)-tick:0)
      const cost=skill?.mana?Math.ceil(skill.mana*(rpg?.gift==='runes'?.8:1)):0
      const stamina=skill?.stamina??0
      // The label is the reason the button would not fire right now (shared rules; the server stays authoritative).
      const label=wait>0?Math.ceil(wait/60)+' sn':cost>(actor.mana??0)?cost+' mana':stamina>actor.stamina?Math.ceil(stamina)+' stamina':''
      if(button.dataset.timer!==label){button.dataset.timer=label;button.classList.toggle('waiting',Boolean(label))}
    }
  }
  techniques(enabled:boolean,classSkill:boolean,bag=false,skills:readonly (string|null)[] = [],art:{root?:string;race?:string}={}) {
    const panel = this.hud.querySelector<HTMLElement>('.quick-techniques')!
    const bar = this.hud.querySelector<HTMLElement>('.skill-bar')!
    panel.hidden = !enabled
    bar.hidden = !enabled
    panel.querySelector<HTMLButtonElement>('[data-action="combat-bag"]')!.hidden = !bag
    const slotLabel=(id:string|null|undefined)=>id?(abilityAt(id)?.title??SKILLS.find(skill=>skill.id===id)?.name):undefined
    const entries:[string,string|undefined,string|undefined][]=[
      ['class',classSkill?slotLabel(art.root)??'Kök tekniği':undefined,art.root??'learn'],['primary',slotLabel(skills[0]),skills[0]??undefined],
      ['secondary',slotLabel(skills[1]),skills[1]??undefined],['race',enabled?'Irk yeteneği':undefined,art.race??'learn']]
    for (const [technique,label,art] of entries) {
      const button=bar.querySelector<HTMLButtonElement>('[data-technique="'+technique+'"]')!
      button.hidden=!label
      if(!label)continue
      const key=button.dataset.key!
      button.title=label+' · '+key
      button.setAttribute('aria-label',label+' · '+key)
      if(button.dataset.skill!==art){button.dataset.skill=art??'';button.innerHTML=glyphSvg(art??'learn')+'<small>'+key+'</small>'}
    }
    this.skillPalette(this.skillsOpen)
  }
  hudFrame(player: Actor, nearDrop: boolean, victory: boolean, interaction?: string, art?:string) {
    if (player.hp !== this.currentHp) {
      this.barHp.style.transform = 'scaleX(' + player.hp / player.maxHp + ')'
      this.barHp.parentElement!.setAttribute('aria-label', tr.health + ' ' + player.hp)
      this.currentHp = player.hp
    }
    const stamina = Math.round(player.stamina)
    if (stamina !== this.currentStamina) {
      this.barSp.style.transform = 'scaleX(' + stamina / (player.maxStamina ?? 100) + ')'
      this.currentStamina = stamina
    }
    const mana = Math.round(player.mana ?? 0), meter = this.hud.querySelector<HTMLElement>('.mana')!
    if (this.priorMana !== mana || meter.hidden === Boolean(player.maxMana)) {
      this.priorMana = mana
      meter.hidden = !player.maxMana
      meter.querySelector('i')!.style.transform = 'scaleX(' + (mana / (player.maxMana || 1)) + ')'
    }
    this.dead.hidden = player.hp > 0
    this.hud.classList.toggle('has-interaction', nearDrop && player.hp > 0)
    const loot = nearDrop ? 'E · ' + (interaction ?? 'Etkileşim') : ''
    if(this.prompt.dataset.label!==loot||this.prompt.dataset.art!==(art??'')){
      this.prompt.dataset.label=loot
      this.prompt.dataset.art=art??''
      this.prompt.innerHTML=nearDrop&&art?glyphSvg(art):''
      this.prompt.append(loot)
    }
    if (this.prevGold !== player.gold) { this.gold.textContent = String(player.gold); this.prevGold = player.gold }
    if (victory && !this.victoryShown) { this.victoryShown = true; this.message(tr.victory + ' · ' + tr.victoryText) }
  }
  message(message: string, immediate = false) {
    if (message === this.lastNotice || this.noticeQueue.includes(message)) return
    if (this.status.textContent && !immediate) {
      if (this.noticeQueue.length < 4) this.noticeQueue.push(message)
      return
    }
    if (immediate) this.noticeQueue = []
    window.clearTimeout(this.noticeTimer)
    this.lastNotice = this.status.textContent = message
    this.noticeTimer = window.setTimeout(() => {
      this.status.textContent = ''
      this.lastNotice = ''
      const next = this.noticeQueue.shift()
      if (next) this.message(next)
    }, 3200)
  }
  sense(text: string) {
    const output=this.hud.querySelector<HTMLOutputElement>('.exploration-sense')!
    if(output.textContent!==text)output.textContent=text
    output.hidden=!text
  }
  metrics(numbers: Record<string, string>, download?: () => void) {
    if (this.perf.hidden) return
    const rows = Object.entries(numbers).map(([label, value]) => {
      const row = document.createElement('div'), title = document.createElement('span'), metric = document.createElement('strong')
      title.textContent = label
      metric.textContent = value
      row.append(title, metric)
      return row
    })
    const current = this.perf.querySelector<HTMLButtonElement>('.download-diagnostics')
    if (download) {
      const button = current ?? document.createElement('button')
      button.type = 'button'
      button.className = 'download-diagnostics'
      button.textContent = 'Ağ tanılamasını indir'
      button.onclick = download
      if (!current) this.perf.append(button)
    } else current?.remove()
    for (const row of Array.from(this.perf.children)) if (row.tagName === 'DIV') row.remove()
    this.perf.prepend(...rows)
  }
  get metricsVisible() { return !this.perf.hidden }
}

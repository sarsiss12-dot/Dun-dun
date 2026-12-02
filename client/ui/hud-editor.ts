import { HUD_ITEMS, hudOverlap, hudSize, normalizeHud, type HudItem, type HudLayout } from './hud-layout.js'
import { glyphSvg } from './icons.js'
import { JOYSTICK_MODES, type JoystickMode } from '../input/joystick.js'
import { tr } from './tr.js'

const sizes = [
  ['stickSize', tr.hud.stickSize, 48, 104, 2], ['stickOpacity', tr.hud.stickOpacity, .25, 1, .05],
  ['buttonSize', tr.hud.buttonSize, 32, 60, 2], ['buttonOpacity', tr.hud.buttonOpacity, .25, 1, .05],
  ['deadzone', 'Joystick ölü bölgesi', 0, .36, .02], ['catchRadius','Hibrit yakalama alanı',1.25,2.5,.05],
  ['scale', tr.hud.scale, .75, 1.3, .05]
] as const
const marks = { stick: '◎', attack: '╱', block: '⬘', dodge: '↶', lock: '⌖', interact: '◇', camera: '◉', skills: '✦' }
const SKILL_KEYS = [['class', 'G', 'Teknik'], ['primary', 'Z', 'I'], ['secondary', 'X', 'II'], ['race', 'B', 'Irk']] as const
export function combatButtons() {
  return HUD_ITEMS.filter(id => id !== 'stick' && id !== 'skills').map(id =>
    '<button data-control="' + id + '" aria-label="' + tr.hud.items[id] + '" title="' + tr.hud.items[id] + '">' + glyphSvg(id) + '</button>').join('') +
    // Learned actives are always one tap away; the toggle collapses the bar but never disappears.
    '<div data-control="skills" class="skill-bar" role="toolbar" aria-label="' + tr.hud.items.skills + '" hidden>' +
    '<button type="button" class="skill-toggle" data-skill-toggle data-action="skill-palette" aria-expanded="true" aria-label="Yetenekleri gizle veya göster" title="Yetenekler">✦</button>' +
    SKILL_KEYS.map(([technique, key, label]) => '<button type="button" class="skill-slot" data-technique="' + technique + '" data-key="' + key + '" hidden aria-label="' + label + ' · ' + key + '">' +
      glyphSvg('learn') + '<small>' + key + '</small></button>').join('') + '</div>'
}

export function applyHudLayout(container: HTMLElement, layout: HudLayout) {
  for (const node of container.querySelectorAll<HTMLElement>('[data-control]')) {
    const id = node.dataset.control as HudItem
    const position = layout.positions[id]
    node.style.setProperty('--x', position.x * 100 + '%')
    node.style.setProperty('--y', position.y * 100 + '%')
    node.style.setProperty('--size', hudSize(id, layout) + 'px')
    node.style.setProperty('--opacity', String((id === 'stick' ? layout.stickOpacity : layout.buttonOpacity) * (layout.individual[id]?.opacity ?? 1)))
    if(id==='stick')node.style.setProperty('--catch-radius',String(layout.joystickMode==='hybrid'?layout.catchRadius:1))
    node.classList.toggle('control-omitted', (id === 'lock' || id === 'interact') && layout.hidden[id])
  }
  container.style.setProperty('--hud-scale', String(layout.scale))
}

export class HudEditor {
  private readonly preview: HTMLElement
  private value = normalizeHud()
  private selected: HudItem = 'attack'
  constructor(readonly dialog: HTMLDialogElement, saved: (layout: HudLayout) => void) {
    dialog.innerHTML = `<div class="dialog-head"><h2>${tr.hud.edit}</h2><button data-layout-save>${tr.hud.done}</button></div>
      <p>${tr.hud.editorHint}</p>
      <div class="layout-body"><div class="hud-preview" aria-label="${tr.hud.preview}">
        <div class="preview-vitals"><i></i><i></i></div>
        <div class="preview-avatar" aria-hidden="true"></div>
        ${HUD_ITEMS.map(id => `<button type="button" data-control="${id}" aria-label="${tr.hud.items[id]}">${marks[id]}</button>`).join('')}
      </div>
      <div class="setting-list layout-settings">
        ${sizes.map(([id, name, min, max, step]) => `<label>${name}<input type="range" data-layout="${id}" min="${min}" max="${max}" step="${step}"><output></output></label>`).join('')}
        <label>Joystick kipi<select data-joystick-mode><option value="hybrid">Hibrit</option><option value="fixed">Sabit</option><option value="dynamic">Dinamik</option></select></label>
        <label>${tr.hud.items.lock}<input type="checkbox" data-visibility="lock"></label>
        <label>${tr.hud.items.interact}<input type="checkbox" data-visibility="interact"></label>
      </div></div>
      <fieldset class="layout-individual"><legend>Seçili kontrol</legend>
        <select data-individual-item>${HUD_ITEMS.map(id => `<option value="${id}">${tr.hud.items[id]}</option>`).join('')}</select>
        <label>Boyut <input type="range" min=".72" max="1.35" step=".01" data-individual="size"></label>
        <label>Opaklık <input type="range" min=".25" max="1" step=".05" data-individual="opacity"></label>
      </fieldset>
      <p class="layout-warning" aria-live="polite"></p>
      <footer class="layout-footer"><button data-layout-reset>${tr.hud.reset}</button><button data-layout-cancel>${tr.hud.cancel}</button></footer>`
    dialog.querySelector<HTMLSelectElement>('[data-individual-item]')!.addEventListener('change', event => {
      this.selected = (event.target as HTMLSelectElement).value as HudItem
      this.sync()
    })
    this.preview = dialog.querySelector('.hud-preview')!
    dialog.querySelector<HTMLSelectElement>('[data-joystick-mode]')!.addEventListener('change',event=>{
      const mode=(event.target as HTMLSelectElement).value as JoystickMode
      if(JOYSTICK_MODES.includes(mode)){this.value.joystickMode=mode;this.sync()}
    })
    dialog.querySelector('[data-layout-save]')!.addEventListener('click', () => { saved(this.value); dialog.close() })
    dialog.querySelector('[data-layout-cancel]')!.addEventListener('click', () => dialog.close())
    dialog.querySelector('[data-layout-reset]')!.addEventListener('click', () => { this.value = normalizeHud(); this.sync() })
    dialog.addEventListener('input', event => {
      if (!(event.target instanceof HTMLInputElement)) return
      const field = event.target
      const individual = field.dataset.individual
      if (individual === 'size' || individual === 'opacity') {
        this.value.individual[this.selected] = { size: 1, opacity: 1, ...this.value.individual[this.selected], [individual]: Number(field.value) }
      }
      const key = sizes.find(([id]) => id === field.dataset.layout)?.[0]
      if (key) this.value[key] = Number(field.value)
      const visibility = field.dataset.visibility
      if (visibility === 'lock' || visibility === 'interact') this.value.hidden[visibility] = !field.checked
      this.sync()
    })
    for (const handle of this.preview.querySelectorAll<HTMLButtonElement>('[data-control]')) {
      const id = handle.dataset.control as HudItem
      let drag: { pointer: number; dx: number; dy: number } | undefined
      handle.addEventListener('pointerdown', event => {
        this.selected = id
        this.sync()
        const rect = handle.getBoundingClientRect()
        drag = { pointer: event.pointerId, dx: event.clientX - rect.left - rect.width / 2, dy: event.clientY - rect.top - rect.height / 2 }
        handle.setPointerCapture(event.pointerId)
      })
      handle.addEventListener('pointermove', event => {
        if (drag?.pointer !== event.pointerId) return
        const area = this.preview.getBoundingClientRect()
        this.value.positions[id] = {
          x: (event.clientX - area.left - drag.dx) / area.width,
          y: (event.clientY - area.top - drag.dy) / area.height
        }
        this.value = normalizeHud(this.value)
        this.sync()
      })
      handle.addEventListener('lostpointercapture', () => { drag = undefined })
      handle.addEventListener('keydown', event => {
        const shift: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
        const delta = shift[event.key]
        if (!delta) return
        event.preventDefault()
        this.value.positions[id].x += delta[0] * .025
        this.value.positions[id].y += delta[1] * .025
        this.value = normalizeHud(this.value)
        this.sync()
      })
    }
  }
  open(layout: HudLayout) {
    this.value = normalizeHud(layout)
    this.dialog.showModal()
    this.sync()
  }
  private sync() {
    applyHudLayout(this.preview, this.value)
    this.preview.dataset.joystickMode=this.value.joystickMode
    this.dialog.querySelector<HTMLSelectElement>('[data-joystick-mode]')!.value=this.value.joystickMode
    this.dialog.querySelector<HTMLSelectElement>('[data-individual-item]')!.value = this.selected
    for (const button of this.preview.querySelectorAll<HTMLButtonElement>('[data-control]')) {
      button.setAttribute('aria-pressed', String(button.dataset.control === this.selected))
    }
    for (const key of ['size', 'opacity'] as const) {
      this.dialog.querySelector<HTMLInputElement>('[data-individual="' + key + '"]')!.value =
        String(this.value.individual[this.selected]?.[key] ?? 1)
    }
    this.dialog.querySelector('.layout-warning')!.textContent = hudOverlap(this.value, window.innerWidth, window.innerHeight) ?
      'Bazı kontroller bu ekran oranında üst üste geliyor.' : ''
    for (const [id, , , , step] of sizes) {
      const field = this.dialog.querySelector<HTMLInputElement>('[data-layout="' + id + '"]')!
      field.value = String(this.value[id])
      field.nextElementSibling!.textContent = step < 1 ? Math.round(this.value[id] * 100) + '%' : this.value[id] + ' px'
    }
    for (const id of ['lock', 'interact'] as const) {
      this.dialog.querySelector<HTMLInputElement>('[data-visibility="' + id + '"]')!.checked = !this.value.hidden[id]
    }
  }
}

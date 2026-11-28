import { HUD_ITEMS, normalizeHud, type HudItem, type HudLayout } from './hud-layout.js'
import { tr } from './tr.js'

const sizes = [
  ['stickSize', tr.hud.stickSize, 48, 104, 2], ['stickOpacity', tr.hud.stickOpacity, .25, 1, .05],
  ['buttonSize', tr.hud.buttonSize, 32, 60, 2], ['buttonOpacity', tr.hud.buttonOpacity, .25, 1, .05],
  ['scale', tr.hud.scale, .75, 1.3, .05]
] as const
const marks = { stick: '◎', attack: '╱', block: '⬘', dodge: '↶', lock: '⌖', interact: '◇' }
export function combatButtons() {
  return HUD_ITEMS.filter(id => id !== 'stick').map(id =>
    '<button data-control="' + id + '" aria-label="' + tr.hud.items[id] + '" title="' + tr.hud.items[id] + '">' + marks[id] + '</button>').join('')
}

export function applyHudLayout(container: HTMLElement, layout: HudLayout) {
  for (const node of container.querySelectorAll<HTMLElement>('[data-control]')) {
    const id = node.dataset.control as HudItem
    const position = layout.positions[id]
    node.style.setProperty('--x', position.x * 100 + '%')
    node.style.setProperty('--y', position.y * 100 + '%')
    node.style.setProperty('--size', (id === 'stick' ? layout.stickSize : layout.buttonSize * (id === 'attack' ? 1.1 : 1)) * layout.scale + 'px')
    node.style.setProperty('--opacity', String(id === 'stick' ? layout.stickOpacity : layout.buttonOpacity))
    node.classList.toggle('control-omitted', (id === 'lock' || id === 'interact') && layout.hidden[id])
  }
  container.style.setProperty('--hud-scale', String(layout.scale))
}

export class HudEditor {
  private readonly preview: HTMLElement
  private value = normalizeHud()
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
        <label>${tr.hud.items.lock}<input type="checkbox" data-visibility="lock"></label>
        <label>${tr.hud.items.interact}<input type="checkbox" data-visibility="interact"></label>
      </div></div>
      <footer class="layout-footer"><button data-layout-reset>${tr.hud.reset}</button><button data-layout-cancel>${tr.hud.cancel}</button></footer>`
    this.preview = dialog.querySelector('.hud-preview')!
    dialog.querySelector('[data-layout-save]')!.addEventListener('click', () => { saved(this.value); dialog.close() })
    dialog.querySelector('[data-layout-cancel]')!.addEventListener('click', () => dialog.close())
    dialog.querySelector('[data-layout-reset]')!.addEventListener('click', () => { this.value = normalizeHud(); this.sync() })
    dialog.addEventListener('input', event => {
      if (!(event.target instanceof HTMLInputElement)) return
      const field = event.target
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
    this.sync()
    this.dialog.showModal()
  }
  private sync() {
    applyHudLayout(this.preview, this.value)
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

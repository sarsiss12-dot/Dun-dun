/**
 * Movable and resizable panel layout (client presentation only).
 *
 * The geometry helpers are pure and unit tested. The controller only changes the panel rectangle and its own
 * handles: it never rebuilds host content, sends network traffic or touches the renderer. A host opts in with a
 * stable layout id and calls attach() after rendering a view that uses the layout, detach() for any other view.
 * Without a saved layout the host's CSS rectangle is left exactly as it was.
 */
export const PANEL_LAYOUT_VERSION = 1
export const PANEL_MIN = { w: 320, h: 220 } as const
export const PANEL_MARGIN = 8
export const PANEL_THRESHOLD = 6
export const PANEL_HANDLE = 44
export type Rect = { x: number; y: number; w: number; h: number }
export type Size = { w: number; h: number }
export type Insets = { top: number; right: number; bottom: number; left: number }
/** w/h are fractions of the available area; x/y are fractions of the free space beside the panel. */
export type NormalLayout = { v: typeof PANEL_LAYOUT_VERSION; x: number; y: number; w: number; h: number }

const finite = (value: number, fallback: number) => Number.isFinite(value) ? value : fallback
const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), Math.max(low, high))

/** Usable area: viewport minus safe-area insets and a margin. Never negative or NaN. */
export function availableArea(view: Rect, insets: Insets, margin = PANEL_MARGIN): Rect {
  const inset = (value: number) => Math.max(0, finite(value, 0))
  const left = inset(insets.left) + margin, top = inset(insets.top) + margin
  return {
    x: finite(view.x, 0) + left, y: finite(view.y, 0) + top,
    w: Math.max(0, finite(view.w, 0) - left - inset(insets.right) - margin),
    h: Math.max(0, finite(view.h, 0) - top - inset(insets.bottom) - margin)
  }
}
/** Effective minimum: min(target, available). */
export function minimumSize(area: Rect, min: Size = PANEL_MIN): Size {
  return { w: Math.min(min.w, area.w), h: Math.min(min.h, area.h) }
}
/** Keeps a rectangle inside the area and between the effective minimum and the whole area. */
export function clampRect(rect: Rect, area: Rect, min: Size = PANEL_MIN): Rect {
  const least = minimumSize(area, min)
  const w = clamp(finite(rect.w, area.w), least.w, area.w), h = clamp(finite(rect.h, area.h), least.h, area.h)
  return { x: clamp(finite(rect.x, area.x), area.x, area.x + area.w - w), y: clamp(finite(rect.y, area.y), area.y, area.y + area.h - h), w, h }
}
export function moveRect(start: Rect, dx: number, dy: number, area: Rect, min: Size = PANEL_MIN): Rect {
  return clampRect({ ...start, x: start.x + finite(dx, 0), y: start.y + finite(dy, 0) }, area, min)
}
/** Bottom-right resize: the top-left corner stays anchored unless the area itself forces it inward. */
export function resizeRect(start: Rect, dx: number, dy: number, area: Rect, min: Size = PANEL_MIN): Rect {
  const anchored = clampRect(start, area, min), least = minimumSize(area, min)
  const w = clamp(anchored.w + finite(dx, 0), least.w, area.x + area.w - anchored.x)
  const h = clamp(anchored.h + finite(dy, 0), least.h, area.y + area.h - anchored.y)
  return { x: anchored.x, y: anchored.y, w, h }
}
export function normalizeRect(rect: Rect, area: Rect, min: Size = PANEL_MIN): NormalLayout {
  const r = clampRect(rect, area, min), ratio = (value: number, size: number) => size > 0 ? clamp(value / size, 0, 1) : 0
  return { v: PANEL_LAYOUT_VERSION, x: ratio(r.x - area.x, area.w - r.w), y: ratio(r.y - area.y, area.h - r.h), w: ratio(r.w, area.w) || 1, h: ratio(r.h, area.h) || 1 }
}
export function denormalizeRect(layout: NormalLayout, area: Rect, min: Size = PANEL_MIN): Rect {
  const least = minimumSize(area, min)
  const w = clamp(layout.w * area.w, least.w, area.w), h = clamp(layout.h * area.h, least.h, area.h)
  return clampRect({ x: area.x + layout.x * (area.w - w), y: area.y + layout.y * (area.h - h), w, h }, area, min)
}
/** Accepts a stored JSON string or object; anything old, partial or out of range falls back to undefined. */
export function parseLayout(raw: unknown): NormalLayout | undefined {
  let value = raw
  if (typeof value === 'string') { try { value = JSON.parse(value) } catch { return undefined } }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  const record = value as Record<string, unknown>
  if (record.v !== PANEL_LAYOUT_VERSION) return undefined
  const fields = ['x', 'y', 'w', 'h'] as const
  if (!fields.every(key => typeof record[key] === 'number' && Number.isFinite(record[key]))) return undefined
  const { x, y, w, h } = record as Record<typeof fields[number], number>
  if (x < 0 || x > 1 || y < 0 || y > 1 || w <= 0 || w > 1 || h <= 0 || h > 1) return undefined
  return { v: PANEL_LAYOUT_VERSION, x, y, w, h }
}

export interface LayoutStore { load(): NormalLayout | undefined; save(layout: NormalLayout): void; clear(): void; readonly mode: 'local' | 'memory' }
/** localStorage with an in-memory fallback. With persist=false (capture/test mode) nothing reaches the disk. */
export function layoutStore(key: string, persist: boolean, storage: () => Storage | undefined = () => globalThis.localStorage): LayoutStore {
  let memory: NormalLayout | undefined, mode: 'local' | 'memory' = persist ? 'local' : 'memory'
  const disk = () => { if (mode !== 'local') return undefined; try { return storage() } catch { mode = 'memory'; return undefined } }
  return {
    get mode() { return mode },
    load() {
      const target = disk()
      if (target) {
        try { const raw = target.getItem(key); memory = raw === null ? undefined : parseLayout(raw) } catch { mode = 'memory' }
      }
      return memory
    },
    save(layout) {
      memory = parseLayout(layout)
      const target = disk()
      if (target && memory) try { target.setItem(key, JSON.stringify(memory)) } catch { mode = 'memory' }
    },
    clear() {
      memory = undefined
      const target = disk()
      if (target) try { target.removeItem(key) } catch { mode = 'memory' }
    }
  }
}

type Gesture = { dialog: HTMLDialogElement; pointerId: number; kind: 'move' | 'resize'; x: number; y: number; start: Rect; area: Rect; moved: boolean; live: Rect }
type Handles = { grip: HTMLButtonElement; reset: HTMLButtonElement; resize: HTMLButtonElement }
const RECT_STYLES = ['left', 'top', 'right', 'bottom', 'width', 'height', 'margin', 'max-width', 'max-height', 'min-width', 'min-height'] as const
const INTERACTIVE = 'button,a,input,select,textarea,label,summary,output,[contenteditable],[tabindex]'

export class PanelLayout {
  private layout: NormalLayout | undefined
  private readonly handles = new Map<HTMLDialogElement, Handles>()
  private readonly attached = new Set<HTMLDialogElement>()
  private readonly bound = new WeakSet<HTMLDialogElement>()
  private gesture: Gesture | undefined
  private frame = 0
  private suppressClick = false
  private global?: AbortController
  private probe?: HTMLElement
  private observer?: ResizeObserver
  constructor(readonly id: string, private store: LayoutStore, private min: Size = PANEL_MIN) {
    this.layout = store.load()
  }
  /** True while a saved (non-default) layout is applied. */
  get custom() { return Boolean(this.layout) }
  active(dialog: HTMLDialogElement) { return this.attached.has(dialog) }

  attach(dialog: HTMLDialogElement) {
    this.bind(dialog)
    this.listen()
    this.attached.add(dialog)
    this.observer?.observe(dialog)
    dialog.classList.add('panel-layout')
    dialog.dataset.panelLayout = this.id
    const handles = this.handlesFor(dialog)
    const header = dialog.querySelector<HTMLElement>(':scope > .dialog-head')
    if (header) {
      if (handles.grip.parentElement !== header) header.prepend(handles.grip)
      const close = [...header.querySelectorAll<HTMLElement>(':scope > button')].filter(b => !b.dataset.panelLayoutControl).at(-1)
      if (handles.reset.parentElement !== header || handles.reset.nextElementSibling !== close) header.insertBefore(handles.reset, close ?? null)
    }
    if (handles.resize.parentElement !== dialog || dialog.lastElementChild !== handles.resize) dialog.append(handles.resize)
    this.apply(dialog)
  }
  detach(dialog: HTMLDialogElement) {
    if (this.gesture?.dialog === dialog) this.cancel()
    this.attached.delete(dialog)
    this.observer?.unobserve(dialog)
    dialog.classList.remove('panel-layout')
    delete dialog.dataset.panelLayout
    delete dialog.dataset.panelRect
    for (const property of RECT_STYLES) dialog.style.removeProperty(property)
    const handles = this.handles.get(dialog)
    if (handles) for (const element of Object.values(handles)) element.remove()
    if (!this.attached.size) { this.global?.abort(); this.global = undefined; this.observer?.disconnect(); this.observer = undefined; cancelAnimationFrame(this.frame); this.frame = 0 }
  }
  /** "Varsayılana dön": forget only this layout and return to the host's own CSS rectangle. */
  reset() {
    this.cancel()
    this.layout = undefined
    this.store.clear()
    for (const dialog of this.attached) this.apply(dialog)
  }
  dispose() {
    for (const dialog of [...this.attached]) this.detach(dialog)
    this.probe?.remove(); this.probe = undefined
  }

  /** Current usable area in CSS px (visual viewport, safe-area insets and margin). */
  area(): Rect {
    const vv = window.visualViewport
    const view = vv ? { x: vv.offsetLeft, y: vv.offsetTop, w: vv.width, h: vv.height } : { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight }
    return availableArea(view, this.insets())
  }
  private insets(): Insets {
    if (!this.probe) {
      this.probe = document.createElement('div')
      this.probe.className = 'panel-layout-probe'
      this.probe.setAttribute('aria-hidden', 'true')
      document.body.append(this.probe)
    }
    const style = getComputedStyle(this.probe), px = (value: string) => parseFloat(value) || 0
    return { top: px(style.paddingTop), right: px(style.paddingRight), bottom: px(style.paddingBottom), left: px(style.paddingLeft) }
  }
  private rectFor(dialog: HTMLDialogElement): Rect | undefined {
    if (this.gesture?.dialog === dialog && this.gesture.moved) return this.gesture.live
    return this.layout ? denormalizeRect(this.layout, this.area(), this.min) : undefined
  }
  private apply(dialog: HTMLDialogElement) {
    const rect = this.attached.has(dialog) && dialog.open ? this.rectFor(dialog) : undefined
    if (rect) {
      const px = (value: number) => Math.round(value * 100) / 100 + 'px'
      const style = dialog.style
      style.setProperty('margin', '0'); style.setProperty('right', 'auto'); style.setProperty('bottom', 'auto')
      style.setProperty('min-width', '0'); style.setProperty('min-height', '0')
      style.setProperty('max-width', 'none'); style.setProperty('max-height', 'none')
      style.setProperty('left', px(rect.x)); style.setProperty('top', px(rect.y))
      style.setProperty('width', px(rect.w)); style.setProperty('height', px(rect.h))
      dialog.dataset.panelRect = 'custom'
    } else {
      for (const property of RECT_STYLES) dialog.style.removeProperty(property)
      delete dialog.dataset.panelRect
    }
    this.placeHandles(dialog)
  }
  private placeHandles(dialog: HTMLDialogElement) {
    const handles = this.handles.get(dialog)
    if (!handles) return
    handles.reset.disabled = !this.layout
    if (!dialog.open) return
    const box = dialog.getBoundingClientRect(), offset = PANEL_HANDLE - PANEL_MARGIN
    handles.resize.style.left = box.right - offset + 'px'
    handles.resize.style.top = box.bottom - offset + 'px'
  }
  private schedule() {
    if (this.frame) return
    this.frame = requestAnimationFrame(() => { this.frame = 0; for (const dialog of this.attached) this.apply(dialog) })
  }
  private reflow = () => { this.cancel(); this.schedule() }
  private listen() {
    if (this.global) return
    this.global = new AbortController()
    const { signal } = this.global
    window.addEventListener('resize', this.reflow, { signal })
    window.visualViewport?.addEventListener('resize', this.reflow, { signal })
    window.addEventListener('orientationchange', this.reflow, { signal })
    document.addEventListener('fullscreenchange', this.reflow, { signal })
    window.addEventListener('blur', () => this.cancel(), { signal })
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.cancel() }, { signal })
    if (typeof ResizeObserver === 'function') this.observer = new ResizeObserver(() => { for (const dialog of this.attached) this.placeHandles(dialog) })
  }
  private handlesFor(dialog: HTMLDialogElement): Handles {
    let handles = this.handles.get(dialog)
    if (handles) return handles
    const make = (kind: string, label: string, text: string) => {
      const element = document.createElement('button')
      element.type = 'button'
      element.className = 'panel-' + kind
      element.dataset.panelLayoutControl = kind
      element.setAttribute('aria-label', label)
      element.title = label
      element.textContent = text
      return element
    }
    handles = {
      grip: make('grip', 'Paneli taşı (ok tuşları)', '⠿'),
      reset: make('reset', 'Panel yerleşimini varsayılana döndür', 'Varsayılana dön'),
      resize: make('resize', 'Panel boyutunu değiştir (ok tuşları)', '')
    }
    this.handles.set(dialog, handles)
    return handles
  }
  /** Delegated listeners: bound once per dialog, inert while that dialog shows another view. */
  private bind(dialog: HTMLDialogElement) {
    if (this.bound.has(dialog)) return
    this.bound.add(dialog)
    dialog.addEventListener('pointerdown', event => this.down(dialog, event))
    dialog.addEventListener('pointermove', event => this.move(event))
    dialog.addEventListener('pointerup', event => this.up(event))
    dialog.addEventListener('pointercancel', event => { if (event.pointerId === this.gesture?.pointerId) this.cancel() })
    dialog.addEventListener('lostpointercapture', event => { if (event.pointerId === this.gesture?.pointerId) this.cancel() })
    dialog.addEventListener('close', () => { if (this.gesture?.dialog === dialog) this.cancel() })
    dialog.addEventListener('click', event => {
      if (this.suppressClick) { this.suppressClick = false; event.preventDefault(); event.stopImmediatePropagation(); return }
      if ((event.target as HTMLElement).closest?.('[data-panel-layout-control=reset]') && this.attached.has(dialog)) this.reset()
    }, { capture: true })
    dialog.addEventListener('keydown', event => this.key(dialog, event))
  }
  private down(dialog: HTMLDialogElement, event: PointerEvent) {
    if (!this.attached.has(dialog) || this.gesture || !event.isPrimary || !dialog.open) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const target = event.target as HTMLElement
    const control = target.closest<HTMLElement>('[data-panel-layout-control]')?.dataset.panelLayoutControl
    let kind: Gesture['kind'] | undefined
    if (control === 'resize') kind = 'resize'
    else if (control === 'grip') kind = 'move'
    else if (!control && target.closest('.dialog-head')?.parentElement === dialog && !target.closest(INTERACTIVE)) kind = 'move'
    if (!kind) return
    this.suppressClick = false
    const box = dialog.getBoundingClientRect(), area = this.area()
    const start = clampRect({ x: box.left, y: box.top, w: box.width, h: box.height }, area, this.min)
    this.gesture = { dialog, pointerId: event.pointerId, kind, x: event.clientX, y: event.clientY, start, area, moved: false, live: start }
    try { dialog.setPointerCapture(event.pointerId) } catch { /* pointer already gone: the next event cancels */ }
    if (control) event.preventDefault()
  }
  private move(event: PointerEvent) {
    const gesture = this.gesture
    if (!gesture || event.pointerId !== gesture.pointerId) return
    const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y
    if (!gesture.moved && Math.hypot(dx, dy) < PANEL_THRESHOLD) return
    gesture.moved = true
    gesture.live = (gesture.kind === 'move' ? moveRect : resizeRect)(gesture.start, dx, dy, gesture.area, this.min)
    event.preventDefault()
    this.schedule()
  }
  private up(event: PointerEvent) {
    const gesture = this.gesture
    if (!gesture || event.pointerId !== gesture.pointerId) return
    this.gesture = undefined
    if (gesture.dialog.hasPointerCapture?.(event.pointerId)) gesture.dialog.releasePointerCapture(event.pointerId)
    if (!gesture.moved) return
    this.suppressClick = true
    setTimeout(() => { this.suppressClick = false }, 0)
    this.commit(gesture.live, gesture.area)
  }
  private commit(rect: Rect, area: Rect) {
    this.layout = normalizeRect(rect, area, this.min)
    this.store.save(this.layout)
    cancelAnimationFrame(this.frame); this.frame = 0
    for (const dialog of this.attached) this.apply(dialog)
  }
  /** Ends an unfinished gesture without saving and returns to the last committed rectangle. */
  private cancel() {
    const gesture = this.gesture
    if (!gesture) return
    this.gesture = undefined
    try { if (gesture.dialog.hasPointerCapture?.(gesture.pointerId)) gesture.dialog.releasePointerCapture(gesture.pointerId) } catch { /* already released */ }
    if (gesture.moved) this.apply(gesture.dialog)
  }
  private key(dialog: HTMLDialogElement, event: KeyboardEvent) {
    const control = (event.target as HTMLElement).dataset?.panelLayoutControl
    if (!this.attached.has(dialog) || (control !== 'grip' && control !== 'resize')) return
    const step = event.shiftKey ? 40 : 10
    const delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key]
    if (!delta || this.gesture) return
    event.preventDefault()
    event.stopPropagation()
    const box = dialog.getBoundingClientRect(), area = this.area()
    const start = clampRect({ x: box.left, y: box.top, w: box.width, h: box.height }, area, this.min)
    this.commit((control === 'grip' ? moveRect : resizeRect)(start, delta[0], delta[1], area, this.min), area)
  }
}

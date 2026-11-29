import type { Command, DrawInput, Technique } from '../../shared/combat/simulation.js'

import { cameraRelative } from './direction.js'

type Pulse = 'light' | 'heavy' | 'dodge' | 'parry' | 'lock' | 'interact' | Technique
export class Controls {
  cameraKey = 'KeyV'
  deadzone = .12
  private abort = new AbortController()
  private keys = new Set<string>()
  private pulses = new Set<Pulse>()
  private move: { id: number; x: number; y: number; travel: number } | undefined
  private camera: { id: number; x: number; y: number } | undefined
  private bow?: number
  private bowEdge?: DrawInput
  private block = new Set<number>()
  private held = new Map<number, { kind: 'attack' | 'block'; since: number; timer?: number; fired: boolean }>()
  private analog = { x: 0, y: 0 }
  constructor(canvas: HTMLElement, joystick: HTMLElement, buttons: HTMLElement, look: (x: number, y: number) => void, presentation: (action: 'camera' | 'fullscreen') => void, allowed: () => boolean, bowEquipped: () => boolean = () => false) {
    const { signal } = this.abort
    const knob = joystick.querySelector<HTMLElement>('span')!
    const map: Record<string, Pulse> = { Space: 'dodge', KeyQ: 'lock', KeyE: 'interact', KeyF: 'heavy', KeyR: 'parry', KeyG: 'class', KeyB: 'race', KeyZ:'primary', KeyX:'secondary' }
    window.addEventListener('keydown', e => {
      if (e.target instanceof HTMLElement && (e.target.closest('select, input, dialog') || (e.code === 'Space' && e.target.closest('button')))) return
      if (!allowed()) return
      if (e.code === this.cameraKey || e.code === 'KeyU') {
        e.preventDefault()
        if (!e.repeat) presentation(e.code === 'KeyU' ? 'fullscreen' : 'camera')
        return
      }
      if (map[e.code] || ['KeyW','KeyA','KeyS','KeyD','KeyC','ShiftLeft','ShiftRight'].includes(e.code)) e.preventDefault()
      this.keys.add(e.code)
      if (!e.repeat && map[e.code]) this.pulses.add(map[e.code])
    }, { signal })
    window.addEventListener('keyup', e => this.keys.delete(e.code), { signal })
    window.addEventListener('blur', () => this.clear(), { signal })
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.clear() }, { signal })
    this.knob = knob
    canvas.addEventListener('contextmenu', e => e.preventDefault(), { signal })
    canvas.addEventListener('pointerdown', e => {
      if (!allowed()) return
      if (e.pointerType === 'mouse') {
        if (e.button === 0 && bowEquipped()) {
          this.bow=e.pointerId
          this.bowEdge=undefined
        } else if (e.button === 0) this.pulses.add(e.shiftKey ? 'heavy' : 'light')
        if (e.button === 2) this.block.add(e.pointerId)
        return
      }
      if (!this.camera) {
        this.camera = { id: e.pointerId, x: e.clientX, y: e.clientY }
        canvas.setPointerCapture(e.pointerId)
      }
    }, { signal })
    window.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse' && (e.target === canvas || document.pointerLockElement === canvas)) look(e.movementX, e.movementY)
      if (this.camera?.id === e.pointerId) {
        look(e.clientX - this.camera.x, e.clientY - this.camera.y)
        this.camera.x = e.clientX; this.camera.y = e.clientY
      }
      if (this.move?.id === e.pointerId) {
        const x = e.clientX - this.move.x, y = e.clientY - this.move.y
        const scale = Math.max(this.move.travel, Math.hypot(x, y))
        this.analog = { x: x / scale, y: y / scale }
        knob.style.transform = 'translate(' + (this.analog.x * this.move.travel * .71) + 'px,' + (this.analog.y * this.move.travel * .71) + 'px)'
      }
    }, { signal })
    joystick.addEventListener('pointerdown', e => {
      if (!allowed() || this.move) return
      e.preventDefault()
      this.move = { id: e.pointerId, x: e.clientX, y: e.clientY, travel: joystick.clientWidth * .45 }
      joystick.setPointerCapture(e.pointerId)
    }, { signal })
    for (const btn of buttons.querySelectorAll<HTMLButtonElement>('button')) {
      btn.addEventListener('pointerdown', e => {
        if (!allowed()) return
        e.preventDefault()
        btn.setPointerCapture(e.pointerId)
        const action = btn.dataset.control
        if (action === 'camera') presentation('camera')
        if (action === 'attack' && bowEquipped()) {
          if(this.bow===undefined){this.bow=e.pointerId;this.bowEdge=undefined}
        } else if (action === 'attack') {
          const held = { kind: 'attack' as const, since: performance.now(), fired: false, timer: window.setTimeout(() => {
            held.fired = true
            this.pulses.add('heavy')
          }, 320) }
          this.held.set(e.pointerId, held)
        } else if (action === 'block') {
          this.block.add(e.pointerId)
          this.held.set(e.pointerId, { kind: 'block', since: performance.now(), fired: false })
        } else if (action === 'dodge' || action === 'lock' || action === 'interact') this.pulses.add(action)
      }, { signal })
    }
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) window.addEventListener(event, e => {
      if (this.move?.id === e.pointerId) {
        this.move = undefined; this.analog = { x: 0, y: 0 }; knob.style.transform = ''
      }
      if (this.camera?.id === e.pointerId) this.camera = undefined
      if(this.bow===e.pointerId){
        this.bow=undefined
        this.bowEdge=event==='pointerup'?'release':'cancel'
      }
      const held = this.held.get(e.pointerId)
      if (held) {
        window.clearTimeout(held.timer)
        this.held.delete(e.pointerId)
        if (event === 'pointerup' && held.kind === 'attack' && !held.fired) {
          this.pulses.add(performance.now() - held.since >= 320 ? 'heavy' : 'light')
        }
        if (event === 'pointerup' && held.kind === 'block' && performance.now() - held.since < 190) this.pulses.add('parry')
      }
      if (e.pointerType !== 'mouse' || e.buttons === 0 || (e.buttons & 2) === 0) this.block.delete(e.pointerId)
    }, { signal, capture: true })
  }
  private knob?: HTMLElement
  clear() {
    this.keys.clear()
    this.pulses.clear()
    this.block.clear()
    this.bow=this.bowEdge=undefined
    this.move = this.camera = undefined
    this.analog = { x: 0, y: 0 }
    if (this.knob) this.knob.style.transform = ''
    for (const held of this.held.values()) window.clearTimeout(held.timer)
    this.held.clear()
  }
  queueTechnique(which: Technique) { this.pulses.add(which) }
  takeLock() { return this.pulses.delete('lock') }
  sample(viewYaw: number) {
    const pressed = (key: string) => Number(this.keys.has(key))
    const magnitude = Math.hypot(this.analog.x, this.analog.y)
    const scale = magnitude > this.deadzone ? (magnitude - this.deadzone) / ((1 - this.deadzone) * magnitude) : 0
    const x = pressed('KeyD') - pressed('KeyA') + this.analog.x * scale
    const z = pressed('KeyW') - pressed('KeyS') - this.analog.y * scale
    const block = this.block.size > 0
    const command: Command = {
      ...cameraRelative({ x, z }, viewYaw),
      walk: this.keys.has('KeyC'),
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'), block,
      dodge: this.pulses.delete('dodge'), parry: this.pulses.delete('parry'),
      interact: this.pulses.delete('interact'),
      draw: this.bow===undefined?this.bowEdge:'hold'
    }
    this.bowEdge=undefined
    for (const technique of ['class','race','primary','secondary'] as const) {
      if(this.pulses.delete(technique)&&!command.technique) command.technique=technique
    }
    const heavy =  this.pulses.delete('heavy'), light = this.pulses.delete('light')
    if (heavy || light) command.attack = heavy ? 'heavy' : 'light'
    return command
  }
  dispose() {
    for (const held of this.held.values()) window.clearTimeout(held.timer)
    this.abort.abort()
  }
}

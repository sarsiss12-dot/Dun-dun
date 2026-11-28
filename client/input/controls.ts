import type { Command } from '../../shared/combat/simulation.js'

type Pulse = 'light' | 'heavy' | 'dodge' | 'parry' | 'lock' | 'interact'
export class Controls {
  private abort = new AbortController()
  private keys = new Set<string>()
  private pulses = new Set<Pulse>()
  private move: { id: number; x: number; y: number } | undefined
  private camera: { id: number; x: number; y: number } | undefined
  private block = new Set<number>()
  private analog = { x: 0, y: 0 }
  constructor(canvas: HTMLElement, joystick: HTMLElement, buttons: HTMLElement, look: (x: number, y: number) => void) {
    const { signal } = this.abort
    const knob = joystick.querySelector<HTMLElement>('span')!
    const map: Record<string, Pulse> = { Space: 'dodge', KeyQ: 'lock', KeyE: 'interact', KeyF: 'heavy', KeyR: 'parry' }
    window.addEventListener('keydown', e => {
      if (e.target instanceof HTMLElement && (e.target.closest('select, input, dialog') || (e.code === 'Space' && e.target.closest('button')))) return
      if (map[e.code] || ['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight'].includes(e.code)) e.preventDefault()
      this.keys.add(e.code)
      if (!e.repeat && map[e.code]) this.pulses.add(map[e.code])
    }, { signal })
    window.addEventListener('keyup', e => this.keys.delete(e.code), { signal })
    window.addEventListener('blur', () => {
      this.keys.clear(); this.pulses.clear(); this.block.clear()
      this.move = this.camera = undefined
      this.analog = { x: 0, y: 0 }
      knob.style.transform = ''
    }, { signal })
    canvas.addEventListener('contextmenu', e => e.preventDefault(), { signal })
    canvas.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') {
        if (e.button === 0) this.pulses.add(e.shiftKey ? 'heavy' : 'light')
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
        const scale = Math.max(38, Math.hypot(x, y))
        this.analog = { x: x / scale, y: y / scale }
        knob.style.transform = 'translate(' + (this.analog.x * 25) + 'px,' + (this.analog.y * 25) + 'px)'
      }
    }, { signal })
    joystick.addEventListener('pointerdown', e => {
      if (this.move) return
      e.preventDefault()
      this.move = { id: e.pointerId, x: e.clientX, y: e.clientY }
      joystick.setPointerCapture(e.pointerId)
    }, { signal })
    for (const btn of buttons.querySelectorAll<HTMLButtonElement>('button')) {
      btn.addEventListener('pointerdown', e => {
        e.preventDefault()
        btn.setPointerCapture(e.pointerId)
        const action = btn.dataset.action
        if (action === 'block') this.block.add(e.pointerId)
        else this.pulses.add(action as Pulse)
      }, { signal })
    }
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) window.addEventListener(event, e => {
      if (this.move?.id === e.pointerId) {
        this.move = undefined; this.analog = { x: 0, y: 0 }; knob.style.transform = ''
      }
      if (this.camera?.id === e.pointerId) this.camera = undefined
      if (e.pointerType !== 'mouse' || e.buttons === 0 || (e.buttons & 2) === 0) this.block.delete(e.pointerId)
    }, { signal, capture: true })
  }
  sample(yaw: number, aim?: number) {
    const pressed = (key: string) => Number(this.keys.has(key))
    const x = pressed('KeyD') - pressed('KeyA') + this.analog.x
    const z = pressed('KeyW') - pressed('KeyS') - this.analog.y
    const block = this.block.size > 0
    const command: Command = {
      x: -x * Math.cos(yaw) + z * Math.sin(yaw), z: x * Math.sin(yaw) + z * Math.cos(yaw),
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'), block,
      dodge: this.pulses.delete('dodge'), parry: this.pulses.delete('parry'),
      interact: this.pulses.delete('interact'), aim: aim ?? (block ? yaw : undefined)
    }
    const heavy = this.pulses.delete('heavy'), light = this.pulses.delete('light')
    if (heavy || light) { command.attack = heavy ? 'heavy' : 'light'; command.aim ??= yaw }
    return { command, lock: this.pulses.delete('lock') }
  }
  dispose() { this.abort.abort() }
}

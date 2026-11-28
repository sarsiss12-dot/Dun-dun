import type { CombatEvent } from '../../shared/combat/simulation.js'
import { seededRandom } from '../../shared/world/random.js'

export class LabAudio {
  private ctx?: AudioContext
  private master?: GainNode
  private noise?: AudioBuffer
  private fire?: AudioBufferSourceNode
  enabled = true
  async start() {
    if (!this.ctx) {
      const ctx = this.ctx = new AudioContext()
      this.master = ctx.createGain()
      this.master.gain.value = this.enabled ? .47 : 0
      this.master.connect(ctx.destination)
      this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
      const output = this.noise.getChannelData(0)
      const random = seededRandom(54317)
      for (let i = 0; i < output.length; i++) output[i] = random() * 2 - 1
      this.fire = ctx.createBufferSource()
      this.fire.buffer = this.noise
      this.fire.loop = true
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 420
      const gain = ctx.createGain()
      gain.gain.value = .043
      this.fire.connect(filter).connect(gain).connect(this.master)
      this.fire.start()
    }
    await this.ctx.resume()
  }
  play(event: CombatEvent, distance: number) {
    if (event.type === 'bossAlive' || !this.ctx || !this.master || !this.noise || !this.enabled || distance > 17) return
    const c = this.ctx, now = c.currentTime
    const sound = {
      spell: [1380, 410, .35, .16], swing: [910, 252, .19, .20], blood: [190, 65, .15, .43], bone: [1160, 345, .18, .39],
      block: [2370, 680, .31, .26], parry: [3280, 1470, .42, .39], break: [770, 147, .38, .49],
      door: [420, 115, .24, .18], key: [2450, 1430, .24, .17], chest: [550, 160, .31, .21], exit: [710, 390, .6, .15],
      item: [1910, 1005, .29, .19], bagfull: [410, 120, .16, .08],
      loot: [2210, 1105, .3, .18], step: [192, 80, .095, .13], death: [295, 62, .31, .19]
    }[event.type]
    const [pitch, end, time, volume] = sound
    const gain = c.createGain()
    gain.gain.setValueAtTime(.001, now)
    gain.gain.exponentialRampToValueAtTime(Math.max(.004, volume / (1 + distance * .32)), now + .008)
    gain.gain.exponentialRampToValueAtTime(.001, now + time)
    gain.connect(this.master)
    const filter = c.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(pitch, now)
    filter.frequency.exponentialRampToValueAtTime(end, now + time)
    filter.Q.value = event.type === 'swing' ? .7 : 2.3
    const noise = c.createBufferSource()
    noise.buffer = this.noise
    noise.connect(filter).connect(gain)
    noise.start(now, (c.currentTime * .37) % 2)
    noise.stop(now + time)
    if (event.type === 'parry' || event.type === 'block' || event.type === 'loot') {
      const tone = c.createOscillator()
      const softer = c.createGain()
      softer.gain.value = .19
      tone.type = 'triangle'
      tone.frequency.setValueAtTime(pitch * .41, now)
      tone.frequency.exponentialRampToValueAtTime(pitch * .36, now + time)
      tone.connect(softer).connect(gain)
      tone.start()
      tone.stop(now + time)
    }
  }
  toggle(enabled: boolean) {
    this.enabled = enabled
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(enabled ? .47 : 0, this.ctx.currentTime, .05)
  }
  dispose() { this.fire?.stop(); void this.ctx?.close() }
}

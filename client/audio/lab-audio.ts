import { AbyssScore, type Cue } from './score.js'
import type { CombatEvent } from '../../shared/combat/simulation.js'
import { seededRandom } from '../../shared/world/random.js'

const AMBIENCE = {
  ash: { filter:420, noise:.043, bass:39, upper:82, resonance:.014 },
  rot: { filter:240, noise:.065, bass:46, upper:51, resonance:.024 },
  frost: { filter:1080,noise:.042,bass:34,upper:177,resonance:.023 },
  mine: { filter:305,noise:.048,bass:29,upper:91,resonance:.035 },
  scarlet: { filter:470,noise:.052,bass:32,upper:78,resonance:.041 },
  ritual: { filter:660, noise:.016, bass:55, upper:123, resonance:.036 },
  camp: { filter:320, noise:.037, bass:49, upper:98, resonance:.022 }
} as const
type Mix={masterVolume:number;musicVolume:number;ambientVolume:number;effectsVolume:number;uiVolume:number}
export type HitMaterial = 'metal' | 'bone' | 'leather' | 'flesh'
export class LabAudio {
  private ctx?: AudioContext
  private master?: GainNode
  private ambientBus?:GainNode
  private effectsBus?:GainNode
  private uiBus?:GainNode
  private score?:AbyssScore
  private cue:Cue='menu'
  private settings:Mix={masterVolume:1,musicVolume:.5,ambientVolume:1,effectsVolume:1,uiVolume:.5}
  private noise?: AudioBuffer
  private fire?: AudioBufferSourceNode
  private filter?: BiquadFilterNode
  private fireGain?: GainNode
  private resonance?: GainNode
  private tones: OscillatorNode[] = []
  private place: keyof typeof AMBIENCE = 'ash'
  enabled = true
  ambience(place: keyof typeof AMBIENCE) {
    this.place = place
    if(place!=='camp')this.score?.region(place)
    if (!this.ctx || !this.filter || !this.fireGain || !this.resonance) return
    const scene = AMBIENCE[place], now = this.ctx.currentTime
    this.filter.frequency.setTargetAtTime(scene.filter,now,.8)
    this.fireGain.gain.setTargetAtTime(scene.noise,now,.8)
    this.resonance.gain.setTargetAtTime(scene.resonance,now,1.3)
    const frequencies = [scene.bass,scene.upper]
    this.tones.forEach((tone,i)=>tone.frequency.setTargetAtTime(frequencies[i],now,1.1))
  }
  async start() {
    if (!this.ctx) {
      const ctx = this.ctx = new AudioContext()
      this.master = ctx.createGain()
      this.master.gain.value = this.enabled ? .47*this.settings.masterVolume : 0
      this.master.connect(ctx.destination)
      this.ambientBus=ctx.createGain()
      this.effectsBus=ctx.createGain()
      this.uiBus=ctx.createGain()
      for(const bus of [this.ambientBus,this.effectsBus,this.uiBus])bus.connect(this.master)
      this.score=new AbyssScore(ctx,this.master)
      this.score.scene(this.cue)
      this.mix(this.settings)
      this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
      const output = this.noise.getChannelData(0)
      const random = seededRandom(54317)
      for (let i = 0; i < output.length; i++) output[i] = random() * 2 - 1
      this.fire = ctx.createBufferSource()
      this.fire.buffer = this.noise
      this.fire.loop = true
      const filter = this.filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 420
      const gain = this.fireGain = ctx.createGain()
      gain.gain.value = .043
      this.fire.connect(filter).connect(gain).connect(this.ambientBus)
      this.fire.start()
      this.resonance = ctx.createGain()
      this.resonance.gain.value = 0
      this.resonance.connect(this.ambientBus)
      for (const wave of ['sine','triangle'] as const) {
        const tone = ctx.createOscillator()
        tone.type = wave
        tone.frequency.value = wave === 'sine' ? 39 : 82
        tone.connect(this.resonance)
        tone.start()
        this.tones.push(tone)
      }
      this.ambience(this.place)
    }
    await this.ctx.resume()
  }
  play(event: CombatEvent, distance: number, material?: HitMaterial) {
    if (event.type === 'bossAlive' || !this.ctx || !this.master || !this.noise || !this.enabled || distance > 17) return
    const c = this.ctx, now = c.currentTime
    const sound = {
      'boss-phase':[125,57,.69,.24], omen:[96,44,1.1,.3], summon:[181,366,.62,.24], sever:[310,97,.24,.23], revive:[493,263,.47,.15], regenerate:[972,607,.33,.15], forceDoor:[702,108,.29,.24],
      fieldRepair:[1100,627,.23,.13], ammo: [1720, 560, .135, .14], disarm: [1350, 770, .19, .12], spell: [1380, 410, .35, .16], swing: [910, 252, .19, .20], blood: [190, 65, .15, .43], bone: [1160, 345, .18, .39],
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
    gain.connect(this.effectsBus??this.master)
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
    if (material && (event.type === 'blood' || event.type === 'bone' || event.type === 'block')) this.impact(material, now, volume / (1 + distance * .32))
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
  /** Alpha.12 material layer under a hit (procedural, cosmetic): metal rings, bone clicks, leather and flesh thud. */
  private impact(material: HitMaterial, now: number, level: number) {
    const c = this.ctx!
    const [type, from, to, time, partial] = ({ metal: ['triangle', 2350, 1880, .32, 2.76], bone: ['square', 1650, 900, .07, 1.5],
      leather: ['sine', 150, 74, .14, 0], flesh: ['sine', 104, 52, .17, 0] } as const)[material]
    for (const ratio of partial ? [1, partial] : [1]) {
      const tone = c.createOscillator(), level2 = c.createGain()
      tone.type = type
      tone.frequency.setValueAtTime(from * ratio, now)
      tone.frequency.exponentialRampToValueAtTime(to * ratio, now + time)
      level2.gain.setValueAtTime(Math.max(.002, level * (ratio === 1 ? .55 : .22) * (material === 'bone' ? .5 : 1)), now)
      level2.gain.exponentialRampToValueAtTime(.001, now + time)
      tone.connect(level2).connect(this.effectsBus ?? this.master!)
      tone.start(now)
      tone.stop(now + time + .02)
    }
  }
  scene(cue:Cue) {
    if(cue===this.cue)return
    this.cue=cue
    this.score?.scene(cue)
  }
  mix(settings:Mix) {
    this.settings=settings
    if(!this.ctx)return
    this.score?.volume(settings.musicVolume*.7)
    const t=this.ctx.currentTime
    this.ambientBus?.gain.setTargetAtTime(settings.ambientVolume,t,.11)
    this.effectsBus?.gain.setTargetAtTime(settings.effectsVolume,t,.11)
    this.uiBus?.gain.setTargetAtTime(settings.uiVolume,t,.11)
  }
  ui() {
    if(!this.ctx||!this.uiBus||!this.enabled||this.settings.uiVolume===0)return
    const ctx=this.ctx,t=ctx.currentTime,osc=ctx.createOscillator(),gain=ctx.createGain()
    osc.type='sine'
    osc.frequency.setValueAtTime(210,t)
    osc.frequency.exponentialRampToValueAtTime(406,t+.07)
    gain.gain.setValueAtTime(.055,t)
    gain.gain.exponentialRampToValueAtTime(.001,t+.08)
    osc.connect(gain).connect(this.uiBus)
    osc.start()
    osc.stop(t+.08)
  }
  toggle(enabled:boolean) {
    this.enabled = enabled
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(enabled ? .47*this.settings.masterVolume : 0, this.ctx.currentTime, .05)
  }
  dispose() {
    this.score?.dispose()
    this.fire?.stop()
    for (const tone of this.tones) tone.stop()
    void this.ctx?.close()
  }
}

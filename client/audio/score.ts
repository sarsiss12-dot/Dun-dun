import type { Biome } from '../../shared/world/dungeon-options.js'
export type Cue='menu'|'camp'|'explore'|'combat'|'boss'|'success'|'failure'

const PHRASES:Record<Cue,readonly number[]> = {
  menu:[38,38,41,36], camp:[36,43,39,43], explore:[38,45,40,39],
  combat:[38,38,41,37], boss:[34,40,35,31], success:[38,43,45,50], failure:[40,39,35,33]
}
const BIOME_PHRASES:Record<Biome,readonly number[]> = {
  ash:[38,45,40,39], rot:[34,41,37,32], ritual:[40,46,39,43],
  frost:[45,52,47,40], mine:[31,31,38,34], scarlet:[35,41,38,30]
}
const frequency=(note:number)=>440*2**((note-69)/12)

/** A small oscillator score whose layers stay alive while the encounter changes. */
export class AbyssScore {
  private readonly output:GainNode
  private readonly tension:GainNode
  private readonly pulse:GainNode
  private readonly low:OscillatorNode
  private readonly lead:OscillatorNode
  private readonly drum:OscillatorNode
  private readonly timer:number
  private cue:Cue='menu'
  private biome:Biome='ash'
  private bar=0

  constructor(private readonly audio:AudioContext, parent:GainNode){
    this.output=audio.createGain()
    this.output.gain.value=0
    this.output.connect(parent)
    this.tension=audio.createGain()
    this.tension.gain.value=.006
    this.tension.connect(this.output)
    this.pulse=audio.createGain()
    this.pulse.gain.value=.001
    this.pulse.connect(this.output)
    this.low=audio.createOscillator()
    const lowGain=audio.createGain()
    lowGain.gain.value=.13
    this.low.connect(lowGain).connect(this.output)
    this.low.start()
    this.lead=audio.createOscillator()
    this.lead.type='triangle'
    this.lead.connect(this.tension)
    this.lead.start()
    this.drum=audio.createOscillator()
    this.drum.connect(this.pulse)
    this.drum.start()
    this.tick()
    this.timer=window.setInterval(()=>this.tick(),860)
  }
  scene(cue:Cue) {
    if(cue===this.cue)return
    this.cue=cue
    this.bar=0
    this.tick()
  }
  region(biome:Biome) {
    if(biome===this.biome)return
    this.biome=biome
    this.bar=0
    this.tick()
  }
  volume(level:number) {
    this.output.gain.setTargetAtTime(level,this.audio.currentTime,.17)
  }
  private tick(){
    if(this.audio.state==='closed') return
    const t=this.audio.currentTime, beat=this.bar++%4
    const tense=this.cue==='combat'||this.cue==='boss'
    const theme=BIOME_PHRASES[this.biome]
    const note=this.cue==='explore'?theme[beat]:PHRASES[this.cue][beat]+(tense?theme[0]-BIOME_PHRASES.ash[0]:0)
    this.low.frequency.setTargetAtTime(frequency(note),t,.31)
    const interval=this.cue==='boss'?6:this.biome==='frost'?24:this.biome==='mine'?12:19
    this.lead.frequency.setTargetAtTime(frequency(note+interval),t,.22)
    this.tension.gain.setTargetAtTime(tense?.082:this.cue==='success'?.061:.034,t,.44)
    if(tense&&(this.biome!=='rot'||beat%2===0)&&!(this.biome==='frost'&&beat===1)) {
      this.drum.frequency.setTargetAtTime(this.cue==='boss'?38:53,t,.026)
      this.drum.frequency.setTargetAtTime(28,t+.13,.05)
      this.pulse.gain.cancelScheduledValues(t)
      this.pulse.gain.setTargetAtTime(.18,t,.017)
      this.pulse.gain.setTargetAtTime(.001,t+.09,.073)
    }
  }
  dispose(){
    window.clearInterval(this.timer)
    for(const node of [this.low,this.lead,this.drum]){node.stop();node.disconnect()}
    this.output.disconnect()
  }
}

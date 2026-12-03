import * as T from 'three'
import type { CombatEvent } from '../../shared/combat/simulation.js'
import { FLOOR } from '../../shared/world/lab.js'
import { seededRandom } from '../../shared/world/random.js'
import { bloodTexture } from '../assets/grime.js'
import type { Quality } from './quality.js'

const palette = { 'boss-phase':0xb87762,omen:0x9a3b2a,summon:0x859ba7,regenerate:0xbd7eae,revive:0xceba82, spell: 0x8261cb, swing: 0xf9d48f, blood: 0x711a2a, bone: 0xe9ce9e, block: 0xfec47e, parry: 0xacddff, break: 0xc48564, loot: 0xffd378, step: 0x7e756c, death: 0xc2a79a }
const MAX_PARTICLES = 128
const MAX_DECALS = 36
const MAX_LIMBS = 6
interface Particle {
  p: T.Vector3; v: T.Vector3; r: T.Vector3; life: number; duration: number; size: number; color: number; fragment: boolean
}
interface Decal { x: number; y: number; z: number; scale: number; wall: number; spin: number }
export class Effects {
  readonly root = new T.Group()
  private points = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), new T.MeshBasicMaterial(), MAX_PARTICLES)
  private shards = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), new T.MeshStandardMaterial({ roughness: .81 }), MAX_PARTICLES)
  private limbs = new T.InstancedMesh(new T.CapsuleGeometry(.054,.29,3,7),new T.MeshStandardMaterial({color:0x493035,roughness:.92}),MAX_LIMBS)
  private detached = Array.from({length:MAX_LIMBS},()=>({p:new T.Vector3(),v:new T.Vector3(),spin:0,life:0,ground:0,leg:false}))
  private decals: T.InstancedMesh
  private pool: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({
    p: new T.Vector3(), v: new T.Vector3(), r: new T.Vector3(), life: 0, duration: 0, size: 0, color: 0, fragment: false
  }))
  private marks: Decal[] = []
  private dummy = new T.Object3D()
  private color = new T.Color()
  private random = seededRandom(543)
  private trail: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>
  private history: T.Vector3[] = []
  private oldTip = new T.Vector3()
  private tipActive = false
  dungeon = false
  active = 0
  physical = 0
  shake = 0
  hitStop = 0
  constructor() {
    const map = bloodTexture(false)
    this.decals = new T.InstancedMesh(new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), MAX_DECALS)
    for (const object of [this.points, this.shards, this.decals,this.limbs]) { object.count = 0; object.frustumCulled = false }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(6 * 6 * 3), 3).setUsage(T.DynamicDrawUsage))
    this.trail = new T.Mesh(geometry, new T.MeshBasicMaterial({
      color: 0xffd79e, transparent: true, opacity: .5, depthWrite: false,
      side: T.DoubleSide, blending: T.AdditiveBlending
    }))
    this.trail.frustumCulled = false
    this.trail.visible = false
    this.root.add(this.points, this.shards, this.decals,this.limbs, this.trail)
  }

  reset() {
    this.pool.forEach(p => { p.life = 0 })
    this.detached.forEach(part=>{part.life=0})
    this.marks.length = this.history.length = 0
    this.tipActive = false
    this.shake = this.hitStop = 0
  }
  onEvent(event: CombatEvent, quality: Quality, localId: string) {
    const { type } = event
    if(type==='sever'){
      if(quality.blood<.5)return
      const detached=this.detached.find(part=>part.life<=0)
      if(!detached)return
      detached.life=3.2
      detached.leg=event.region==='leftLeg'||event.region==='rightLeg'
      detached.ground=(event.y??0)+.06
      detached.spin=this.random()*2
      detached.p.set(event.x,(event.y??0)+(detached.leg?.54:1.1),event.z)
      const angle=event.yaw+(event.region?.startsWith('left')?-.5:.5)
      detached.v.set(Math.sin(angle)*1.6,1.6,Math.cos(angle)*1.6)
      return
    }
    if(type==='forceDoor')return
    if (type === 'fieldRepair' || type === 'ammo' || type === 'disarm' || type === 'step' || type === 'swing' || type === 'death' || type === 'bossAlive' || type === 'item' || type === 'bagfull' || type === 'door' || type === 'key' || type === 'chest' || type === 'exit') return
    if (type === 'blood' && quality.blood === 0) return
    const count = Math.round((type === 'break' ? 29 : type === 'bone' ? 17 : type === 'blood' ? 21 * quality.blood : 13) * quality.particles / 88)
    for (let i = 0; i < count; i++) {
      const particle = this.pool.find(p => p.life <= 0)
      if (!particle) break
      const angle = event.yaw + (this.random() - .5) * (type === 'blood' ? .9 : Math.PI * 2)
      const speed = 1.1 + this.random() * 5
      const floor=event.y??0
      particle.p.set(event.x, floor+(type === 'break' ? .47 : type === 'loot' ? .25 : 1.12), event.z)
      particle.v.set(Math.sin(angle) * speed, .45 + this.random() * (type === 'blood' ? 2.65 : 3.8), Math.cos(angle) * speed)
      particle.r.set(this.random() * 3, this.random() * 3, this.random() * 3)
      particle.duration = particle.life = type === 'break' ? .63 + this.random() * 1.17 : .26 + this.random() * .45
      particle.color = palette[type]
      particle.fragment = type === 'break' || type === 'bone'
      particle.size = (particle.fragment ? .035 : .016) + this.random() * (type === 'break' ? .092 : .038)
    }
    if (type === 'blood') {
      const x = event.x + Math.sin(event.yaw) * .38, z = event.z + Math.cos(event.yaw) * .38
      this.marks.push({ x, z, y: (event.y??0)+.025, scale: .67 + quality.blood * .65, wall: 0, spin: event.yaw + Math.PI / 2 + (this.random() - .5) * .45 })
      if (!this.dungeon && Math.abs(x) > 8.15) {
        this.marks.push({ x: Math.sign(x) * 8.76, y: .69, z, scale: .84, wall: x > 0 ? -1 : 1, spin: 0 })
      } else if (!this.dungeon && (z < FLOOR.far + .8 || z > FLOOR.near - .8)) {
        this.marks.push({ x, y: .69, z: z < 0 ? -14.86 : 11.86, scale: .84, wall: z < 0 ? 2 : 3, spin: 0 })
      }
    }
    if (event.source === localId || event.target === localId) {
      this.shake = type === 'parry' ? .065 : .037
      this.hitStop = type === 'loot' ? 0 : .056
    }
  }
  blade(tip: T.Vector3, origin: T.Vector3, active: boolean) {
    if (active) {
      if (!this.tipActive) { this.history.length = 0; this.oldTip.copy(tip) }
      if (this.oldTip.distanceToSquared(tip) > .00025) {
        this.history.unshift(tip.clone())
        this.oldTip.copy(tip)
        this.history.splice(7)
      }
    } else if (this.history.length) this.history.pop()
    this.tipActive = active
    const attr = this.trail.geometry.getAttribute('position')
    let i = 0
    const point = new T.Vector3()
    for (let j = 0; j + 1 < this.history.length; j++) {
      const a = this.history[j], b = this.history[j + 1]
      const innerA = point.copy(a).lerp(origin, .2 + j * .06).clone()
      const innerB = point.copy(b).lerp(origin, .24 + j * .06).clone()
      for (const p of [a, b, innerA, b, innerB, innerA]) attr.setXYZ(i++, p.x, p.y, p.z)
    }
    attr.needsUpdate = true
    this.trail.visible = i > 0
    this.trail.geometry.setDrawRange(0, i)
  }
  update(dt: number, quality: Quality) {
    this.shake *= Math.exp(-dt * 20)
    this.hitStop = Math.max(0, this.hitStop - dt)
    let points = 0, shards = 0
    for (const p of this.pool) {
      if (p.life <= 0) continue
      p.life -= dt
      if (p.life <= 0 || points + shards >= quality.particles) continue
      p.p.addScaledVector(p.v, dt)
      if (!this.dungeon) {
        p.p.x = T.MathUtils.clamp(p.p.x, -8.83, 8.83)
        p.p.z = T.MathUtils.clamp(p.p.z, -14.85, 11.85)
      }
      p.v.y -= dt * 9.8
      if (p.p.y < p.size) {
        p.p.y = p.size
        p.v.y = Math.abs(p.v.y) * .34
        p.v.x *= .61; p.v.z *= .61
        if (Math.abs(p.v.y) < .15) p.v.set(0, 0, 0)
      }
      if (p.v.lengthSq() > .1) p.r.addScalar(dt * 4)
      const size = p.size * Math.min(1, p.life / .23)
      this.dummy.position.copy(p.p)
      this.dummy.rotation.set(p.r.x, p.r.y, p.r.z)
      this.dummy.scale.set(size * (p.fragment ? 1.25 : .78), size, size * .71)
      this.dummy.updateMatrix()
      const m = p.fragment ? this.shards : this.points
      const index = p.fragment ? shards++ : points++
      m.setMatrixAt(index, this.dummy.matrix)
      m.setColorAt(index, this.color.setHex(p.color))
    }
    let limbs=0
    for(const part of this.detached){
      if(part.life<=0)continue
      part.life-=dt
      if(quality.blood<.5){part.life=0;continue}
      part.v.y-=9.8*dt
      part.p.addScaledVector(part.v,dt)
      if(part.p.y<part.ground){
        part.p.y=part.ground
        part.v.y=part.v.y<-.9?-part.v.y*.22:0
        part.v.x*=.72
        part.v.z*=.72
      }
      part.spin+=part.v.length()*dt
      this.dummy.position.copy(part.p)
      this.dummy.rotation.set(part.p.y<=part.ground+.04?Math.PI*.5:part.spin,part.spin,.6)
      this.dummy.scale.set(1,part.leg?1.45:1,1).multiplyScalar(Math.min(1,part.life/.3))
      this.dummy.updateMatrix()
      this.limbs.setMatrixAt(limbs++,this.dummy.matrix)
    }
    this.limbs.count=limbs
    this.points.count = points; this.shards.count = shards
    this.active = points + shards; this.physical = shards+limbs
    if (this.marks.length > MAX_DECALS) this.marks.splice(0, this.marks.length - MAX_DECALS)
    const marks = quality.blood && quality.decals ? this.marks.slice(-quality.decals) : []
    this.decals.count = marks.length
    for (let i = 0; i < marks.length; i++) {
      const p = marks[i]
      this.dummy.position.set(p.x, p.y, p.z)
      this.dummy.rotation.set(p.wall ? 0 : -Math.PI / 2, p.wall === 2 ? 0 : p.wall === 3 ? Math.PI : p.wall * Math.PI / 2, p.spin)
      const size = p.scale * (.65 + quality.blood * .35)
      this.dummy.scale.set(size * (p.wall ? 1 : 1.53), size, size)
      this.dummy.updateMatrix()
      this.decals.setMatrixAt(i, this.dummy.matrix)
    }
    for (const object of [this.points, this.shards, this.decals,this.limbs]) {
      object.instanceMatrix.needsUpdate = true
      if (object.instanceColor) object.instanceColor.needsUpdate = true
    }
  }
}

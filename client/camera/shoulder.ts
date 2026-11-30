import { party } from '../../shared/combat/summons.js'
import * as T from 'three'
import type { Actor } from '../../shared/combat/simulation.js'
import { angleDelta } from '../../shared/combat/rules.js'
import { clipSegment } from '../../shared/world/collision.js'
import { CAMERA_DEFAULTS, cameraBlend, response, type CameraMode } from './settings.js'
import type { Solid } from '../../shared/world/lab.js'

export class ShoulderCamera {
  yaw = Math.PI
  pitch = .21
  distance = 3.1
  sensitivity = 1
  locked: string | undefined
  mode: CameraMode = 'tps'
  blend = 0
  settings = { ...CAMERA_DEFAULTS }
  private arm = 1
  private velocity = 0
  private readonly eye = new T.Vector3()
  private readonly desired = new T.Vector3()
  private readonly lookAt = new T.Vector3()
  private target = new T.Vector3()
  private ready = false
  constructor(readonly camera: T.PerspectiveCamera) {}
  toggle() { this.mode = this.mode === 'fps' ? 'tps' : 'fps' }
  reset() { this.blend = this.mode === 'fps' ? 1 : 0; this.arm = 1; this.velocity=0; this.ready = false }
  look(dx: number, dy: number) {
    const sensitivity = this.mode === 'fps' ? this.settings.fpsSensitivity : this.sensitivity
    if (!this.locked) this.yaw -= dx * .004 * sensitivity * (this.settings.invertX ? -1 : 1)
    this.pitch = T.MathUtils.clamp(this.pitch + dy * .0035 * sensitivity * (this.settings.invertY ? -1 : 1), -.96, 1.08)
  }
  cycle(player: Actor, actors: Actor[]) {
    const targets = actors.filter(a => !party(a) && a.hp > 0 && Math.hypot(a.x - player.x, a.z - player.z) < 18)
      .sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))
    if (!this.locked) this.locked = targets[0]?.id
    else this.locked = targets[targets.findIndex(t => t.id === this.locked) + 1]?.id
  }
  trackTarget(player: Actor, actors: Actor[], dt: number) {
    const locked = actors.find(a => a.id === this.locked && a.hp > 0 && Math.hypot(a.x - player.x, a.z - player.z) < 21)
    if (locked) {
      const yaw = Math.atan2(locked.x - player.x, locked.z - player.z)
      this.yaw += angleDelta(yaw, this.yaw) * (response(dt,11))
      return yaw
    }
    this.locked = undefined
    return undefined
  }
  update(x: number, z: number, dt: number, solids: readonly Solid[], shake: number, stride = 0, speed = 0, height = 0, eyeHeight = 1.66) {
    this.blend = cameraBlend(this.blend, this.mode, dt)
    const lens = this.blend * this.blend * (3 - 2 * this.blend)
    const motion=this.settings.motion
    const requestedSpeed=Math.min(1,Math.max(0,(speed-2.8)/2.6))
    this.velocity+=(requestedSpeed-this.velocity)*response(dt,6)
    const zoom=this.velocity*motion
    const fov = T.MathUtils.lerp(this.settings.tpsFov+zoom*2.8, this.settings.fpsFov+zoom*1.1, lens)
    if (this.camera.fov !== fov) { this.camera.fov = fov; this.camera.updateProjectionMatrix() }
    const bob = Math.sin(stride * Math.PI * 4) * Math.min(speed / 3.25, 1) * .046 * this.settings.headBob
    this.eye.set(x, height + eyeHeight + bob * lens, z)
    if (!this.ready) { this.target.copy(this.eye); this.ready = true }
    this.target.x+=(this.eye.x-this.target.x)*response(dt,18/this.settings.smoothing)
    this.target.y+=(this.eye.y-this.target.y)*response(dt,12/this.settings.smoothing)
    this.target.z+=(this.eye.z-this.target.z)*response(dt,18/this.settings.smoothing)
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw)
    const tpsPitch = T.MathUtils.clamp(this.pitch*.72, -.27, .68)
    const reach = this.distance + zoom*.3 - (this.locked ? .14 : 0)
    const horizontal = Math.cos(tpsPitch) * reach
    const sway = Math.sin(stride*Math.PI*2)*zoom*.055
    const shoulder = this.settings.shoulderOffset * (this.locked ? .75 : 1) + sway
    this.desired.set(this.target.x - sin * horizontal - cos * shoulder,
      this.target.y + Math.sin(tpsPitch) * reach + .13, this.target.z - cos * horizontal + sin * shoulder)
    this.desired.lerp(this.eye, lens)
    // Inflate all solid bounds by a sphere enclosing the complete near plane.
    const nearHeight = Math.tan(T.MathUtils.degToRad(fov / 2)) * this.camera.near
    const radius = Math.max(.12, Math.hypot(this.camera.near, nearHeight, nearHeight * this.camera.aspect) + .045)
    const clip = clipSegment(this.eye, this.desired, solids, radius)
    const arm = clip < 1 ? Math.max(0, clip - .015) : 1
    this.arm = Math.min(arm, T.MathUtils.lerp(this.arm, arm, response(dt,8 / this.settings.smoothing)))
    this.camera.position.copy(this.eye).lerp(this.desired, this.arm)
    const aimSide=this.settings.shoulderOffset*.62
    const tpsLookHeight=this.target.y-.18-(this.pitch-.21)*1.1
    this.lookAt.set(this.target.x + sin * 3.2 - cos * aimSide, tpsLookHeight, this.target.z + cos * 3.2 + sin * aimSide)
    this.desired.set(this.eye.x + sin * Math.cos(this.pitch) * 6, this.eye.y - Math.sin(this.pitch) * 6,
      this.eye.z + cos * Math.cos(this.pitch) * 6)
    this.lookAt.lerp(this.desired, lens)
    this.lookAt.y += shake * this.settings.shakeIntensity
    this.camera.lookAt(this.lookAt)
  }
}

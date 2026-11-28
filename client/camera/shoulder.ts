import * as T from 'three'
import type { Actor } from '../../shared/combat/simulation.js'
import { angleDelta } from '../../shared/combat/rules.js'
import { clipSegment } from '../../shared/world/collision.js'
import type { Solid } from '../../shared/world/lab.js'

export class ShoulderCamera {
  yaw = Math.PI
  pitch = .21
  distance = 3.45
  sensitivity = 1
  locked: string | undefined
  private arm = 1
  private target = new T.Vector3()
  private ready = false
  constructor(readonly camera: T.PerspectiveCamera) {}
  reset() { this.arm = 1; this.ready = false }
  look(dx: number, dy: number) {
    if (!this.locked) this.yaw -= dx * .004 * this.sensitivity
    this.pitch = T.MathUtils.clamp(this.pitch + dy * .0035 * this.sensitivity, -.25, .7)
  }
  cycle(player: Actor, actors: Actor[]) {
    const targets = actors.filter(a => a.kind !== 'human' && a.hp > 0 && Math.hypot(a.x - player.x, a.z - player.z) < 18)
      .sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))
    if (!this.locked) this.locked = targets[0]?.id
    else this.locked = targets[targets.findIndex(t => t.id === this.locked) + 1]?.id
  }
  trackTarget(player: Actor, actors: Actor[], dt: number) {
    const locked = actors.find(a => a.id === this.locked && a.hp > 0 && Math.hypot(a.x - player.x, a.z - player.z) < 21)
    if (locked) {
      const yaw = Math.atan2(locked.x - player.x, locked.z - player.z)
      this.yaw += angleDelta(yaw, this.yaw) * (1 - Math.exp(-dt * 11))
      return yaw
    }
    this.locked = undefined
    return undefined
  }
  update(x: number, z: number, dt: number, solids: Solid[], shake: number) {
    const focus = new T.Vector3(x, 1.51, z)
    if (!this.ready) { this.target.copy(focus); this.ready = true }
    this.target.lerp(focus, 1 - Math.exp(-dt * 19))
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw)
    const horizontal = Math.cos(this.pitch) * this.distance
    const shoulder = this.locked ? .44 : .53
    const desired = this.target.clone().add(new T.Vector3(-sin * horizontal - cos * shoulder,
      Math.sin(this.pitch) * this.distance + .36, -cos * horizontal + sin * shoulder))
    const arm = Math.max(.035, clipSegment(this.target, desired, solids) - .019)
    this.arm = arm < this.arm ? arm : T.MathUtils.lerp(this.arm, arm, 1 - Math.exp(-dt * 8))
    this.camera.position.copy(this.target).lerp(desired, this.arm)
    const lookAt = this.target.clone().add(new T.Vector3(sin * 2.8 - cos * .34, -.23 + shake, cos * 2.8 + sin * .34))
    this.camera.lookAt(lookAt)
  }
}

import * as T from 'three'
import type { Actor } from '../../shared/combat/simulation.js'
import { ATTACKS, angleDelta } from '../../shared/combat/rules.js'
import type { CharacterRig } from '../assets/character.js'

type Pose = [number, number, number, number, number, number, number, number, number, number]
const frames: Record<'light' | 'heavy' | 'enemy', [number, Pose][]> = {
  light: [
    [0, [0, 0, 0, -.17, .19, -.22, -.76, -.28, -.2, -.37]],
    [.32, [-.68, -.12, -.095, -.22, .37, .22, -1.91, -.66, -.08, -.52]],
    [.55, [.79, .20, -.13, -.89, .08, -.85, -.55, -.67, -.32, -.09]],
    [1, [0, 0, 0, -.17, .19, -.22, -.76, -.28, -.2, -.37]]
  ],
  heavy: [
    [0, [0, 0, 0, -.17, .19, -.22, -.76, -.28, -.2, -.37]],
    [.32, [-.48, -.26, -.18, -2.34, -.03, -.28, -1.59, -.6, -.1, -.63]],
    [.55, [.54, .54, -.23, -.32, .12, -.28, -.14, -.71, -.35, -.12]],
    [1, [0, 0, 0, -.17, .19, -.22, -.76, -.28, -.2, -.37]]
  ],
  enemy: [
    [0, [0, 0, 0, -.17, .19, -.22, -.56, -.28, -.2, -.37]],
    [.32, [-.8, -.2, -.09, -1.3, .85, .32, -1.66, -.66, -.08, -.56]],
    [.55, [.77, .31, -.16, -.65, .03, -.75, -.24, -.55, -.33, -.1]],
    [1, [0, 0, 0, -.17, .19, -.22, -.56, -.28, -.2, -.37]]
  ]
}
function sample(keys: [number, Pose][], phase: number): Pose {
  const right = keys.findIndex(([time]) => time >= phase)
  if (right < 1) return keys[Math.max(0, right)][1]
  const [a, first] = keys[right - 1], [b, next] = keys[right]
  const value = (phase - a) / (b - a)
  const blend = value * value * (3 - 2 * value)
  return first.map((num, index) => T.MathUtils.lerp(num, next[index], blend)) as Pose
}

export class Animator {
  private stride = 0
  private previousAction = ''
  constructor(readonly rig: CharacterRig) {}
  update(actor: Actor, dt: number) {
    const { root, hips, torso, head, arms, legs, cloak, blade } = this.rig
    const smoothing = 1 - Math.exp(-dt * 23)
    hips.rotation.order = 'YXZ'
    root.rotation.y += angleDelta(actor.yaw, root.rotation.y) * smoothing
    const speed = actor.speed
    this.stride += speed * dt * 5.2
    const moving = Math.min(1, speed / 3.2)
    const wave = Math.sin(this.stride)
    const strafe = Math.cos(actor.yaw) * actor.motionX - Math.sin(actor.yaw) * actor.motionZ
    const reverse = Math.sin(actor.yaw) * actor.motionX + Math.cos(actor.yaw) * actor.motionZ < -.15 ? -1 : 1
    let hipY = .87 + .009 * Math.sin(this.stride * 2) * moving
    let hipX = 0, hipZ = T.MathUtils.clamp(-strafe * .031, -.14, .14)
    let spineX = .04 + speed * .021, spineY = wave * .1 * moving
    let swordX = -.19 + wave * .39 * moving, swordZ = .18, swordY = 0, elbow = -.68
    let shieldX = -.24 - wave * .32 * moving, shieldY = -.07, shieldElbow = -.46
    let thighL = wave * .53 * moving * reverse, thighR = -thighL
    let kneeL = Math.max(0, Math.sin(this.stride + .53)) * .72 * moving
    let kneeR = Math.max(0, -Math.sin(this.stride + .53)) * .72 * moving
    let bladeX = Math.PI / 2, headX = -.01
    const attack = actor.action === 'light' || actor.action === 'heavy' || actor.action === 'enemy' ? actor.action : null
    if (attack) {
      const rule = ATTACKS[attack]
      const t = actor.elapsed
      const p = t < rule.windup ? t / rule.windup * .32 :
        t < rule.windup + rule.active ? .32 + (t - rule.windup) / rule.active * .23 :
          .55 + (t - rule.windup - rule.active) / rule.recovery * .45
      const pose = sample(frames[attack], Math.min(1, p))
      const [twist, lean, dip, armX, armZ, wrist, bend, def, left, right] = pose
      spineY = twist; spineX = lean; hipY += dip; hipX = lean * .31
      swordX = armX; swordZ = armZ; bladeX += wrist
      elbow = bend; shieldX = def; thighL = left; thighR = right
      kneeL = .29 + -left * .48; kneeR = .19 + -right * .38
    } else if (actor.action === 'dodge') {
      const t = Math.min(1, actor.elapsed / 32)
      const arc = Math.sin(Math.PI * t)
      const direction = Math.atan2(actor.motionX, actor.motionZ)
      root.rotation.y += angleDelta(direction, root.rotation.y) * smoothing
      hipY = .87 - arc * .49; hipX = t * 2 * Math.PI
      spineX = .57 * arc; thighL = -.83 * arc; thighR = -.75 * arc
      kneeL = 1.13 * arc; kneeR = 1.14 * arc
      swordX = -.76; shieldX = -.71
    } else if (actor.action === 'block' || actor.action === 'parry') {
      const pulse = actor.action === 'parry' ? Math.sin(Math.PI * Math.min(1, actor.elapsed / 30)) : 0
      shieldX = -1.14 - pulse * .6; shieldElbow = -.98 + pulse * .69
      shieldY = -.59 + pulse * .88; swordX = -.3; hipY -= .089
      thighL = -.29; thighR = -.07; kneeL = .24; kneeR = .25
    } else if (actor.action === 'hit' || actor.action === 'stagger' || actor.action === 'dead') {
      const dead = actor.action === 'dead'
      const t = Math.min(1, actor.elapsed / (dead ? 38 : actor.action === 'hit' ? 16 : 48))
      const f = dead ? Math.sin(t * Math.PI / 2) : Math.sin(t * Math.PI)
      hipY -= (dead ? .66 : .16) * f
      hipX = -f * (dead ? 1.43 : .18)
      spineX = -.3 * f; spineY = f * .3; hipZ = f * .23
      swordX = -.65 * f; shieldX = -.47 * f; headX = -.23 * f
      thighL = -.41 * f; thighR = -.23 * f; kneeL = .38 * f; kneeR = .32 * f
    }
    if (this.previousAction === 'dodge' && actor.action !== 'dodge') hips.rotation.x -= Math.PI * 2
    this.previousAction = actor.action
    const blend = (v: number, to: number) => T.MathUtils.lerp(v, to, smoothing)
    hips.position.y = blend(hips.position.y, hipY)
    hips.rotation.x = blend(hips.rotation.x, hipX)
    hips.rotation.z = blend(hips.rotation.z, hipZ)
    torso.rotation.x = blend(torso.rotation.x, spineX)
    torso.rotation.y = blend(torso.rotation.y, spineY)
    head.rotation.x = blend(head.rotation.x, headX - spineX * .29)
    head.rotation.y = blend(head.rotation.y, -spineY * .48)
    arms[1].upper.rotation.x = blend(arms[1].upper.rotation.x, swordX)
    arms[1].upper.rotation.z = blend(arms[1].upper.rotation.z, swordZ)
    arms[1].upper.rotation.y = blend(arms[1].upper.rotation.y, swordY)
    arms[1].lower.rotation.x = blend(arms[1].lower.rotation.x, elbow)
    arms[0].upper.rotation.x = blend(arms[0].upper.rotation.x, shieldX)
    arms[0].upper.rotation.y = blend(arms[0].upper.rotation.y, shieldY)
    arms[0].upper.rotation.z = -.14
    arms[0].lower.rotation.x = blend(arms[0].lower.rotation.x, shieldElbow)
    blade.root.rotation.x = blend(blade.root.rotation.x, bladeX)
    const angles = [[thighL, kneeL], [thighR, kneeR]]
    legs.forEach((leg, i) => {
      leg.upper.rotation.x = blend(leg.upper.rotation.x, angles[i][0])
      leg.upper.rotation.z = blend(leg.upper.rotation.z, (i === 0 ? -.04 : .04) + hipZ * .72)
      leg.lower.rotation.x = blend(leg.lower.rotation.x, angles[i][1])
      leg.foot.rotation.x = blend(leg.foot.rotation.x, -(angles[i][0] + angles[i][1]) * .72)
    })
    cloak.forEach((bone, i) => {
      bone.rotation.x = -.08 - speed * (.03 + .012 * i) + Math.sin(this.stride + i * .65) * .055 * (.3 + moving)
      bone.rotation.y = spineY * -.09 + Math.sin(this.stride + i) * .063 * moving
    })
  }
}

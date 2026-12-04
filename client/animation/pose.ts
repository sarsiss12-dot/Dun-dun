import { deathPose } from './death.js'
import { weaponTechnique } from '../../shared/combat/weapon-families.js'
import { support, type Ground } from '../../shared/world/ground.js'
import { footPlant } from '../../shared/combat/locomotion.js'
import { GRIP, SHIELD_GRIP } from './grip.js'
import * as T from 'three'
import { combatRule, combatWeapon, type Actor } from '../../shared/combat/simulation.js'
import { angleDelta } from '../../shared/combat/rules.js'
import { idleMotion, idleOffset, RACE_MOTION } from './idle.js'
import { plantedAngles } from './feet.js'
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
  private readonly direction = new T.Vector3()
  private readonly rootRotation = new T.Quaternion()
  private readonly worldRotation = new T.Quaternion()
  private readonly cuttingRotation = new T.Quaternion()
  private readonly bladeAxis = new T.Vector3(0, 1, 0)
  private readonly shoulder = new T.Vector3()
  private readonly reach = new T.Vector3()
  private readonly elbow = new T.Vector3()
  private readonly bend = new T.Vector3()
  private readonly restArm = new T.Vector3(0,-1,0)
  private readonly gripTarget = new T.Vector3()
  private previousAction = ''
  private idleTime = 0
  private breathingPhase?: number
  private exertion = 0
  settled=false
  /** Alpha.12 cosmetic hit feedback: a decaying weapon-arm kick (blocked/parried swing, solid impact). */
  private kick = 0
  constructor(readonly rig: CharacterRig, private viewmodel = false, private fpsSway = 0) {}
  recoil(strength: number) { this.kick = Math.min(1, Math.max(this.kick, strength)) }
  setSway(value: number) { this.fpsSway = value }
  update(actor: Actor, dt: number, ground?: readonly Ground[]) {
    const { root, hips, torso, chest, head, arms, legs, cloak, blade, ranged, race, tail, tailMiddle, tailTip, eyelids, neck, bowString, supportGrip } = this.rig
    const losses=actor.limbs??0
    arms.forEach(arm=>{arm.upper.visible=(losses&(arm.upper.name.startsWith('right')?1:2))===0})
    legs.forEach(leg=>{leg.upper.visible=(losses&(leg.upper.name.startsWith('right')?4:8))===0})
    const smoothing = 1 - Math.exp(-dt * 23)
    hips.rotation.order = 'YXZ'
    const attack = actor.action === 'light' || actor.action === 'heavy' || actor.action === 'enemy' ? actor.action : null
    const facing = attack ? actor.attackYaw : actor.action === 'dodge' ? Math.atan2(actor.dodgeX, actor.dodgeZ) : actor.yaw
    root.rotation.y += angleDelta(facing, root.rotation.y) * (attack ? 1 : smoothing)
    const speed = actor.speed
    const gait = actor.gait
    const moving = gait !== 'idle' && speed > .08 && (actor.action === 'idle' || actor.action === 'block')
    this.stride = actor.stride * Math.PI * 2
    const wave = Math.sin(this.stride)
    const raceMotion=RACE_MOTION[race]
    const strafe = Math.cos(actor.yaw) * actor.motionX - Math.sin(actor.yaw) * actor.motionZ
    const advance = Math.sin(actor.yaw) * actor.motionX + Math.cos(actor.yaw) * actor.motionZ
    const athletic = gait === 'run' || gait === 'sprint'
    const guarded = gait === 'combat' || gait === 'strafe'
    let hipY = moving ? (gait === 'sprint' ? .762 : guarded ? .803 : gait === 'run' ? .79 : .822) - .014 * raceMotion.weight * Math.cos(this.stride * 2) :
      .865
    let hipX = actor.role==='bonebeast'?.23:actor.role==='rotter'?.16:0, hipZ = T.MathUtils.clamp(-strafe * .018, -.12, .12)
    let spineX = athletic ? .07 + speed * .019 : .033 + (guarded ? .055 : 0)
    if(moving)spineX+=raceMotion.lean
    let spineY = moving ? wave * (athletic ? .11 : .054) * raceMotion.roll : 0
    this.idleTime += dt
    this.breathingPhase ??= idleOffset(actor.id)
    const effort = Math.min(1, Math.max(speed / 5, 1 - actor.stamina / (actor.maxStamina ?? 100)))
    this.exertion += (effort - this.exertion) * (1 - Math.exp(-dt * 1.25))
    const idle = idleMotion(race, this.idleTime, this.breathingPhase, this.exertion, actor.hp / actor.maxHp, actor.kind !== 'human'&&actor.role!=='venomkin'&&actor.role!=='rotter')
    const idleWeight = actor.action === 'idle' ? (moving ? .16 : 1) : actor.action === 'block' ? .21 : 0
    const sway = idleWeight * (this.viewmodel ? this.fpsSway * .45 : 1)
    const grip = GRIP[actor.kit]
    let swordX = guarded ? -.46 : grip.shoulder + (moving ? wave * (athletic ? .20 : .09) : 0)
    let swordZ = .18, swordY = 0, elbow = guarded ? -1.02 : grip.elbow
    let shieldX = guarded ? -.57 : SHIELD_GRIP.idleShoulder - (moving ? wave * (athletic ? .25 : .13) : 0)
    let shieldZ=.14, wristX=0
    let shieldY = -.07, shieldElbow = guarded ? -.68 : SHIELD_GRIP.idleElbow
    let thighL = -.14, thighR = -.14
    let kneeL = .22, kneeR = .22, bladeX = Math.PI / 2, headX = -.01
    if (attack) {
      const rule = combatRule(actor,attack)
      const t = actor.elapsed
      const p = t < rule.windup ? t / rule.windup * .32 :
        t < rule.windup + rule.active ? .32 + (t - rule.windup) / rule.active * .23 :
          .55 + (t - rule.windup - rule.active) / rule.recovery * .45
      const pose = sample(frames[attack], Math.min(1, p))
      const [twist, lean, dip, armX, armZ, wrist, bend, def, left, right] = pose
      spineY = twist; spineX = lean; hipY += dip; hipX = lean * .31
      swordX = armX; swordZ = armZ; bladeX += wrist
      if(actor.role==='rotter'||actor.role==='rot-king'){shieldX=armX*.73;hipX+=lean*.47}
      if(actor.role==='bonebeast'||actor.role==='venomkin'){hipY-=.075;spineX+=.21}
      if (actor.swingKit === 'drifter') { swordZ *= .58; hipY += .045 }
      if (actor.swingKit === 'farmer') { spineY *= .68; swordX -= .19 }
      elbow = bend; shieldX = def; thighL = left; thighR = right
      const technique=attack!=='enemy'&&(actor.combo??0)>0?weaponTechnique(combatWeapon(actor)):undefined
      const accent=Math.sin(Math.PI*Math.min(1,p))
      if(technique?.pose==='thrust'){
        spineY*=.38;swordX-=accent*.41;swordZ*=.48;elbow+=accent*.43;bladeX+=accent*.2
      }else if(technique?.pose==='crush'){
        spineX+=accent*.22;hipY-=accent*.047;swordX-=accent*.27;elbow-=accent*.31
      }else if(technique?.pose==='sweep'){
        spineY*=1.21;hipY-=accent*.039;shieldX-=accent*.24;swordZ+=accent*.18
      }else if(technique?.pose==='hook'){
        spineY*=.81;swordZ+=accent*.23;elbow-=accent*.27
      }else if(technique?.pose==='hand'){
        swordX-=accent*.51;shieldX-=accent*.28;elbow+=accent*.49;spineY*=.62
      }else if(technique?.pose==='slash'){
        spineY*=-.78;swordZ-=accent*.18
      }
      kneeL = .29 + -left * .48; kneeR = .19 + -right * .38
    } else if (actor.action === 'cast' || actor.action === 'consume') {
      const wave = actor.drawTicks!==undefined ? T.MathUtils.smoothstep(actor.drawTicks,0,44) :
        actor.action === 'consume' ? Math.min(1, actor.elapsed / 14) : Math.sin(Math.PI * Math.min(1, actor.elapsed / 34))
      swordX = -.85 * wave
      elbow = -.72 * wave
      shieldX = -.26 * wave
      if (ranged==='bow'||ranged==='crossbow') {
        swordX=-.73-wave*.29
        swordZ=.18
        elbow=-1.1
        shieldX=-.56-wave*.24
        shieldY=.48
        shieldElbow=-1.02
        spineY = ranged==='bow' ? .27*wave : .09
      }
    } else if (actor.action === 'dodge') {
      const t = Math.min(1, actor.elapsed / 32)
      const arc = Math.sin(Math.PI * t)
      hipY = .87 - arc * .49; hipX = t * 2 * Math.PI
      spineX = .57 * arc; thighL = -.83 * arc; thighR = -.75 * arc
      kneeL = 1.13 * arc; kneeR = 1.14 * arc
      swordX = -.76; shieldX = -.71
    } else if (actor.action === 'block' || actor.action === 'parry') {
      const pulse = actor.action === 'parry' ? Math.sin(Math.PI * Math.min(1, actor.elapsed / 30)) : 0
      shieldX = SHIELD_GRIP.guardShoulder - pulse * .6; shieldElbow = SHIELD_GRIP.guardElbow + pulse * .69
      shieldY = -.59 + pulse * .88; swordX = -.3; hipY -= .089
      if (!moving || actor.action === 'parry') { thighL = -.29; thighR = -.07; kneeL = .24; kneeR = .25 }
    } else if (actor.action === 'dead') {
      const rest=deathPose(actor)
      ;({hipY,hipX,hipZ,spineX,spineY,swordX,swordZ,shieldX,shieldZ,elbow,headX,thighL,thighR,kneeL,kneeR}=rest)
      shieldElbow=-.18
      wristX=rest.wrist
      bladeX=Math.PI/2 + rest.wrist
    } else if (actor.action === 'hit' || actor.action === 'stagger') {
      const t = Math.min(1, actor.elapsed / (actor.action === 'hit' ? 16 : 48))
      const f = Math.sin(t * Math.PI)
      hipY -= .16*f; hipX = -.18*f
      spineX = -.3*f; spineY = f*.3; hipZ = f*.23
      swordX = -.31*f; shieldX = -.29*f; headX = -.23*f
      thighL = -.41*f; thighR = -.23*f; kneeL = .38*f; kneeR = .32*f
    }
    hipY += idle.breath * .13 * sway
    hipZ += idle.balance * sway
    spineX += (idle.breath + idle.pain) * sway
    swordX -= idle.shoulder * sway
    shieldX += (idle.balance - idle.shoulder) * sway
    const legsLost=(losses&12)===12 ? 2 : (losses&12) ? 1 : 0
    if(legsLost===2&&actor.hp>0){
      hipY=Math.min(hipY,.39+(moving?Math.sin(this.stride)*.032:0))
      spineX+=.63
      if(!attack){swordX-=.46+wave*.24;shieldX-=.42-wave*.20}
    }else if(legsLost===1&&actor.hp>0){
      hipY-=moving?.086+.052*Math.abs(wave):.055
      hipZ+=(losses&4?-.13:.13)*(moving?1.2:1)
      if(!attack){shieldX-=.16;swordX-=.11}
    }
    if(actor.action==='cast'&&(losses&1)&&!ranged){
      const step=Math.sin(Math.PI*T.MathUtils.clamp(actor.elapsed/26,0,1))
      if(!(losses&4)){thighR-=step*.55;kneeR+=step*.41}
      else if(!(losses&8)){thighL-=step*.55;kneeL+=step*.41}
      spineX-=step*.17
    }
    if (this.previousAction === 'dodge' && actor.action !== 'dodge') hips.rotation.x = angleDelta(hips.rotation.x, 0)
    this.previousAction = actor.action
    const blend = (v: number, to: number) => T.MathUtils.lerp(v, to, smoothing)
    hips.position.y = blend(hips.position.y, hipY)
    hips.rotation.x = blend(hips.rotation.x, hipX)
    hips.rotation.z = blend(hips.rotation.z, hipZ)
    torso.rotation.x = blend(torso.rotation.x, spineX)
    torso.rotation.y = blend(torso.rotation.y, spineY)
    head.rotation.x = blend(head.rotation.x, headX - spineX * .29)
    head.rotation.y = blend(head.rotation.y, -spineY * .72 + idle.glance * sway)
    neck.rotation.y = blend(neck.rotation.y, idle.glance * sway * .31 - spineY*.18)
    neck.rotation.x = blend(neck.rotation.x, -spineX*.16)
    const [main, off] = arms
    main.clavicle.rotation.z = blend(main.clavicle.rotation.z,-idle.shoulder*sway)
    off.clavicle.rotation.z = blend(off.clavicle.rotation.z,idle.shoulder*sway)
    off.fingers.rotation.x = blend(off.fingers.rotation.x,idle.balance*sway*1.2)
    const limp=(['leftLeg','rightLeg'] as const).map(leg=>actor.body[leg].state==='wounded'?.085:actor.body[leg].state==='lost'?.18:0)
    if (this.kick > .01) { swordX += this.kick * .62; this.kick *= Math.exp(-dt * 9) } else this.kick = 0
    main.upper.rotation.x = blend(main.upper.rotation.x, swordX)
    main.upper.rotation.z = blend(main.upper.rotation.z, -swordZ)
    main.upper.rotation.y = blend(main.upper.rotation.y, -swordY)
    main.lower.rotation.x = blend(main.lower.rotation.x, elbow)
    off.upper.rotation.x = blend(off.upper.rotation.x, shieldX)
    off.upper.rotation.y = blend(off.upper.rotation.y, -shieldY)
    off.upper.rotation.z = blend(off.upper.rotation.z,shieldZ)
    main.fingers.rotation.x=blend(main.fingers.rotation.x,wristX)
    off.lower.rotation.x = blend(off.lower.rotation.x, shieldElbow)
    blade.root.visible=actor.action!=='dead'||actor.kind==='human'||actor.elapsed<34
    if (attack || actor.action === 'dodge' || actor.action === 'dead') {
      blade.root.rotation.x = blend(blade.root.rotation.x, bladeX)
      blade.root.rotation.y *= 1 - smoothing
      blade.root.rotation.z *= 1 - smoothing
    } else {
      this.direction.set(-grip.outward, grip.rise + (guarded ? .17 : 0), grip.forward).normalize()
      root.getWorldQuaternion(this.rootRotation)
      blade.root.parent!.getWorldQuaternion(this.worldRotation).invert()
      this.direction.applyQuaternion(this.rootRotation).applyQuaternion(this.worldRotation)
      this.cuttingRotation.setFromUnitVectors(this.bladeAxis, this.direction)
      blade.root.quaternion.slerp(this.cuttingRotation, smoothing)
    }
    chest.rotation.x=blend(chest.rotation.x,spineX*.36 - idle.breath * sway)
    chest.rotation.y=blend(chest.rotation.y,spineY*.44)
    for (const eye of eyelids) eye.scale.y = idleWeight && !this.viewmodel ? idle.blink : 1
    if (tail) tail.rotation.y = blend(tail.rotation.y, actor.hp > 0 ? hipZ + idle.balance * idleWeight * 1.8 + (moving ? wave * .11 : 0) : 0)
    if(tailMiddle&&tailTip){
      const tailWave=actor.hp>0?(moving?Math.sin(this.stride-.6)*.12:idle.balance*.42):0
      tailMiddle.rotation.y=blend(tailMiddle.rotation.y,tailWave)
      tailTip.rotation.y=blend(tailTip.rotation.y,tailWave*.68)
    }
    const angles = [[thighL, kneeL], [thighR, kneeR]]
    legs.forEach((leg, i) => {
      const phase = actor.stride + i * .5
      const foot = moving ? footPlant(phase,gait).travel : 0
      const lateral = leg.upper.position.x * root.scale.x
      const sin = Math.sin(actor.yaw), cos = Math.cos(actor.yaw)
      const px = actor.x + lateral * cos + foot * sin, pz = actor.z - lateral * sin + foot * cos
      const y = ground && actor.hp>0 ? support(ground,px,pz,actor.y + .36) : undefined
      const delta = T.MathUtils.clamp((y ?? actor.y) - actor.y, -.16, .19)
      const front = ground && actor.hp>0 ? support(ground,px + sin * .14,pz + cos * .14,actor.y + .36) : undefined
      const slope = front === undefined || y === undefined ? 0 : Math.atan2(front-y,.14)

      const plant = moving ? plantedAngles(actor.stride + i * .5, gait, hips.position.y,
        advance / speed, strafe / speed, actor.kind !== 'human', delta) : undefined
      const wound=moving?limp[i]*Math.max(0,Math.sin(phase*Math.PI*2)):0
      const thigh = (plant?.thigh ?? angles[i][0]) * (1-wound), knee = (plant?.knee ?? angles[i][1])+wound
      leg.toe.rotation.x=blend(leg.toe.rotation.x,moving?-Math.max(0,Math.sin(phase*Math.PI*2))*.14:0)
      leg.upper.rotation.x = blend(leg.upper.rotation.x, thigh)
      leg.upper.rotation.z = blend(leg.upper.rotation.z, (i === 0 ? -.035 : .035) + (plant?.tilt ?? hipZ * .72))
      leg.lower.rotation.x = blend(leg.lower.rotation.x, knee)
      leg.foot.rotation.x = blend(leg.foot.rotation.x, -(thigh + knee) * .94 - slope)
      leg.foot.rotation.z = blend(leg.foot.rotation.z, -(plant?.tilt ?? 0) * .85)
    })
    if(bowString&&ranged==='bow'&&actor.action!=='cast'){
      bowString.geometry.getAttribute('position').setZ(1,.17)
      bowString.geometry.getAttribute('position').needsUpdate=true
    }
    if (supportGrip && actor.hp>0 && !losses && (actor.action==='cast'||(ranged!=='bow'&&ranged!=='crossbow'&&attack))) {
      if (ranged==='bow' && bowString) {
        const draw=actor.drawTicks!==undefined?Math.min(1,actor.drawTicks/44):Math.min(1,actor.elapsed/27)
        const z=.177-draw*.26
        supportGrip.position.z=z
        bowString.geometry.getAttribute('position').setZ(1,z)
        bowString.geometry.getAttribute('position').needsUpdate=true
      }
      this.solveGrip(ranged==='bow'?main:off,supportGrip,smoothing*.85)
    }
    if (attack && !this.viewmodel) {
      const rule = combatRule(actor,attack)
      const phase = (actor.elapsed - rule.windup + .5) / rule.active
      if (phase > 0 && phase < 1) {
        const sweep = actor.attackYaw + (phase * 2 - 1) * rule.arc
        const lift = attack === 'heavy' ? .38 - phase * .69 : .07
        this.direction.set(Math.sin(sweep), lift, Math.cos(sweep)).normalize()
        blade.root.parent!.getWorldQuaternion(this.worldRotation).invert()
        this.direction.applyQuaternion(this.worldRotation)
        this.cuttingRotation.setFromUnitVectors(this.bladeAxis, this.direction)
        blade.root.quaternion.slerp(this.cuttingRotation, Math.sin(Math.PI * phase) ** .35 * .91)
      }
    }
    cloak.forEach((bone, i) => {
      bone.rotation.x = -.08 - idle.breath * sway * .58 - speed * (.03 + .012 * i) + Math.sin(this.stride + i * .65) * .055 * (moving ? 1.3 : .3)
      bone.rotation.y = spineY * -.09 + Math.sin(this.stride + i) * (moving ? .063 : 0)
    })
  }
  private solveGrip(arm:CharacterRig['arms'][number], grip:T.Object3D, blend:number) {
    const parent=arm.upper.parent!
    // Work in the arm parent's coordinates so race scale and camera parenting cancel out.
    grip.getWorldPosition(this.gripTarget)
    parent.worldToLocal(this.gripTarget)
    this.shoulder.copy(arm.upper.position)
    this.reach.copy(this.gripTarget).sub(this.shoulder)
    const a=arm.lower.position.length(), b=arm.hand.position.length()
    const length=T.MathUtils.clamp(this.reach.length(),.04,a+b-.012)
    this.reach.normalize()
    const projected=(a*a-b*b+length*length)/(2*length)
    this.bend.set(arm.upper.position.x<0?-.7:.7,-.9,0)
    this.bend.addScaledVector(this.reach,-this.bend.dot(this.reach)).normalize()
    this.elbow.copy(this.shoulder).addScaledVector(this.reach,projected)
      .addScaledVector(this.bend,Math.sqrt(Math.max(0,a*a-projected*projected)))
    this.direction.copy(this.elbow).sub(this.shoulder).normalize()
    this.cuttingRotation.setFromUnitVectors(this.restArm,this.direction)
    arm.upper.quaternion.slerp(this.cuttingRotation,blend)
    this.direction.copy(this.gripTarget).sub(this.elbow).normalize()
    this.worldRotation.copy(arm.upper.quaternion).invert()
    this.direction.applyQuaternion(this.worldRotation)
    this.cuttingRotation.setFromUnitVectors(this.restArm,this.direction)
    arm.lower.quaternion.slerp(this.cuttingRotation,blend)
  }

}

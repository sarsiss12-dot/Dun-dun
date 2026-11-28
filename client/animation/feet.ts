import { footPlant, type Gait } from '../../shared/combat/locomotion.js'

export function plantedAngles(phase: number, gait: Gait, pelvis: number, forward: number, lateral: number, undead: boolean, supportOffset = 0) {
  const { travel, height } = footPlant(phase, gait)
  const x = travel * lateral
  const z = travel * forward
  const vertical = Math.max(.35, pelvis - .047 - (undead ? .057 : .094) - height - supportOffset)
  const upper = .4, lower = .35
  const distance = Math.min(upper + lower - .001, Math.hypot(vertical, x, z))
  const knee = Math.acos(Math.max(-1, Math.min(1, (distance ** 2 - upper ** 2 - lower ** 2) / (2 * upper * lower))))
  const fold = Math.atan2(lower * Math.sin(knee), upper + lower * Math.cos(knee))
  const tilt = Math.atan2(x, vertical)
  return { thigh: Math.atan2(-z, Math.hypot(vertical, x)) - fold, knee, tilt }
}

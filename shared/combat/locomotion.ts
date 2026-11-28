export const GAITS = {
  idle: { pace: 0, stride: .55, lift: 0, stance: .64 },
  walk: { pace: 1.65, stride: 1.05, lift: .09, stance: .63 },
  run: { pace: 3.25, stride: 1.48, lift: .15, stance: .51 },
  sprint: { pace: 5.25, stride: 1.96, lift: .22, stance: .46 },
  combat: { pace: 2.05, stride: 1.27, lift: .105, stance: .6 },
  strafe: { pace: 2.15, stride: 1.05, lift: .09, stance: .63 }
} as const
export type Gait = keyof typeof GAITS

export function gaitFor(magnitude: number, options: { block?: boolean; locked: boolean; sprint?: boolean; enemy: boolean; walk?: boolean }): Gait {
  if (magnitude <= .06) return 'idle'
  if (options.block || options.enemy) return 'combat'
  if (options.locked) return 'strafe'
  if (options.sprint) return 'sprint'
  return magnitude < .62 || options.walk ? 'walk' : 'run'
}

// The planted foot moves opposite the body at exactly its horizontal travel speed.
export function footPlant(phase: number, gait: Gait) {
  const { stride, lift, stance } = GAITS[gait]
  const reach = stride * stance
  const t = ((phase % 1) + 1) % 1
  if (t < stance) return { travel: reach * .5 - t * stride, height: 0 }
  const swing = (t - stance) / (1 - stance)
  return { travel: -reach * .5 + reach * swing * swing * (3 - 2 * swing), height: Math.sin(Math.PI * swing) ** 2 * lift }
}

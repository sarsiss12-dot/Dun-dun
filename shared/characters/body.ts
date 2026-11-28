export const REGIONS = ['head', 'torso', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg'] as const
export type Region = typeof REGIONS[number]
export type LimbState = 'healthy' | 'wounded' | 'lost'
export type Body = Record<Region, { state: LimbState; damage: number }>
export function createBody(): Body {
  return Object.fromEntries(REGIONS.map(region => [region, { state: 'healthy', damage: 0 }])) as Body
}

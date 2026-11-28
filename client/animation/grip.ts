import type { Kit } from '../../shared/characters/kit.js'

// The rig faces +Z. A character's anatomical right lies at -X.
export const ANATOMICAL_SIDE = { right: -1, left: 1 } as const
export const GRIP = {
  armor: { shoulder: -.34, elbow: -.89, outward: .16, forward: .95, rise: .26 },
  farmer: { shoulder: -.36, elbow: -.82, outward: .34, forward: .79, rise: .53 },
  drifter: { shoulder: -.24, elbow: -.74, outward: .20, forward: .96, rise: .15 },
  student: { shoulder: -.33, elbow: -.85, outward: .28, forward: .66, rise: .71 }
} satisfies Record<Kit, Record<string, number>>
export const SHIELD_GRIP = { idleShoulder: -.24, idleElbow: -.46, guardShoulder: -1.14, guardElbow: -.98 }

import type { Biome } from './dungeon-options.js'
import type { RoomKind } from './dungeon.js'

interface BiomePattern {
  eastOdds: readonly number[]
  branchRooms: readonly RoomKind[]
  piers: readonly { x:number; z:number; width:number; depth:number; height:number }[]
}
export const BIOME_PATTERNS = {
  ash:{eastOdds:[.5], branchRooms:['junction','start'], piers:[{x:-2.35,z:-2.62,width:.54,depth:.54,height:3.9}]},
  rot:{eastOdds:[.7,.67,.33], branchRooms:['combat','junction','elite'], piers:[{x:-2.36,z:-2.49,width:1.26,depth:.53,height:1.16},{x:2.27,z:2.41,width:.68,depth:.6,height:1.34}]},
  ritual:{eastOdds:[.22,.72,.38,.71], branchRooms:['elite','boss','junction'], piers:[{x:-2.36,z:-2.84,width:.71,depth:.71,height:3.8},{x:2.36,z:-2.84,width:.71,depth:.71,height:3.8}]},
  frost:{eastOdds:[.16,.16,.82], branchRooms:['elite','combat'], piers:[{x:-2.65,z:-2.42,width:.82,depth:.77,height:1.67},{x:2.95,z:2.25,width:.61,depth:.88,height:1.14}]},
  mine:{eastOdds:[.86,.87,.86,.20], branchRooms:['junction','combat','treasure'], piers:[{x:-2.81,z:1.29,width:.60,depth:.80,height:3.2},{x:2.75,z:1.29,width:.60,depth:.80,height:3.2}]},
  scarlet:{eastOdds:[.76,.24,.74,.24], branchRooms:['junction','boss','elite'], piers:[{x:-2.95,z:-2.39,width:.82,depth:.82,height:1.45},{x:2.82,z:-2.55,width:.57,depth:.48,height:1.18}]}
} as const satisfies Record<Biome,BiomePattern>

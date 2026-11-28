import type { EnemyRole } from '../combat/enemies.js'
import type { Dungeon } from './dungeon.js'
import { seededRandom } from './random.js'

export interface Vec2 { x: number; z: number }
export interface Vec3 extends Vec2 { y: number }
export interface Solid extends Vec2 { bottom?: number; width: number; depth: number; height: number }
export interface Prop extends Vec2 { y?: number; id: number; kind: 'urn' | 'barrel'; radius: number; height: number }
export const LAB_SEED = 42817
export const SPAWN = { x: 0, z: 7.4 }
export const ENEMY_SPAWNS = [{ x: 0.8, z: 0.3 }, { x: -4.9, z: -7.9 }]
export const FLOOR = { left: -9, right: 9, near: 12, far: -15 }
export const PILLARS = [-8.1, 8.1].flatMap(x => [-11, -5, 1, 7].map(z => ({ x, z, width: 1.28, depth: 1.24, height: 5.9 })))
export const SOLIDS: Solid[] = [
  ...PILLARS,
  { x: 0, z: -14.58, width: 6.1, depth: .16, height: 5.7 },
  { x: -9.35, z: -1.5, width: 0.7, depth: 28, height: 7 },
  { x: 9.35, z: -1.5, width: 0.7, depth: 28, height: 7 },
  { x: 0, z: 12.35, width: 19, depth: 0.7, height: 7 },
  { x: 0, z: -15.35, width: 19, depth: 0.7, height: 7 },
  { x: 0, z: -11.9, width: 3.2, depth: 1.9, height: 0.65 }
]
export function generateLab(seed = LAB_SEED) {
  const random = seededRandom(seed)
  const points = [[-1.25, 5.8], [3.5, 4.5], [4.9, -2.6], [-5.4, -2.4], [-5.9, -9.6], [4.9, -10.7], [5.7, 8.3]]
  const props: Prop[] = points.map(([x, z], id) => ({
    id, x: x + random() * .32 - .16, z: z + random() * .32 - .16,
    kind: id % 2 ? 'barrel' : 'urn', radius: id % 2 ? .42 : .32, height: id % 2 ? .95 : .8
  }))
  return { id: 'abyss.lab', seed, solids: SOLIDS, props, spawn: SPAWN, enemySpawns: ENEMY_SPAWNS }
}
export interface Lab {
  id: string; seed: number; solids: Solid[]; props: Prop[]; spawn: Vec2; enemySpawns: (Vec2 & { y?: number; role?: EnemyRole })[]
  dungeon?: Dungeon
}

import { stairTreads, support, type Ground } from './ground.js'
import { dungeonOptions, type DungeonOptions } from './dungeon-options.js'
import { seededRandom } from './random.js'
import type { Lab, Prop, Solid, Vec2 } from './lab.js'

export const DUNGEON_VERSION = 3
const SPACING = 12
const HALF = 4.8
const PASSAGE = 2.8
export type RoomKind = 'start' | 'combat' | 'corridor' | 'treasure' | 'trap' | 'junction' | 'secret' | 'elite' | 'exit' | 'boss'
export interface Cell extends Vec2 { id: number; kind: RoomKind; floor?: number }
export interface Link { from: number; to: number; lock?: number; secret?: boolean }
export interface DungeonEntity extends Vec2 { id: number; room: number; kind: 'door' | 'key' | 'chest' | 'trap' | 'exit' | 'secretWall'; lock?: number; solid?: Solid; y?: number; hazard?: Hazard }
export type Hazard = 'spikes' | 'darts' | 'curse'
export interface Dungeon {
  options: DungeonOptions
  seed: number; version: number; checksum: string; cells: Cell[]; links: Link[]; entities: DungeonEntity[]
  stairs: Solid[]; walls: Solid[]; ceilings: Solid[]; corridors: Solid[]; props: Prop[]; enemies: Lab['enemySpawns']; ground: Ground[]
}
export const roomAt = (dungeon: Dungeon | undefined, point: Vec2) => dungeon?.cells.find(cell =>
  Math.abs(point.x - cell.x) < HALF && Math.abs(point.z - cell.z) < HALF)
type Graph = Pick<Dungeon, 'cells' | 'links' | 'entities'>
const DIRECTIONS = [[1, 0], [0, -1], [-1, 0], [0, 1]] as const
const overlaps = (a: Vec2, b: Vec2) => Math.abs(a.x - b.x) < HALF * 2 && Math.abs(a.z - b.z) < HALF * 2
const connected = (links: Link[], a: number, b: number) => links.find(link =>
  (link.from === a && link.to === b) || (link.from === b && link.to === a))

export function validateDungeon(graph: Graph): string[] {
  const errors: string[] = []
  const { cells, links, entities } = graph
  const ids = new Set(cells.map(cell => cell.id))
  if (ids.size !== cells.length || cells[0]?.kind !== 'start' || cells.filter(cell => cell.kind === 'exit').length !== 1) errors.push('room identity')
  if (cells.some((cell, i) => cells.slice(i + 1).some(other => overlaps(cell, other)))) errors.push('overlapping rooms')
  const pairs = new Set<string>()
  for (const link of links) {
    const first = cells.find(cell => cell.id === link.from), second = cells.find(cell => cell.id === link.to)
    const pair = [link.from, link.to].sort((a,b) => a-b).join('-')
    if (!first || !second || Math.abs(first.x - second.x) + Math.abs(first.z - second.z) !== SPACING || pairs.has(pair)) errors.push('invalid corridor')
    pairs.add(pair)
    if (link.lock !== undefined && !entities.some(x => x.kind === 'key' && x.lock === link.lock)) errors.push('missing key')
  }
  const keys = new Set<number>(), reachable = new Set<number>([0])
  let changed = true
  while (changed) {
    changed = false
    for (const key of entities) if (key.kind === 'key' && key.lock !== undefined && reachable.has(key.room) && !keys.has(key.lock)) {
      keys.add(key.lock); changed = true
    }
    for (const link of links) {
      if (link.lock !== undefined && !keys.has(link.lock)) continue
      if (reachable.has(link.from) === reachable.has(link.to)) continue
      reachable.add(link.from); reachable.add(link.to); changed = true
    }
  }
  if (cells.some(cell => cell.kind !== 'secret' && !reachable.has(cell.id))) errors.push('unreachable route or key behind lock')
  for (const entity of entities) {
    const room = cells.find(cell => cell.id === entity.room)
    if (!room || (entity.kind !== 'door' && entity.kind !== 'secretWall' && (Math.abs(entity.x - room.x) >= HALF - .35 || Math.abs(entity.z - room.z) >= HALF - .35))) errors.push('entity outside room')
  }
  return errors
}
function topology(random: () => number, options: DungeonOptions): Graph {
  const cells: Cell[] = [{ id: 0, x: 0, z: 0, kind: 'start' }], links: Link[] = [], entities: DungeonEntity[] = []
  const push = (from: Cell, x: number, z: number, kind: RoomKind, lock?: number) => {
    const next = { id: cells.length, x, z, kind }
    cells.push(next); links.push({ from: from.id, to: next.id, lock, secret: kind === 'secret' || undefined })
    return next
  }
  const spine: RoomKind[] = ['combat', 'junction']
  const length = options.length === 'short' ? 0 : options.length === 'normal' ? 5 : 12
  for (let i = 0; i < length; i++) spine.push(i % 3 === 2 ? 'junction' : 'combat')
  spine.push('elite')
  if (options.length !== 'short') spine.push('boss')
  spine.push('exit')
  for (const kind of spine) {
    const last = cells.at(-1)!
    const [dx, dz] = DIRECTIONS[Math.floor(random() * 2)]
    push(last, last.x + dx * SPACING, last.z + dz * SPACING, kind)
  }
  const branches: RoomKind[] = ['treasure']
  if (options.traps !== 0) branches.push('trap')
  if (options.secrets) branches.push('secret')
  if (options.traps === 2) branches.push('trap')
  if (options.treasure === 2) branches.push('treasure')
  for (const [j, kind] of branches.entries()) {
    const candidates = cells.filter(room => !['secret', 'treasure', 'trap', 'exit'].includes(room.kind)).flatMap(origin => DIRECTIONS.map(([dx, dz]) => ({
      origin, x: origin.x + dx * SPACING, z: origin.z + dz * SPACING
    }))).filter(p => !cells.some(cell => cell.x === p.x && cell.z === p.z))
    if (!candidates.length) break
    const p = candidates[Math.floor(random() * candidates.length)]
    const branch = push(p.origin, p.x, p.z, kind, kind === 'treasure' ? 1 : undefined)
    const hazard = j >= 3 ? 'darts' : options.biome === 'ritual' ? 'curse' : options.biome === 'rot' ? 'darts' : 'spikes'
    entities.push({ id: 50 + j, room: branch.id, kind: kind === 'trap' ? 'trap' : 'chest', x: branch.x, z: branch.z - 1.8,
      hazard: kind === 'trap' ? hazard : undefined })
    if (kind === 'trap' && options.traps === 2) entities.push({ id: 70 + j, room: branch.id, kind: 'trap', x: branch.x + 2.2, z: branch.z + 1, hazard: hazard === 'curse' ? 'spikes' : 'curse' })
    if (kind === 'trap' && options.length !== 'short') {
      const other = cells.find(cell => cell.id !== p.origin.id && ['combat', 'junction', 'elite'].includes(cell.kind)
        && Math.abs(cell.x - branch.x) + Math.abs(cell.z - branch.z) === SPACING)
      if (other) links.push({ from: branch.id, to: other.id })
    }
  }
  entities.push({ id: 60, room: 0, kind: 'key', lock: 1, x: -1.5, z: -.95 })
  const exit = cells.find(cell => cell.kind === 'exit')!
  entities.push({ id: 61, room: exit.id, kind: 'exit', x: exit.x, z: exit.z - 1.8 })
  return { cells, links, entities }
}
export function generateDungeon(seed: number, settings?: Partial<DungeonOptions>): Dungeon {
  const number = seed >>> 0
  const options = dungeonOptions(settings)
  let graph = topology(seededRandom(number), options)
  for (let attempt = 1; attempt <= 3 && validateDungeon(graph).length; attempt++) graph = topology(seededRandom(number ^ (attempt * 127)), options)
  if (validateDungeon(graph).length) graph = topology(seededRandom(17), options)
  const { cells, links, entities } = graph
  const random = seededRandom(number ^ 0x1197af)
  const corridors: Solid[] = [], walls: Solid[] = [], ceilings: Solid[] = [], props: Prop[] = [], enemies: Dungeon['enemies'] = []
  const ground: Ground[] = []
  for (const cell of cells) cell.floor = options.floors === 2 && (cell.kind === 'elite' || cell.kind === 'boss' || cell.kind === 'exit') ? 1 : 0
  for (const cell of cells) {
    const y = (cell.floor ?? 0) * 1.1
    ground.push({ x: cell.x, z: cell.z, width: HALF * 2, depth: HALF * 2, y })
    ceilings.push({ ...cell, width: HALF * 2, depth: HALF * 2, bottom: y + 4.45, height: y + 5 })
    for (const [dx, dz] of DIRECTIONS) {
      const neighbour = cells.find(node => node.x === cell.x + dx * SPACING && node.z === cell.z + dz * SPACING)
      const link = neighbour && connected(links, cell.id, neighbour.id)
      const length = link ? HALF - PASSAGE / 2 : HALF * 2
      if (link) walls.push({ x: cell.x + dx * HALF, z: cell.z + dz * HALF, bottom: y + 3.05, height: y + 4.5,
        width: dx ? .38 : PASSAGE, depth: dz ? .38 : PASSAGE })
      for (const side of link ? [-1, 1] : [0]) {
        const offset = side * (PASSAGE / 2 + length / 2)
        walls.push({ x: cell.x + dx * HALF + dz * offset, z: cell.z + dz * HALF + dx * offset, bottom: y - .12, height: y + 4.5,
          width: dx ? .38 : length + .26, depth: dz ? .38 : length + .26 })
      }
    }
    if (cell.kind === 'combat' || cell.kind === 'elite') enemies.push({ x: cell.x + 1.45 + random() * .52, z: cell.z - 1.2, y,
      role: cell.kind === 'elite' && options.length !== 'short' ? 'brute' :
        cell.id > 1 && options.biome === 'ritual' ? 'mage' : cell.id > 1 && options.biome === 'rot' ? 'archer' : undefined })
    if (cell.kind === 'boss') enemies.push({ x: cell.x, z: cell.z - 1.4, y, role: 'boss' })
    if (options.encounters === 2 && (cell.kind === 'combat' || cell.kind === 'elite')) enemies.push({ x: cell.x - 1.8, z: cell.z - 2.4, y, role: cell.kind === 'elite' ? 'archer' : undefined })
    props.push({ id: cell.id, kind: cell.id % 2 ? 'barrel' : 'urn',
      x: cell.x - 2.8 + random() * .44, z: cell.z + 2.28 + random() * .32, radius: .4, height: y + .83, y })
  }
  for (const [index, link] of links.entries()) {
    const a = cells[link.from], b = cells[link.to], byX = a.x !== b.x
    const center = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }
    const length = SPACING - HALF * 2 + .24
    const ya = (a.floor ?? 0) * 1.1, yb = (b.floor ?? 0) * 1.1, mid = (ya + yb) / 2
    const sign = byX ? Math.sign(b.x - a.x) : Math.sign(b.z - a.z)
    const slope = (yb - ya) * sign / (SPACING - HALF * 2)
    const hall = { ...center, width: byX ? length : PASSAGE, depth: byX ? PASSAGE : length, height: mid + 3.08 }
    ground.push({ ...hall, y: mid, sx: byX ? slope : 0, sz: byX ? 0 : slope, ...(slope ? {steps:8} : {}) })
    corridors.push(hall)
    ceilings.push({ ...hall, bottom: Math.max(ya,yb) + 3.05, height: Math.max(ya,yb) + 3.55 })
    for (const side of [-1, 1]) walls.push({ ...center,
      x: center.x + (byX ? 0 : side * PASSAGE / 2), z: center.z + (byX ? side * PASSAGE / 2 : 0),
      width: byX ? length : .31, depth: byX ? .31 : length, bottom: Math.min(ya,yb) - .12, height: Math.max(ya,yb) + 3.18 })
    if (link.secret || link.lock !== undefined || index % 3 === 1) entities.push({ ...center, id: 100 + index, room: link.from, kind: link.secret ? 'secretWall' : 'door', lock: link.lock, y: mid,
      solid: { ...center, width: byX ? (link.secret ? .36 : .19) : PASSAGE, depth: byX ? PASSAGE : (link.secret ? .36 : .19), bottom: Math.min(ya,yb), height: mid + 3.05 } })
  }
  for (const e of entities) e.y ??= support(ground,e.x,e.z) ?? 0
  const serialized = JSON.stringify([DUNGEON_VERSION, number, options, cells, links, entities, props, enemies, walls, ceilings, corridors, ground])
  let hash = 2166136261
  for (let i = 0; i < serialized.length; i++) hash = Math.imul(hash ^ serialized.charCodeAt(i), 16777619)
  const stairs = ground.flatMap(stairTreads)
  return { stairs, options, version: DUNGEON_VERSION, seed: number, checksum: (hash >>> 0).toString(16).padStart(8,'0'),
    cells, links, entities, walls, ceilings, props, corridors, enemies, ground }
}
export function dungeonLab(seed: number, options?: Partial<DungeonOptions>): Lab {
  const dungeon = generateDungeon(seed, options)
  return { id: 'abyss.dungeon', seed: dungeon.seed, solids: dungeon.walls, props: dungeon.props, dungeon,
    spawn: { x: 0, z: 2.7 }, enemySpawns: dungeon.enemies }
}

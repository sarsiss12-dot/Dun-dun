import * as T from 'three'
import { seededRandom } from '../../shared/world/random.js'
import type { Dungeon, DungeonEntity } from '../../shared/world/dungeon.js'
import type { Simulation } from '../../shared/combat/simulation.js'
import type { Solid, Vec2 } from '../../shared/world/lab.js'
import { barrel, urn } from '../assets/decor.js'
import { Batch, mesh, paint, slab } from '../assets/geometry.js'
import { materials } from '../assets/materials.js'
import type { Quality } from './quality.js'

interface Chunk extends Vec2 { group: T.Group; batch: Batch; dress?: T.Group }
interface Mechanism { entity: DungeonEntity; mesh: T.Object3D; lamp?: T.MeshBasicMaterial; spikes?: T.Group }

export class DungeonView {
  readonly group = new T.Group()
  private readonly surface = materials()
  private readonly chunks: Chunk[] = []
  private readonly props = new Map<number, T.Object3D>()
  private readonly mechanisms: Mechanism[] = []
  private readonly sources: T.Mesh[] = []
  private readonly lights = Array.from({ length: 4 }, () => new T.PointLight(0xff9a51, 0, 12, 2))
  private readonly stain = new T.MeshStandardMaterial({ color: 0x391d1c, roughness: .95 })
  private readonly ember = new T.MeshBasicMaterial({ color: 0xffa34d })
  private readonly random: () => number

  constructor(readonly dungeon: Dungeon) {
    this.random = seededRandom(dungeon.seed ^ 41671)
    this.group.add(...this.lights)
    for (const cell of dungeon.cells) {
      const chunk = this.chunk(cell)
      this.floor(chunk, 9.6, 9.6, 4.51, 5)
      const dress = chunk.dress = new T.Group()
      chunk.group.add(dress)
      this.dress(dress, cell.x, cell.z, cell.kind === 'secret' || cell.kind === 'exit')
      const fire = mesh(chunk.group, new T.IcosahedronGeometry(.17, 0), this.ember, cell.x + 2.35, 2.11, cell.z - 2.2)
      fire.scale.y = 2
      mesh(chunk.group, new T.CylinderGeometry(.24, .08, .20, 8), this.surface.iron, fire.position.x, 1.9, fire.position.z)
      mesh(chunk.group, new T.CylinderGeometry(.06, .15, 1.91, 8), this.surface.iron, fire.position.x, .92, fire.position.z)
      this.sources.push(fire)
    }
    for (const [i, hall] of dungeon.corridors.entries()) {
      const chunk = this.chunk(hall)
      this.floor(chunk, hall.width, hall.depth, hall.height, 2)
      const link = dungeon.links[i], origin = dungeon.cells[link.from]
      const east = origin.x !== dungeon.cells[link.to].x
      for (const sign of [-1, 1]) {
        const pier = slab(.23, 2.74, .28, .026, this.random)
        chunk.batch.solid(pier, this.surface.trim, hall.x + (east ? 0 : sign * 1.47), 1.37, hall.z + (east ? sign * 1.47 : 0))
      }
      const arch = new T.TorusGeometry(1.48, .13, 6, 16, Math.PI)
      chunk.batch.solid(paint(arch, .7), this.surface.trim, hall.x, 1.57, hall.z, 0, east ? Math.PI / 2 : 0)
    }
    for (const wall of dungeon.walls) this.masonry(this.nearest(wall), wall)
    for (const chunk of this.chunks) chunk.batch.build(chunk.group)
    for (const prop of dungeon.props) this.props.set(prop.id, (prop.kind === 'urn' ? urn : barrel)(this.nearest(prop).group, this.surface, prop.x, prop.z))
    for (const item of dungeon.entities) this.place(item)
  }
  private chunk(point: Vec2): Chunk {
    const chunk = { x: point.x, z: point.z, group: new T.Group(), batch: new Batch() }
    this.group.add(chunk.group)
    this.chunks.push(chunk)
    return chunk
  }
  private nearest(point: Vec2) {
    return this.chunks.reduce((a, b) => Math.hypot(a.x - point.x, a.z - point.z) < Math.hypot(b.x - point.x, b.z - point.z) ? a : b)
  }
  private floor(chunk: Chunk, width: number, depth: number, ceiling: number, n: number) {
    const w = width / n, d = depth / n
    chunk.batch.solid(paint(new T.BoxGeometry(width, .21, depth), .47), this.surface.floor, chunk.x, -.121, chunk.z)
    chunk.batch.solid(paint(new T.BoxGeometry(width, .18, depth), .55), this.surface.stone, chunk.x, ceiling + .042, chunk.z)
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
      const tile = slab(w - .019, d - .023, .12, .019, this.random, { axis: 2, direction: 1 })
      chunk.batch.solid(tile, this.surface.floor, chunk.x + (x - (n-1)/2) * w, -.064, chunk.z + (z - (n-1)/2) * d, -Math.PI / 2)
    }
  }
  private masonry(chunk: Chunk, wall: Solid) {
    const alongX = wall.width > wall.depth, long = alongX ? wall.width : wall.depth, deep = alongX ? wall.depth : wall.width
    const yaw = alongX ? 0 : Math.PI / 2
    const bottom = wall.bottom ?? 0, height = wall.height - bottom
    chunk.batch.solid(paint(new T.BoxGeometry(long, height, deep - .07), .49), this.surface.stone, wall.x, bottom + height / 2, wall.z, 0, yaw)
    const rows = Math.ceil(height / .71), h = height / rows
    for (let row = 0; row < rows; row++) {
      let offset = -long / 2
      while (long / 2 - offset > .08) {
        const remaining = long / 2 - offset
        const size = Math.min(remaining, (row % 2 ? .64 : 1.01) + this.random() * .56)
        const middle = offset + size / 2
        offset += size
        if (size < .08) continue
        chunk.batch.solid(slab(size - .020, h - .021, deep, .029, this.random), this.surface.stone,
          wall.x + (alongX ? middle : 0), bottom + h * (row + .5), wall.z + (alongX ? 0 : middle), 0, yaw)
      }
    }
  }
  private dress(group: T.Group, x: number, z: number, ritual: boolean) {
    const batch = new Batch()
    for (let i = 0; i < 8; i++) {
      const px = x + 2.2 + this.random() * 1.8, pz = z + 2.1 + this.random() * 1.6
      batch.solid(new T.IcosahedronGeometry(.11 + this.random() * .17, 0), i % 3 ? this.surface.moss : this.surface.soot, px, .06, pz)
      batch.solid(new T.CylinderGeometry(.10 + this.random() * .18, .18, .01, 7), this.stain, px - .56, .009, pz + .21)
    }
    for (let i = 0; i < 5; i++) {
      batch.solid(new T.CylinderGeometry(.042, .053, .34, 7), this.surface.bone, x + 3.24 + i * .12, .065, z + 2.87, 0, i * .14, 1.54)
      batch.solid(new T.TorusGeometry(.09, .025, 6, 10), this.surface.iron, x - 3.38, 2.87 - i * .14, z - 3.37, 0, i % 2 ? Math.PI / 2 : 0)
    }
    batch.solid(new T.SphereGeometry(.17, 10, 7).scale(1,.87,.86), this.surface.bone, x + 3.48, .145, z + 3.25)
    for (const sign of [-1, 1]) batch.solid(new T.SphereGeometry(.048, 6, 5), this.surface.soot, x + 3.48 + sign * .064, .17, z + 3.38)
    const cloth = new T.PlaneGeometry(.92, 1.52, 6, 7)
    const v = cloth.getAttribute('position')
    for (let i = 0; i < v.count; i++) v.setXYZ(i, v.getX(i), v.getY(i) + (v.getY(i) < -.7 ? Math.abs(Math.sin(i * 1.23)) * .26 : 0), Math.sin(i * .92) * .056)
    cloth.computeVertexNormals()
    batch.solid(cloth, this.surface.cloth, x + 3.77, 2.75, z - 3.47)
    if (ritual) {
      batch.solid(new T.TorusGeometry(.8, .042, 7, 24), this.surface.gold, x, .023, z - 2.5, -Math.PI / 2)
      batch.solid(new T.ConeGeometry(.16, .41, 5), this.surface.magic, x - .64, .27, z - 3.22)
    }
    batch.build(group)
  }
  private place(entity: DungeonEntity) {
    const root = new T.Group()
    root.position.set(entity.x, 0, entity.z)
    this.nearest(entity).group.add(root)
    const m = this.surface
    const entry: Mechanism = { entity, mesh: root }
    if (entity.solid) {
      const solid = entity.solid
      root.rotation.y = solid.width < solid.depth ? Math.PI / 2 : 0
      const batch = new Batch()
      for (let i = 0; i < 11; i++) {
        const x = (i - 5) * .25
        batch.solid(new T.BoxGeometry(.242, 3.05, .15), m.wood, x, 1.525, 0)
        for (const y of [.49, 2.16]) batch.solid(new T.IcosahedronGeometry(.049, 0), m.iron, x, y, .11)
      }
      for (const y of [.49, 2.16]) batch.solid(new T.BoxGeometry(2.78, .14, .195), m.iron, 0, y, 0)
      batch.build(root)
      mesh(root, new T.TorusGeometry(.12, .027, 7, 16), entity.lock ? m.gold : m.iron, .82, 1.27, .121)
    } else if (entity.kind === 'trap') {
      mesh(root, slab(1.71, .12, 1.71, .04, this.random), m.trim, 0, -.025, 0)
      entry.lamp = new T.MeshBasicMaterial({ color: 0x934130 })
      mesh(root, new T.RingGeometry(.73, .86, 24).rotateX(-Math.PI / 2), entry.lamp, 0, .048, 0)
      const batch = new Batch()
      entry.spikes = new T.Group()
      root.add(entry.spikes)
      for (const x of [-.43, 0, .43]) for (const z of [-.44, 0, .44]) batch.solid(new T.ConeGeometry(.079, .74, 5), m.iron, x, .37, z)
      batch.build(entry.spikes)
    } else if (entity.kind === 'key') {
      mesh(root, new T.TorusGeometry(.14, .027, 8, 18), m.gold, 0, .21, 0)
      mesh(root, new T.BoxGeometry(.05, .27, .05), m.gold, 0, .23, 0).rotation.z = -.96
    } else if (entity.kind === 'chest') {
      mesh(root, new T.BoxGeometry(.93, .49, .64), m.wood, 0, .27, 0)
      const lid = mesh(root, new T.BoxGeometry(1, .16, .71), m.wood, 0, .582, 0)
      lid.name = 'lid'
      for (const sign of [-1, 1]) mesh(root, new T.BoxGeometry(.09, .53, .675), m.iron, sign * .36, .31, 0)
      mesh(root, new T.BoxGeometry(.15, .18, .075), m.gold, 0, .43, .37)
    } else {
      mesh(root, new T.TorusGeometry(.72, .072, 8, 26), m.magic, 0, 1.1, 0)
      mesh(root, new T.TorusGeometry(.49, .028, 6, 22), m.gold, 0, 1.1, .035)
      mesh(root, slab(1.6, .19, .88, .065, this.random), m.trim, 0, .063, 0)
    }
    this.mechanisms.push(entry)
  }
  update(sim: Simulation, camera: T.Vector3, time: number, quality: Quality) {
    this.stain.visible = quality.blood > 0
    for (const chunk of this.chunks) {
      chunk.group.visible = (chunk.x - camera.x) ** 2 + (chunk.z - camera.z) ** 2 <= 21 ** 2
      if (chunk.dress) chunk.dress.visible = quality.decor
    }
    for (const [id, object] of this.props) object.visible = !sim.broken.has(id)
    const phase = sim.tick % 150
    for (const { entity, mesh, lamp, spikes } of this.mechanisms) {
      const open = sim.open.has(entity.id)
      if (entity.kind === 'door' || entity.kind === 'key') mesh.visible = !open
      if (entity.kind === 'chest') mesh.getObjectByName('lid')!.rotation.x = open ? -.72 : 0
      if (lamp && spikes) {
        lamp.color.setHex(phase >= 75 ? 0xff6635 : 0x934130)
        spikes.visible = phase >= 108 && phase <= 131
      }
    }
    const close = this.sources.map((source, i) => ({ source, i, distance: source.position.distanceToSquared(camera) }))
      .filter(value => value.distance < 16 ** 2).sort((a, b) => a.distance - b.distance)
    const count = Math.min(close.length, quality.lights, this.lights.length)
    this.lights.forEach((light, i) => {
      light.visible = i < count
      if (!light.visible) return
      light.position.copy(close[i].source.position)
      light.intensity = 96 + 12 * Math.sin(time * 12 + close[i].i * 2.7)
    })
    return count
  }
}

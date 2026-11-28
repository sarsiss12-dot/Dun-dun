import * as T from 'three'
import { PILLARS } from '../../shared/world/lab.js'
import { seededRandom } from '../../shared/world/random.js'
import { Batch, lathe, mesh, paint, slab, tube } from './geometry.js'
import type { SurfaceLibrary } from './materials.js'

export function buildHall(group: T.Group, m: SurfaceLibrary, seed: number) {
  const rng = seededRandom(seed)
  const stonework = new Batch()
  const trimwork = new Batch()
  const tileVariants = Array.from({ length: 7 }, () => slab(.896 + rng() * .065, .897 + rng() * .065, .12, .045, rng, { axis: 2, direction: 1 }).rotateX(-Math.PI / 2))
  const counts = tileVariants.map(() => 0)
  const matrix = new T.Matrix4()
  const tint = new T.Color()
  const tiles = tileVariants.map(geometry => new T.InstancedMesh(geometry, m.floor, 18 * 27))
  for (let ix = 0; ix < 18; ix++) for (let iz = 0; iz < 27; iz++) {
    const variant = Math.floor(rng() * tiles.length)
    matrix.makeRotationY(Math.floor(rng() * 4) * Math.PI / 2)
    matrix.setPosition(ix - 8.5, -.055 + rng() * .025, iz - 14.5)
    const instance = counts[variant]++
    tiles[variant].setMatrixAt(instance, matrix)
    tint.setRGB(.78 + rng() * .18, .76 + rng() * .21, .75 + rng() * .25)
    tiles[variant].setColorAt(instance, tint)
  }
  tiles.forEach((tile, i) => { tile.count = counts[i]; tile.receiveShadow = true; group.add(tile) })
  mesh(group, new T.PlaneGeometry(18.1, 27.1), m.soot, 0, -.12, -1.5).rotation.x = -Math.PI / 2
  for (const x of [-9.04, 9.04]) {
    for (let row = 0; row < 12; row++) {
      let along = -15.15
      while (along < 12.1) {
        const w = Math.min(12.15 - along, .91 + rng() * .88)
        if (w < .09) break
        stonework.solid(slab(w - .047, .598, .47, .068, rng, { axis: 2, direction: x < 0 ? 1 : -1 }), m.stone, x + rng() * .055, .32 + row * .635, along + w / 2, 0, Math.PI / 2)
        along += w
      }
    }
  }
  for (const z of [-15.15, 12.15]) {
    for (let row = 0; row < 12; row++) {
      let along = -9.1
      while (along < 9.05) {
        const w = Math.min(9.1 - along, 1.1 + rng() * .83)
        if (w < .09) break
        stonework.solid(slab(w - .05, .595, .44, .074, rng, { axis: 2, direction: z < 0 ? 1 : -1 }), m.stone, along + w / 2, .32 + row * .635, z)
        along += w
      }
    }
  }
  for (const pillar of PILLARS) {
    const { x, z } = pillar
    for (let level = 0; level < 3; level++) {
      trimwork.solid(slab(1.54 - level * .12, .23, 1.48 - level * .12, .083, rng), m.trim, x, .14 + level * .21, z)
    }
    for (let level = 0; level < 9; level++) {
      const geo = lathe([[.59, 0], [.59, .04], [.54, .095], [.53, .52], [.57, .548], [.57, .58]], 10)
      trimwork.solid(paint(geo, .71 + rng() * .18), m.trim, x, .61 + level * .57, z, 0, level * .045)
    }
    trimwork.solid(slab(1.52, .3, 1.48, .08, rng), m.trim, x, 5.84, z)
    trimwork.solid(slab(1.68, .18, 1.63, .07, rng), m.trim, x, 6.06, z)
  }

  function arch(cx: number, cy: number, cz: number, radius: number, rise: number, side: boolean, pieces: number) {
    for (let i = 0; i < pieces; i++) {
      const a = Math.PI * (i + .5) / pieces
      const x = Math.cos(a) * radius, y = Math.sin(a) * rise
      const tangent = Math.atan2(Math.cos(a) * rise, -Math.sin(a) * radius)
      const width = Math.hypot(Math.sin(a) * radius, Math.cos(a) * rise) * Math.PI / pieces
      const geo = slab(width - .047, i === (pieces - 1) / 2 ? .46 : .38, .66, .046, rng).rotateZ(tangent)
      trimwork.solid(geo, m.trim, cx + (side ? 0 : x), cy + y, cz + (side ? x : 0), 0, side ? -Math.PI / 2 : 0)
    }
  }

  for (const x of [-8.64, 8.64]) for (const z of [-8, -2, 4, 9.5]) {
    arch(x, 4.55, z, 2.47, 1.78, true, 13)
    for (const offset of [-2.46, 2.46]) for (let i = 0; i < 7; i++) {
      trimwork.solid(slab(.33, .58, .34, .041, rng), m.trim, x, .31 + i * .61, z + offset, 0, Math.PI / 2)
    }
  }
  for (const z of [-11, -5, 1, 7]) arch(0, 5.96, z, 8.12, 2.6, false, 29)
  // Curved ceiling courses sit behind the transverse ribs and close the vault.
  for (let row = 0; row < 14; row++) for (let i = 0; i < 18; i++) {
    const a = Math.PI * (i + .5) / 18
    const x = Math.cos(a) * 8.63
    const y = 6.02 + Math.sin(a) * 2.93
    const tangent = Math.atan2(Math.cos(a) * 2.93, -Math.sin(a) * 8.63)
    const width = Math.hypot(Math.sin(a) * 8.63, Math.cos(a) * 2.93) * Math.PI / 18
    const brick = slab(width + .025, .23, 1.923, .045, rng, { axis: 1, direction: 1 }).rotateZ(tangent)
    stonework.solid(brick, m.stone, x, y, -14.5 + row * 1.92)
  }
  arch(0, 3.54, -14.65, 3.12, 2.69, false, 19)
  arch(0, 3.54, -14.22, 3.49, 2.94, false, 21)
  for (const x of [-3.1, 3.1, -3.54, 3.54]) for (let row = 0; row < 6; row++) {
    trimwork.solid(slab(.38, .56, .64, .052, rng), m.trim, x, .3 + row * .59, -14.45)
  }
  for (let i = 0; i < 4; i++) {
    trimwork.solid(slab(4.15 - i * .53, .18, .55, .055, rng), m.trim, 0, .09 + i * .166, -10.9 - i * .41)
  }
  trimwork.solid(slab(3.05, .58, 1.78, .11, rng), m.trim, 0, .31, -11.9)
  for (let i = -14; i <= 14; i++) {
    const x = i * .2
    const top = 3.54 + Math.sqrt(1 - (x / 3.12) ** 2) * 2.69
    const height = top - .22
    stonework.solid(new T.CylinderGeometry(.035, .044, height, 6), m.iron, x, height / 2, -14.58)
  }
  for (const y of [.62, 2.6, 3.5, 4.65]) {
    const width = y < 3.54 ? 5.8 : 6.14 * Math.sqrt(1 - ((y - 3.54) / 2.69) ** 2)
    stonework.solid(new T.BoxGeometry(width, .09, .085), m.iron, 0, y, -14.46)
  }
  for (const x of [-6.62, 6.62]) {
    arch(x, 2.05, -14.57, .95, 1.1, false, 9)
    for (let i = -3; i <= 3; i++) {
      stonework.solid(new T.BoxGeometry(.236, 2.34 - Math.abs(i) * .064, .2), m.wood, x + i * .25, 1.19, -14.72)
    }
    for (let y of [.54, 1.74]) stonework.solid(new T.BoxGeometry(1.82, .094, .055), m.iron, x, y, -14.58)
  }
  for (const x of [-3.38, 3.38]) for (let i = 0; i < 12; i++) {
    const z = 10.5 - i * 2
    trimwork.solid(slab(.16, 1.83, .055, .022, rng), m.trim, x, -.005, z, -Math.PI / 2)
    const motif = new T.BoxGeometry(.108, .035, .108).rotateY(Math.PI / 4)
    trimwork.solid(motif, m.gold, x, .011, z - .92)
  }
  stonework.build(group)
  trimwork.build(group)
}

export function altar(group: T.Group, m: SurfaceLibrary) {
  const stand = mesh(group, paint(lathe([[.98, .61], [.98, .71], [.78, .8], [.73, .93], [.55, 1.07],
    [.5, 1.5], [.66, 1.65], [.97, 1.77], [1.03, 1.88], [.99, 1.99], [.83, 2.01], [.69, 1.91], [0, 1.89]], 12), .94), m.trim, 0, 0, -12.22)
  stand.castShadow = true
  const lines = new Batch()
  for (const radius of [1.37, 2.34, 2.46]) {
    lines.solid(new T.TorusGeometry(radius, .019, 5, 72), m.gold, 0, .028, -6.8, -Math.PI / 2)
  }
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6
    lines.solid(new T.BoxGeometry(.1, .02, .43), m.gold, Math.sin(a) * 2.07, .028, -6.8 + Math.cos(a) * 2.07, 0, a)
    const points = [[0, .03, -.22], [.13, .03, 0], [0, .03, .22], [-.13, .03, 0], [0, .03, -.22]] as [number, number, number][]
    lines.solid(tube(points, .011, 4), m.gold, Math.sin(a) * 1.63, 0, -6.8 + Math.cos(a) * 1.63, 0, a)
  }
  lines.build(group)
}

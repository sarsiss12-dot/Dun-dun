import * as T from 'three'
import { seededRandom } from '../../shared/world/random.js'
import { Batch, lathe, mesh, paint, tube } from './geometry.js'
import { dressGrimdark } from './grime.js'
import { ART, type Style, type SurfaceLibrary } from './materials.js'

export function urn(parent: T.Object3D, m: SurfaceLibrary, x: number, z: number) {
  const root = new T.Group()
  root.position.set(x, 0, z)
  parent.add(root)
  mesh(root, lathe([[.15, 0], [.2, .07], [.18, .12], [.27, .27], [.31, .39], [.28, .53],
    [.19, .63], [.15, .7], [.2, .71], [.205, .75], [.17, .76], [.145, .72], [.14, .63], [.13, .58]], 26), m.cloth).castShadow = true
  for (const [r, y] of [[.296, .37], [.295, .462], [.194, .716], [.192, .09]]) {
    mesh(root, new T.TorusGeometry(r, .013, 6, 24), m.gold, 0, y, 0).rotation.x = Math.PI / 2
  }
  return root
}
export function barrel(parent: T.Object3D, m: SurfaceLibrary, x: number, z: number) {
  const root = new T.Group()
  root.position.set(x, 0, z)
  parent.add(root)
  const parts = new Batch()
  const ring = 13
  for (let j = 0; j < ring; j++) {
    const a = j * Math.PI * 2 / ring
    const arc = new T.LatheGeometry([[.30, .02], [.33, .15], [.37, .41], [.37, .62], [.32, .84], [.29, .94]]
      .map(([r, y]) => new T.Vector2(r, y)), 3, 0, Math.PI * 2 / ring - .025)
    parts.solid(arc, m.wood, 0, 0, 0, 0, a)
  }
  for (const [r, y] of [[.316, .10], [.37, .31], [.367, .66], [.318, .85]]) {
    parts.solid(lathe([[r, -.029], [r + .01, -.023], [r + .013, .028], [r, .036]], 24), m.iron, 0, y, 0)
  }
  parts.solid(new T.CylinderGeometry(.296, .296, .045, 20), m.wood, 0, .921, 0)
  parts.build(root)
  root.traverse(obj => { if (obj instanceof T.Mesh) obj.castShadow = true })
  return root
}

function banner(batch: Batch, m: SurfaceLibrary, x: number, z: number, yaw: number, seed: number) {
  const width = 1.25, length = 2.7
  const geo = new T.PlaneGeometry(width, length, 16, 22)
  const position = geo.getAttribute('position')
  for (let i = 0; i < position.count; i++) {
    const xx = position.getX(i), y = position.getY(i), t = .5 - y / length
    position.setXYZ(i, xx * (1 - .05 * t), y + Math.max(0, t - .72) * (Math.abs(xx) * 1.5 + Math.max(0, Math.sin(xx * 39 + seed)) * 1.8),
      Math.sin(xx * 15 + t * 3 + seed) * .048 * (t + .15))
  }
  geo.computeVertexNormals()
  batch.solid(geo, m.cloth, x, 3.86, z, 0, yaw)
  const mark: [number, number, number][] = [[0, -.48, .07], [.29, -.04, .07], [0, .52, .07], [-.29, -.04, .07], [0, -.48, .07]]
  batch.solid(tube(mark, .018, 5), m.gold, x, 3.85, z, 0, yaw)
  for (const xx of [-.47, .47]) {
    const border = tube([[xx, 1.36, .055], [xx, .45, .055], [xx, -.42, .068], [xx, -1.14, .068]], .014, 4)
    batch.solid(border, m.gold, x, 3.85, z, 0, yaw)
  }
  batch.solid(new T.CylinderGeometry(.037, .037, 1.67, 10).rotateZ(Math.PI / 2), m.gold, x, 5.2, z, 0, yaw)
}

function crystal(batch: Batch, m: SurfaceLibrary, x: number, y: number, z: number, scale: number, rng: () => number) {
  const radius = (.14 + rng() * .14) * scale
  const geo = lathe([[radius * .62, 0], [radius, scale * .22], [radius * .77, scale * .86], [0, scale]], 5)
  batch.solid(geo, m.magic, x, y, z, (rng() - .5) * .51, rng() * Math.PI, (rng() - .5) * .59)
}

export function dressHall(group: T.Group, m: SurfaceLibrary, seed: number) {
  const rng = seededRandom(seed ^ 8357)
  const common = new Batch()
  const extra = new T.Group()
  group.add(extra)
  const variations = { A: new T.Group(), B: new T.Group(), C: new T.Group() }
  group.add(...Object.values(variations))
  const torches: { flame: T.Mesh; light: T.PointLight; aura: T.Sprite; index: number }[] = []
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(32, 32, 1, 32, 32, 31)
  gradient.addColorStop(0, 'rgba(255,222,163,.84)')
  gradient.addColorStop(.26, 'rgba(255,172,73,.43)')
  gradient.addColorStop(1, 'rgba(255,85,30,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 64, 64)
  const glow = new T.CanvasTexture(canvas)
  const auraMaterial = new T.SpriteMaterial({ map: glow, transparent: true, blending: T.AdditiveBlending, depthWrite: false })
  const fireGeo = lathe([[.018, 0], [.078, .07], [.121, .16], [.099, .24], [.07, .31], [.044, .37], [.024, .42], [0, .49]], 16)
  const firePositions = fireGeo.getAttribute('position')
  const fireColors: number[] = []
  for (let i = 0; i < firePositions.count; i++) {
    const [x, y, z] = [firePositions.getX(i), firePositions.getY(i), firePositions.getZ(i)]
    firePositions.setX(i, x + Math.sin(y * 8.1) * y * .22)
    firePositions.setZ(i, z + y * y * .38)
    fireColors.push(1, .96 - y * .83, .89 - y * 1.1)
  }
  fireGeo.setAttribute('color', new T.Float32BufferAttribute(fireColors, 3))
  for (const x of [-6.92, 6.92]) for (const z of [7.12, 1.1, -4.92, -10.95]) {
    const y = 2.7
    common.solid(lathe([[.055, -.49], [.048, -.08], [.11, .02], [.145, .095], [.158, .143], [.105, .17]], 12), m.iron, x, y, z)
    common.solid(tube([[x * 1.1, y - .51, z], [x, y - .37, z], [x, y - .22, z]], .046), m.iron, 0, 0, 0)
    common.solid(new T.TorusGeometry(.133, .019, 6, 16), m.gold, x, y + .134, z, Math.PI / 2)
    const flame = mesh(group, fireGeo, m.flame, x, y + .12, z)
    const aura = new T.Sprite(auraMaterial)
    aura.position.set(x, y + .32, z)
    aura.scale.set(1.35, 1.62, 1)
    group.add(aura)
    const light = new T.PointLight(0xffa96d, 31, 10, 2)
    light.position.set(x, y + .42, z)
    group.add(light)
    torches.push({ flame, aura, light, index: torches.length })
  }
  for (const x of [-4.74, 4.74]) banner(common, m, x, -14.68, 0, x)
  const scatter = new Batch()
  for (let i = 0; i < 90; i++) {
    const s = .07 + rng() * .18
    const x = (rng() > .5 ? 1 : -1) * (5.7 + rng() * 3)
    const z = 10 - rng() * 24
    scatter.solid(paint(new T.DodecahedronGeometry(s).scale(1.3, .54, .91), .61 + rng() * .32), m.trim, x, s * .16, z, 0, rng() * 6)
  }
  for (const [x, z] of [[-6.1, 2.5], [6.4, -4], [-7.5, -10], [7.2, 8]]) {
    scatter.solid(new T.SphereGeometry(.16, 10, 7).scale(.9, 1.02, 1.1), m.gold, x, .18, z)
    for (let k = 0; k < 3; k++) {
      scatter.solid(new T.CapsuleGeometry(.035, .22, 3, 5), m.gold, x + (rng() - .5) * .6, .075, z + (rng() - .5) * .56, Math.PI / 2, rng() * 2)
    }
  }
  for (const x of [-8.25, 8.25]) {
    for (let k = 0; k < 13; k++) scatter.solid(new T.TorusGeometry(.11, .02, 5, 10).scale(.72, 1.32, 1),
      m.iron, x, 5.75 - k * .19, -9.9, 0, k % 2 ? Math.PI / 2 : .25)
    const webMat = new T.MeshBasicMaterial({ color: 0xb3c1c9, transparent: true, opacity: .34, depthWrite: false })
    const web = new Batch()
    for (let k = 0; k <= 5; k++) {
      const a = k / 5 * Math.PI / 2
      web.solid(tube([[x, 4.95, 10.9], [x - Math.sign(x) * Math.cos(a) * .9, 4.95 - Math.sin(a) * 1.45, 10.9]], .007, 3), webMat, 0, 0, 0)
    }
    for (let k = 1; k <= 4; k++) {
      const pts = Array.from({ length: 6 }, (_, i): [number, number, number] => {
        const a = i / 5 * Math.PI / 2
        return [x - Math.sign(x) * Math.cos(a) * k * .2, 4.95 - Math.sin(a) * k * .33, 10.9]
      })
      web.solid(tube(pts, .007, 3), webMat, 0, 0, 0)
    }
    web.build(extra)
  }
  scatter.build(extra)
  common.build(group)
  const medieval = new Batch(), painted = new Batch(), arcane = new Batch()
  for (const x of [-4.4, 4.4]) {
    medieval.solid(new T.CylinderGeometry(.31, .39, .62, 9), m.wood, x, .31, -10.9)
    medieval.solid(lathe([[.39, 0], [.4, .064], [.31, .14], [.29, .16]], 16), m.iron, x, .59, -10.9)
    banner(painted, m, x * 1.97, -5.9, -Math.sign(x) * Math.PI / 2, x)
    for (let i = 0; i < 25; i++) {
      const grass = new T.ConeGeometry(.075 + rng() * .065, .19 + rng() * .31, 4)
      painted.solid(grass, m.moss, x * (1.2 + rng() * .65), .12, -11 + rng() * 7, .25, rng() * 6, -.45 + rng() * .9)
    }
    for (let i = 0; i < 10; i++) crystal(arcane, m, x + (rng() - .5) * 1.45, 0, -10.8 + (rng() - .5) * 2, .35 + rng() * .9, rng)
    for (let i = 0; i < 6; i++) crystal(arcane, m, x * 1.78 + (rng() - .5) * .7, 0, -.75 + rng() * 2.3, .22 + rng() * .71, rng)
  }
  const chest = new T.Group()
  chest.position.set(-6.15, 0, -12.65)
  group.add(chest)
  mesh(chest, new T.BoxGeometry(1.07, .46, .59), m.wood, 0, .25, 0)
  const lid = mesh(chest, new T.CylinderGeometry(.31, .31, 1.07, 13, 1, false, 0, Math.PI), m.wood, 0, .46, 0)
  lid.rotation.set(-Math.PI / 2, 0, Math.PI / 2, 'ZYX')
  for (const x of [-.39, .39]) mesh(chest, new T.BoxGeometry(.097, .48, .03), m.gold, x, .26, .307)
  mesh(chest, new T.BoxGeometry(.14, .13, .055), m.iron, 0, .39, .324)
  medieval.build(variations.A)
  painted.build(variations.B)
  const grime = dressGrimdark(variations.B, m)
  arcane.build(variations.C)
  const relics = { A: new T.Group(), B: new T.Group(), C: new T.Group() }
  for (const style of ['A', 'B', 'C'] as const) {
    const root = relics[style]
    root.position.set(0, 2.42, -12.22)
    variations[style].add(root)
    const magic = style === 'A' ? m.gold : m.magic
    const ring = mesh(root, new T.TorusGeometry(style === 'C' ? .64 : .43, .027, 8, 46), magic)
    ring.rotation.y = .25
    if (style === 'C') mesh(root, new T.TorusGeometry(.77, .018, 6, 46), m.gold).rotation.y = -.4
    const core = mesh(root, new T.OctahedronGeometry(style === 'C' ? .41 : .24).scale(.68, 1.36, .68), magic)
    core.rotation.z = .28
    for (let i = 0; i < (style === 'C' ? 8 : 4); i++) {
      const a = i * Math.PI / (style === 'C' ? 4 : 2)
      mesh(root, new T.OctahedronGeometry(.068), magic, Math.sin(a) * .81, Math.cos(a) * .81, 0)
    }
  }
  const dustGeometry = new T.BufferGeometry()
  const dust: number[] = []
  for (let i = 0; i < 165; i++) dust.push((rng() - .5) * 17, .39 + rng() * 5, 11 - rng() * 24)
  dustGeometry.setAttribute('position', new T.Float32BufferAttribute(dust, 3))
  const dustMaterial = new T.PointsMaterial({ color: 0xbccdef, size: .033, transparent: true, opacity: .44, depthWrite: false })
  const air = new T.Points(dustGeometry, dustMaterial)
  group.add(air)
  const beacon = new T.PointLight(0x65e8de, 32, 11, 2)
  beacon.position.set(0, 2.7, -11.45)
  group.add(beacon)
  return {
    extra, torches, beacon, variations, grime,
    animate(time: number, style: Style, count: number, camera: T.Vector3, blood: number, particleBudget: number) {
      const nearest = torches.filter(torch => style !== 'B' || torch.index !== 2).sort((a, b) => a.light.position.distanceToSquared(camera) - b.light.position.distanceToSquared(camera))
      const active = new Set(nearest.slice(0, Math.max(0, count - 1)))
      for (const { flame, light, aura, index } of torches) {
        const flicker = Math.sin(time * 11 + index * 2) * .07 + Math.sin(time * 17.3 + index) * .055
        light.visible = active.has(torches[index])
        flame.visible = aura.visible = style !== 'B' || index !== 2
        light.intensity = (29 + flicker * 65) * (style === 'B' ? 2.15 : style === 'A' ? 1.19 : 1)
        light.color.setHex(style === 'B' ? 0xff9a56 : 0xffa96d)
        light.distance = style === 'B' ? 9 : 10
        flame.scale.set(1 - flicker, 1 + flicker, 1 - flicker)
        flame.rotation.z = flicker * .33
        aura.scale.set(1.28 + flicker, 1.52 + flicker * 2, 1)
      }
      air.visible = style !== 'A'
      dustGeometry.setDrawRange(0, Math.min(165, particleBudget))
      grime.red.visible = blood > 0
      grime.dried.opacity = .59 + blood * .29
      air.position.set(Math.sin(time * .13) * .35, Math.sin(time * .39) * .28, 0)
      dustMaterial.color.setHex(style === 'C' ? 0xc3a6fe : 0xd8bf9e)
      beacon.visible = count > 0
      beacon.color.setHex(ART[style].magic)
      beacon.intensity = style === 'A' ? 20 : style === 'B' ? 24 : 38 + Math.sin(time * 2.4) * 4
      relics[style].rotation.y = Math.sin(time * .5) * .29
      relics[style].position.y = 2.45 + (style === 'A' ? 0 : Math.sin(time * 1.6) * .13)
    }
  }
}

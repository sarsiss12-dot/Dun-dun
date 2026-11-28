import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export function mesh(parent: T.Object3D, geometry: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geometry, material)
  m.position.set(x, y, z)
  m.receiveShadow = true
  parent.add(m)
  return m
}
export function lathe(profile: [number, number][], segments = 20) {
  return new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), segments)
}
export function tube(points: [number, number, number][], radius: number, segments = 6) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
  return new T.TubeGeometry(curve, Math.max(4, points.length * 3), radius, segments, false)
}

export function paint(geometry: T.BufferGeometry, shade: number) {
  const p = geometry.getAttribute('position')
  const colors: number[] = []
  for (let i = 0; i < p.count; i++) {
    const v = shade + .042 * Math.sin(p.getX(i) * 14 + p.getY(i) * 3) + .055 * Math.cos(p.getZ(i) * 6 + p.getY(i) * 7)
    colors.push(v * 1.03, v, v * .98)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return geometry
}

// Dungeon boundaries can be seen only from the playable side. Keep side
// bevels so seams and silhouettes retain the same shading from inside.
function keepInterior(geometry: T.BufferGeometry, axis: 1 | 2, direction: -1 | 1) {
  const normal = geometry.getAttribute('normal')
  const indices: number[] = []
  for (let vertex = 0; vertex < normal.count; vertex += 3) {
    const component = axis === 1 ? normal.getY(vertex) : normal.getZ(vertex)
    if (component * direction >= -.45) indices.push(vertex, vertex + 1, vertex + 2)
  }
  geometry.setIndex(indices)
  return geometry
}

export function slab(width: number, height: number, depth: number, bevel: number, rng: () => number, interior?: { axis: 1 | 2; direction: -1 | 1 }) {
  const x = width / 2, y = height / 2
  const c = () => bevel * (.8 + rng() * 1.6)
  const points = [[-x + c(), -y], [x - c(), -y], [x, -y + c()], [x, y - c()], [x - c(), y],
    [-x + c(), y], [-x, y - c()], [-x, -y + c()]]
  const shape = new T.Shape(points.map(([a, b]) => new T.Vector2(a, b)))
  const geometry = new T.ExtrudeGeometry(shape, { depth: Math.max(.01, depth - bevel), bevelEnabled: true,
    bevelSize: bevel * .52, bevelThickness: bevel * .5, bevelSegments: 1, steps: 1, curveSegments: 1 })
  geometry.translate(0, 0, -depth / 2 + bevel / 2)
  const p = geometry.getAttribute('position')
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / width + .5, p.getY(i) / height + .5)
  paint(geometry, .64 + rng() * .33)
  return interior ? keepInterior(geometry, interior.axis, interior.direction) : geometry
}

export class Batch {
  private sections = new Map<T.Material, T.BufferGeometry[]>()
  solid(geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
    const geo = geometry.index ? geometry.toNonIndexed() : geometry
    if (geo !== geometry) geometry.dispose()
    geo.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z)
    const bucket = this.sections.get(material) ?? []
    bucket.push(geo)
    this.sections.set(material, bucket)
  }
  build(group: T.Object3D) {
    for (const [material, geometries] of this.sections) {
      const merged = mergeGeometries(geometries)
      if (merged) mesh(group, merged, material)
      for (const geometry of geometries) geometry.dispose()
    }
    this.sections.clear()
  }
}

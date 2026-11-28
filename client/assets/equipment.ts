import * as T from 'three'
import { lathe, mesh, tube } from './geometry.js'

export interface EquipmentMaterials { steel: T.Material; edge: T.Material; gold: T.Material; leather: T.Material; fabric: T.Material }
const shape = (vertices: [number, number][]) => new T.Shape(vertices.map(([x, y]) => new T.Vector2(x, y)))
export function sword(parent: T.Object3D, m: EquipmentMaterials) {
  const root = new T.Group()
  root.position.set(0, -.082, .015)
  root.rotation.x = Math.PI / 2
  parent.add(root)
  mesh(root, lathe([[.027, -.18], [.041, -.162], [.035, -.133], [.026, -.11], [.024, .024]], 10), m.gold)
  mesh(root, lathe([[.024, -.132], [.031, -.112], [.025, .023]], 10), m.leather)
  for (let i = 0; i < 5; i++) {
    mesh(root, new T.TorusGeometry(.025, .003, 4, 9), m.gold, 0, -.105 + i * .022, 0).rotation.x = Math.PI / 2
  }
  mesh(root, tube([[-.145, .015, 0], [-.08, .053, 0], [0, .043, 0], [.08, .053, 0], [.145, .015, 0]], .018), m.gold)
  const blade = new T.ExtrudeGeometry(shape([[-.041, .048], [-.046, .23], [-.035, .69],
    [-.025, .835], [0, .935], [.025, .835], [.035, .69], [.046, .23], [.041, .048]]),
  { depth: .011, bevelEnabled: true, bevelSize: .009, bevelThickness: .006, bevelSegments: 1, curveSegments: 1 })
  mesh(root, blade, m.edge, 0, 0, -.006)
  for (const z of [-.015, .017]) mesh(root, tube([[0, .1, z], [0, .45, z], [0, .77, z]], .006, 4), m.steel)
  const tip = new T.Object3D()
  tip.position.y = .88
  root.add(tip)
  return { root, tip }
}

export function shield(parent: T.Object3D, m: EquipmentMaterials, guard: boolean) {
  const root = new T.Group()
  root.position.set(-.02, -.05, .135)
  root.rotation.set(.12, -.18, -.18)
  parent.add(root)
  const outline: [number, number][] = [[-.245, .235], [-.23, -.014], [-.157, -.21], [0, -.33], [.157, -.21], [.23, -.014], [.245, .235],
    [.13, .276], [0, .269], [-.13, .276]]
  const surface = new T.ExtrudeGeometry(shape(outline), { depth: .035, bevelSize: .019, bevelThickness: .009, bevelSegments: 1 })
  mesh(root, surface, m.leather)
  const border = [...outline, outline[0]].map(([x, y]): [number, number, number] => [x, y, .053])
  mesh(root, tube(border, .016, 5), m.gold)
  const panel = new T.ExtrudeGeometry(shape(outline.map(([x, y]) => [x * .83, y * .84])), { depth: .014, bevelEnabled: false })
  mesh(root, panel, guard ? m.steel : m.fabric, 0, 0, .042)
  mesh(root, new T.SphereGeometry(.072, 12, 7).scale(1, 1, .36), m.edge, 0, .032, .063)
  for (const y of [-.13, .18]) for (const x of [-.14, .14]) mesh(root, new T.SphereGeometry(.017, 8, 6), m.gold, x, y, .055)
}

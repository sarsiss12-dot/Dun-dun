import * as T from 'three'
import { lathe, mesh, tube } from './geometry.js'
import type { EquipmentMaterials } from './equipment.js'

export type { Kit as Outfit } from '../../shared/characters/kit.js'
import type { Kit as Outfit } from '../../shared/characters/kit.js'
export const CLOTH = {
  farmer: { top: 0x8e6c4c, base: 0x575249, trim: 0xb29570 },
  drifter: { top: 0x635052, base: 0x484b50, trim: 0x928171 },
  student: { top: 0x5e716a, base: 0x465c54, trim: 0x888679 }
} as const

export function patch(parent: T.Object3D, material: T.Material, x: number, y: number, z: number, width: number, height: number, tilt = 0) {
  const patch = new T.Shape([new T.Vector2(-width * .47, -height * .46), new T.Vector2(width * .37, -height * .5),
    new T.Vector2(width * .50, height * .45), new T.Vector2(-width * .5, height * .34)])
  const piece = mesh(parent, new T.ShapeGeometry(patch), material, x, y, z)
  piece.rotation.z = tilt
}

export function hood(head: T.Object3D, fabric: T.Material, stitching: T.Material) {
  const rings = [[.003, .098, .109], [.079, .131, .126], [.162, .141, .137], [.223, .131, .137], [.272, .078, .1], [.289, .012, .024]]
  const vertices: number[] = [], uv: number[] = [], indices: number[] = []
  const edge: [number, number, number][] = []
  for (let r = 0; r < rings.length; r++) {
    const [y, width, depth] = rings[r]
    const opening = r <= 3 ? 1.04 - .09 * r : .38
    for (let j = 0; j <= 16; j++) {
      const angle = opening + (Math.PI * 2 - opening * 2) * j / 16
      const x = Math.sin(angle) * width, z = Math.cos(angle) * depth - .022
      vertices.push(x, y, z); uv.push(j / 16, r / (rings.length - 1))
      if (j === 0 && r < 5) edge.push([x, y, z + .002])
      if (r && j < 16) {
        const i = r * 17 + j, below = i - 17
        indices.push(below, below + 1, i + 1, below, i + 1, i)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mesh(head, geo, fabric)
  for (const side of [-1, 1]) mesh(head, tube(edge.map(([x, y, z]) => [x * side, y, z]), .006, 5), stitching)
}

export function simpleWeapon(parent: T.Object3D, outfit: Exclude<Outfit, 'armor'>, m: EquipmentMaterials) {
  const root = new T.Group()
  root.position.set(0, -.08, .029)
  root.rotation.x = Math.PI / 2
  parent.add(root)
  const tip = new T.Object3D()
  root.add(tip)
  if (outfit === 'drifter') {
    mesh(root, lathe([[.019, -.132], [.033, -.114], [.027, -.087], [.025, .026]], 9), m.leather)
    mesh(root, tube([[-.062, .034, 0], [0, .036, 0], [.06, .023, 0]], .012, 5), m.steel)
    const knife = new T.Shape([[-.041, .04], [.041, .049], [.032, .218], [.006, .363], [-.028, .263]]
      .map(([x, y]) => new T.Vector2(x, y)))
    mesh(root, new T.ExtrudeGeometry(knife, { depth: .01, bevelThickness: .004, bevelSize: .005, bevelSegments: 1 }), m.edge)
    mesh(root, tube([[-.007, .06, .016], [-.001, .16, .017], [.003, .24, .016]], .004, 4), m.steel)
    tip.position.y = .363
    return { root, tip }
  }
  const staff = outfit === 'student'
  const shaft: [number, number, number][] = staff
    ? [[.012, -.58, .01], [-.013, -.18, -.012], [0, .16, -.005], [.021, .52, .019], [.061, .91, -.011]]
    : [[0, -.47, -.018], [-.02, -.17, 0], [0, .22, .009], [.012, .71, 0]]
  mesh(root, tube(shaft, staff ? .026 : .023, 8), m.leather)
  for (let i = 0; i < 5; i++) mesh(root, new T.TorusGeometry(.028, .006, 5, 10), m.fabric, -.005, i * .029 - .13, .004).rotation.x = Math.PI / 2
  if (staff) {
    mesh(root, tube([[.033, .64, .012], [.084, .73, -.005], [.088, .84, -.034]], .013, 5), m.leather)
    mesh(root, lathe([[.024, 0], [.041, .029], [.035, .071], [0, .095]], 7), m.steel, .061, .865, -.011)
    tip.position.set(.061, .95, -.011)
  } else {
    mesh(root, tube([[-.117, .737, 0], [.01, .715, 0], [.131, .738, .003]], .018, 6), m.steel)
    for (const x of [-.118, .007, .132]) {
      mesh(root, tube([[x, .728, 0], [x * 1.12, .827, .029], [x * 1.17, .982, .013]], .012, 6), m.edge)
    }
    tip.position.set(.007, .982, .013)
  }
  return { root, tip }
}

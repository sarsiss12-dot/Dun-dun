import * as T from 'three'

/** Blend a cloth bridge between the adjoining rigid segments. */
export function jointSkin(parent: T.Group, child: T.Group, radius: number, cloth: T.Material) {
  const pivot = child.position.y
  const geo = new T.CylinderGeometry(radius * 1.05, radius, .14, 10, 6, true).translate(0, pivot, 0)
  const pos = geo.getAttribute('position'), indices: number[] = [], weights: number[] = []
  for (let i = 0; i < pos.count; i++) {
    const weight = T.MathUtils.smoothstep(pos.getY(i), pivot - .07, pivot + .07)
    indices.push(0, 1, 0, 0)
    weights.push(weight, 1 - weight, 0, 0)
  }
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4))
  geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  const proximal = new T.Bone(), distal = new T.Bone()
  parent.add(proximal); child.add(distal)
  const sleeve = new T.SkinnedMesh(geo, cloth)
  sleeve.frustumCulled = false
  parent.add(sleeve)
  return () => {
    sleeve.updateWorldMatrix(true, false)
    distal.updateWorldMatrix(true, false)
    proximal.updateWorldMatrix(true, false)
    sleeve.bind(new T.Skeleton([proximal, distal]), sleeve.matrixWorld)
  }
}

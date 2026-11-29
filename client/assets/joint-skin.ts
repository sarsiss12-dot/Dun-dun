import * as T from 'three'

/** Blend a cloth bridge between the adjoining rigid segments. */
export function jointSkin(parent: T.Bone, child: T.Bone, radius: number, cloth: T.Material, shared?:T.Skeleton) {
  const pivot = child.position.y
  const geo = new T.CylinderGeometry(radius * 1.05, radius, .14, 10, 6, true).translate(0, pivot, 0)
  const pos = geo.getAttribute('position'), indices: number[] = [], weights: number[] = []
  const joints=shared?.bones??[parent,child]
  const a=joints.indexOf(parent), b=joints.indexOf(child)
  for (let i = 0; i < pos.count; i++) {
    const weight = T.MathUtils.smoothstep(pos.getY(i), pivot - .07, pivot + .07)
    indices.push(a,b,0,0)
    weights.push(weight, 1 - weight, 0, 0)
  }
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4))
  geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  const sleeve = new T.SkinnedMesh(geo, cloth)
  sleeve.frustumCulled = false
  parent.add(sleeve)
  return () => {
    sleeve.updateWorldMatrix(true, false)
    sleeve.bind(shared??new T.Skeleton(joints), sleeve.matrixWorld)
  }
}

import * as T from 'three'

type Influence = readonly [joint:number, weight:number]

/** Bind procedural clothing in the same neutral coordinate system as its animated joints. */
export function weightedCloth(
  parent:T.Group,geometry:T.BufferGeometry,material:T.Material,joints:readonly T.Group[],
  weightsAt:(x:number,y:number,z:number)=>readonly Influence[]
) {
  const source=geometry.getAttribute('position')
  const indices=new Uint16Array(source.count*4), weights=new Float32Array(source.count*4)
  for(let i=0;i<source.count;i++){
    const influences=weightsAt(source.getX(i),source.getY(i),source.getZ(i)).slice(0,4)
    const sum=influences.reduce((total,[,weight])=>total+weight,0)
    influences.forEach(([joint,weight],influence)=>{
      indices[4*i+influence]=joint
      weights[4*i+influence]=weight/sum
    })
  }
  geometry.setAttribute('skinIndex',new T.BufferAttribute(indices,4))
  geometry.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
  const bones=joints.map(joint=>{
    const bone=new T.Bone()
    bone.name=joint.name+'Cloth'
    joint.add(bone)
    bone.updateWorldMatrix(true,false)
    return bone
  })
  const cloth=new T.SkinnedMesh(geometry,material)
  parent.add(cloth)
  cloth.updateWorldMatrix(true,false)
  cloth.bind(new T.Skeleton(bones),cloth.matrixWorld)
  // The neutral bounding volume safely covers the local bends used by the animation.
  geometry.computeBoundingSphere()
  cloth.boundingSphere=geometry.boundingSphere?.clone()??new T.Sphere()
  cloth.boundingBox=geometry.boundingBox?.clone()??new T.Box3()
  if(cloth.boundingSphere) cloth.boundingSphere.radius+=.28
  return cloth
}

export function shirtWeights(x:number,y:number):readonly Influence[] {
  const waist=.72*(1-T.MathUtils.smoothstep(y,-.09,.18))
  const shoulder=.48*T.MathUtils.smoothstep(Math.abs(x),.16,.25)*T.MathUtils.smoothstep(y,.32,.46)
  const hip=.27*T.MathUtils.smoothstep(Math.abs(x),.06,.2)*(1-T.MathUtils.smoothstep(y,-.14,.05))
  const chest=(1-waist-shoulder-hip)*T.MathUtils.smoothstep(y,.19,.49)
  return [[0,waist],[1,1-waist-shoulder-hip-chest],[2,chest],[shoulder>hip?(x<0?3:4):(x<0?5:6),shoulder+hip]]
}

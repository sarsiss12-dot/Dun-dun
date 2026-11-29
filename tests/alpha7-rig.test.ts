import assert from 'node:assert/strict'
import test from 'node:test'
import { Bone, CylinderGeometry, Group, MeshBasicMaterial, Skeleton, SkinnedMesh, Vector3 } from 'three'
import { jointSkin } from '../client/assets/joint-skin.js'
import { weightedCloth } from '../client/assets/humanoid-skin.js'

test('joint and garment deform through a single anatomical skeleton and retain their sockets',()=>{
  const root=new Group()
  const torso=new Bone(), clavicle=new Bone(), elbow=new Bone(), socket=new Bone()
  root.add(torso); torso.add(clavicle); clavicle.add(elbow); elbow.add(socket)
  clavicle.position.set(.25,.35,0); elbow.position.y=-.3;socket.position.y=-.26
  root.updateMatrixWorld(true)
  const skeleton=new Skeleton([torso,clavicle,elbow,socket])
  const material=new MeshBasicMaterial()
  const shirt=weightedCloth(torso,new CylinderGeometry(.29,.29,.55,10,9),material,[torso,clavicle],()=>[[0,.35],[1,.65]],skeleton)
  jointSkin(clavicle,elbow,.065,material,skeleton)()
  const cuff=clavicle.children.find(object=>object instanceof SkinnedMesh) as SkinnedMesh
  assert.equal(shirt.skeleton,skeleton)
  assert.equal(cuff.skeleton,skeleton)
  const weights=shirt.geometry.getAttribute('skinWeight')
  for(let i=0;i<weights.count;i++)assert.ok(Math.abs(weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i)-1)<1e-6)
  const rest=shirt.getVertexPosition(7,new Vector3())
  const restSocket=socket.getWorldPosition(new Vector3())
  clavicle.rotation.z=.36
  elbow.rotation.x=-.82
  root.updateMatrixWorld(true)
  assert.ok(rest.distanceTo(shirt.getVertexPosition(7,new Vector3()))>.025)
  assert.ok(restSocket.distanceTo(socket.getWorldPosition(new Vector3()))>.1)
  assert.equal(socket.parent,elbow)
  shirt.geometry.dispose()
  cuff.geometry.dispose()
  material.dispose()
  skeleton.dispose()
})

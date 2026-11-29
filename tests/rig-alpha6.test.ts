import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Group, MeshBasicMaterial, Vector3, CylinderGeometry } from 'three'
import { weightedCloth, shirtWeights } from '../client/assets/humanoid-skin.js'
import { detour } from '../shared/world/avoidance.js'

test('weighted garment follows the shoulder even when separate rig sockets stay in place',()=>{
  const root=new Group(), joints=Array.from({length:7},()=>new Group())
  root.add(...joints)
  joints[3].position.x=-.23
  joints[3].position.y=.39
  const geometry=new CylinderGeometry(.26,.16,.6,12,8).translate(0,.22,0)
  const cloth=weightedCloth(root,geometry,new MeshBasicMaterial(),joints,shirtWeights)
  const weights=cloth.geometry.getAttribute('skinWeight'), index=cloth.geometry.getAttribute('skinIndex')
  let deformed=-1
  for(let i=0;i<weights.count;i++){
    assert.ok(Math.abs(weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i)-1)<1e-6)
    assert.ok(weights.getX(i)>=0&&weights.getY(i)>=0&&weights.getZ(i)>=0&&weights.getW(i)>=0)
    if(index.getW(i)===3&&weights.getW(i)>.1)deformed=i
  }
  assert.ok(deformed>=0)
  const neutral=cloth.getVertexPosition(deformed,new Vector3())
  joints[3].rotation.z=.82
  root.updateMatrixWorld(true)
  const bent=cloth.getVertexPosition(deformed,new Vector3())
  assert.ok(neutral.distanceTo(bent)>.01)
  cloth.skeleton.dispose()
  cloth.material.dispose()
  cloth.geometry.dispose()
})

test('local navigation finds a corner clearance and resumes the direct line when an obstacle disappears',()=>{
  const from={x:0,z:0,y:0},goal={x:0,z:4}
  const solids=[{x:0,z:2,width:1,depth:1,height:2}]
  const around=detour(from,goal,solids)
  assert.ok(Math.abs(around.x)>.9)
  assert.ok(around.z>1)
  assert.deepEqual(detour(from,goal,[]),goal)
})

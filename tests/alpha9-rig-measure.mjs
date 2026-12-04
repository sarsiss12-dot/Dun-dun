import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import * as T from 'three'
import { makeCharacter } from '../client/assets/character.ts'
import { Animator } from '../client/animation/pose.ts'
import { BODY_PROPORTIONS } from '../client/animation/body-proportions.ts'
import { createActor } from '../shared/combat/simulation.ts'
import { DEFAULT_LOOK, RACE_IDS } from '../shared/rpg/races.ts'
import { newCharacter } from '../shared/rpg/save.ts'

const context={createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),fillRect(){},fill(){},stroke(){},beginPath(){},moveTo(){},lineTo(){},ellipse(){},arc(){},setTransform(){},clearRect(){}}
Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>({getContext:()=>context})}})
const rigs=RACE_IDS.map(race=>{
  const avatar=newCharacter('avatar-'+race,'profile','Aren',race,'farmer',DEFAULT_LOOK,0)
  const rig=makeCharacter('human','farmer',avatar)
  rig.blade.root.removeFromParent()
  rig.root.updateMatrixWorld(true)
  const measure=(a,b)=>a.getWorldPosition(new T.Vector3()).distanceTo(b.getWorldPosition(new T.Vector3()))
  const arm=rig.arms[0], leg=rig.legs[0]
  const body=new T.Box3().setFromObject(rig.root,true), head=new T.Box3().setFromObject(rig.head,true)
  const round=(value)=>Number(value.toFixed(3))
  const meshHits=[]
  rig.root.traverse(node=>{if(node instanceof T.SkinnedMesh)meshHits.push(node)})
  const vertices=meshHits.reduce((sum,node)=>sum+node.geometry.attributes.position.count,0)
  assert.ok(body.max.y>1.28&&body.max.y<2.1)
  assert.ok(vertices>100)
  return {race,height:round(body.max.y-body.min.y),head:round(head.max.y-head.min.y),eye:BODY_PROPORTIONS[race].eye,
    shoulders:round(measure(rig.arms[0].clavicle,rig.arms[1].clavicle)),
    hips:round(measure(rig.legs[0].upper,rig.legs[1].upper)),
    arm:round(measure(arm.upper,arm.lower)+measure(arm.lower,arm.hand)),leg:round(measure(leg.upper,leg.lower)+measure(leg.lower,leg.foot)),
    skinnedVertices:vertices}
})
const crowded=Array.from({length:40},(_,i)=>{
  const race=RACE_IDS[i%RACE_IDS.length], kind=i%4===0?'skeleton':'human'
  const avatar=newCharacter('c-'+i,'p','Aren',race,'farmer',DEFAULT_LOOK,0)
  return { animator:new Animator(makeCharacter(kind,'farmer',avatar)),actor:createActor('actor-'+i,kind,{x:0,z:0},'farmer') }
})
const times=[]
for(let frame=0;frame<320;frame++){
  const started=performance.now()
  for(const {animator,actor} of crowded)animator.update(actor,1/60)
  if(frame>=60)times.push(performance.now()-started)
}
times.sort((a,b)=>a-b)
const report={rigs,actors:40,samples:times.length,median:times[Math.floor(times.length*.5)],p95:times[Math.floor(times.length*.95)],
  method:'Real Three.js procedural geometry and idle bone updates under Node. Canvas texture context stub. No WebGL rendering or GPU upload.'}
await writeFile(process.env.ABYSS_TEST_OUTPUT ?? new URL('../reports/alpha13-raw/rig.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
console.log(report)

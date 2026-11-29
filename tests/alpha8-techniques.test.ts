import assert from 'node:assert/strict'
import test from 'node:test'
import { MeshStandardMaterial, SkinnedMesh, Vector3 } from 'three'
import { makeCharacter } from '../client/assets/character.js'
import { Animator } from '../client/animation/pose.js'
import { WEAPON_MASTERY } from '../shared/rpg/mastery.js'
import { weaponTechnique } from '../shared/combat/weapon-families.js'
import { combatRule, createActor, Simulation, type Actor } from '../shared/combat/simulation.js'
import { DEFAULT_LOOK, RACE_IDS } from '../shared/rpg/races.js'
import { newCharacter } from '../shared/rpg/save.js'
import { generateLab } from '../shared/world/lab.js'

for(const family of WEAPON_MASTERY.filter(id=>!['bow','longbow','crossbow'].includes(id)))test(family+' has a distinct timed follow-up, without changing the base attack',()=>{
  const actor=createActor('test','human',{x:0,z:0})
  actor.action='light'
  const kit={sword:'armor',dagger:'drifter',pitchfork:'farmer',staff:'student'} as const
  actor.kit=actor.swingKit=kit[family as keyof typeof kit]??'armor'
  if(!Object.hasOwn(kit,family))actor.weaponFamily=family as Actor['weaponFamily']
  const normal=combatRule(actor,'light')
  actor.combo=1
  const follow=combatRule(actor,'light')
  assert.ok(weaponTechnique(family))
  assert.notDeepEqual(follow,normal)
  actor.action='idle'
  assert.deepEqual(combatRule(actor,'light'),normal)
})

test('a light combo restarts with bounded timing and persists for visual peers',()=>{
  const sim=new Simulation(undefined,false,false,{...generateLab(19),solids:[],props:[]})
  const actor=sim.addPlayer('hero',{x:0,z:0},'drifter')
  const attack=()=>sim.step(new Map([[actor.id,{x:0,z:0,facingYaw:0,attack:'light'}]]))
  attack(); assert.equal(actor.combo,0)
  for(let i=0;actor.action!=='idle'&&i<100;i++)sim.step(new Map())
  attack(); assert.equal(actor.combo,1)
  const linked=combatRule(actor,'light')
  assert.equal(linked.windup,7)
  const saved=sim.checkpoint()
  assert.ok(sim.restore(saved))
  assert.equal(combatRule(actor,'light').windup,7)
  assert.ok(actor.chainUntil!<=sim.tick+linked.windup+linked.active+linked.recovery+20)
})

for(const race of RACE_IDS)test(race+' bends one continuous sleeve and trouser, restores lost limbs and keeps one skeleton',()=>{
  const character=newCharacter('test','profile','Aren',race,'student',DEFAULT_LOOK)
  // Geometry and bone transforms are real. A CPU-only test supplies the texture canvas context.
  const renderDocument=Object.getOwnPropertyDescriptor(globalThis,'document')
  const context={createLinearGradient:()=>({addColorStop:()=>{}}),fillRect:()=>{}}
  Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>({getContext:()=>context})}})
  let rig
  try { rig=makeCharacter('human','student',character) }
  finally {
    if(renderDocument)Object.defineProperty(globalThis,'document',renderDocument)
    else Reflect.deleteProperty(globalThis,'document')
  }
  const sleeves:SkinnedMesh[]=[], cloth:SkinnedMesh[]=[]
  rig.root.traverse(node=>{
    if(node instanceof SkinnedMesh&&node.skeleton===rig.skeleton){
      cloth.push(node)
      if(node.name==='continuous-sleeve')sleeves.push(node)
    }
  })
  assert.equal(sleeves.length,2)
  assert.equal(cloth.filter(mesh=>mesh.name==='continuous-trouser').length,2)
  assert.equal(cloth.filter(mesh=>mesh.name==='bound-tail').length,race==='reptile'?1:0)
  const sleeve=sleeves[0]
  const skin=sleeve.geometry.getAttribute('skinWeight')
  let sample=-1
  for(let i=0;i<skin.count;i++)if(skin.getX(i)>.23&&skin.getY(i)>.23){sample=i;break}
  assert.ok(sample>=0)
  const index=sleeve.geometry.getAttribute('position')
  const bind=new Vector3().fromBufferAttribute(index,sample)
  const before=sleeve.applyBoneTransform(sample,bind.clone())
  rig.arms[0].lower.rotation.x=-1.26
  rig.root.updateMatrixWorld(true)
  rig.skeleton?.update()
  const after=sleeve.applyBoneTransform(sample,bind.clone())
  assert.ok(after.distanceTo(before)>.01)
  const animator=new Animator(rig), player=createActor('hero','human',{x:0,z:0})
  player.limbs=12
  for(let i=0;i<10;i++)animator.update(player,.1)
  assert.ok(rig.hips.position.y<.46)
  assert.ok(rig.legs.every(leg=>!leg.upper.visible))
  player.limbs=0
  animator.update(player,.1)
  assert.ok(rig.legs.every(leg=>leg.upper.visible))
  assert.ok(rig.hips.position.y>.6)
  rig.root.traverse(mesh=>{
    if(!(mesh instanceof SkinnedMesh))return
    mesh.geometry.dispose()
    if(mesh.material instanceof MeshStandardMaterial)mesh.material.dispose()
  })
  rig.skeleton?.dispose()
})

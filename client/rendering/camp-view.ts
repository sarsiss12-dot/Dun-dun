import { makeCharacter } from '../assets/character.js'
import { RESIDENTS, residentAvatar } from '../assets/camp-npcs.js'
import { Animator } from '../animation/pose.js'
import { createActor, type Actor } from '../../shared/combat/simulation.js'
import * as T from 'three'
import { CAMP_POINTS } from '../../shared/rpg/camp.js'
import { mesh } from '../assets/geometry.js'

export function buildCamp() {
  const root = new T.Group()
  const stone = new T.MeshStandardMaterial({ color:0x5c5b6c, roughness:.87 })
  const gold = new T.MeshStandardMaterial({ color:0x947048, roughness:.62, metalness:.25 })
  const violet = new T.MeshBasicMaterial({ color:0xa484cc })
  for (const { id,x,z } of CAMP_POINTS) {
    mesh(root,new T.CylinderGeometry(id==='portal'?1.17:.52,id==='portal'?1.35:.62,.17,10),stone,x,.087,z)
    mesh(root,new T.TorusGeometry(id==='portal'?1.34:.59,.022,6,34).rotateX(Math.PI/2),gold,x,.184,z)
    if (id === 'portal') {
      mesh(root,new T.TorusGeometry(.94,.135,8,35),stone,x,1.21,z)
      mesh(root,new T.TorusGeometry(.83,.033,6,30),violet,x,1.21,z+.09)
      mesh(root,new T.OctahedronGeometry(.39).scale(.7,1.72,.5),violet,x,1.17,z)
      continue
    }
    const ornament = id === 'stash' ? new T.BoxGeometry(.66,.34,.43) :
      id === 'training'||id==='teacher' ? new T.OctahedronGeometry(.28) : new T.CylinderGeometry(.3,.16,.44,7)
    mesh(root,ornament,id === 'training'||id==='teacher' ? violet : gold,x,.4,z)
  }
  const light = new T.PointLight(0x9870cc,70,9,2)
  light.position.set(0,2,-9.7)
  root.add(light)
  const people=RESIDENTS.map((resident,index)=>{
    const station=CAMP_POINTS.find(point=>point.id===resident.station)!
    const actor=createActor('resident-'+index,'human',{x:station.x+resident.offset,y:0,z:station.z-1.2},resident.outfit)
    const animator=new Animator(makeCharacter('human',resident.outfit,residentAvatar(resident)))
    animator.rig.root.position.set(actor.x,0,actor.z)
    root.add(animator.rig.root)
    animator.update(actor,.1)
    return {actor,animator,station:resident.station}
  })
  let timeSince=0
  return {root,update(player:Actor,dt:number,detail:number){
    timeSince+=dt
    const update=timeSince>=.082
    for(const {actor,animator,station} of people){
      const dx=player.x-actor.x,dz=player.z-actor.z
      const visible=dx*dx+dz*dz<(detail?90:34)
      animator.rig.root.visible=visible
      if(visible&&update){
        actor.yaw=Math.atan2(dx,dz)
        actor.elapsed+=Math.round(timeSince*60)
        animator.update(actor,timeSince)
        const work=Math.max(0,Math.sin(actor.elapsed*(station==='smith'?.038:.018)+actor.id.charCodeAt(actor.id.length-1)))**8
        if(station==='smith')animator.rig.arms[0].upper.rotation.x-=work*.32
        if(station==='teacher')animator.rig.arms[1].lower.rotation.x-=work*.18
        if(station==='merchant')animator.rig.head.rotation.x+=work*.11
        if(station==='stash')animator.rig.arms[0].hand.rotation.z+=work*.13
      }
    }
    if(update)timeSince=0
  }}
}

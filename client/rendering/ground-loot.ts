import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { corpseLife } from '../animation/death.js'
import { itemTemplate } from '../../shared/rpg/items.js'
import { support, type Ground } from '../../shared/world/ground.js'
import type { Actor, ItemDrop } from '../../shared/combat/simulation.js'

const colors = {ordinary:0xd3b182,uncommon:0xa9c186,rare:0x92b0eb,epic:0xc99cda,legendary:0xffdb78} as const
const INSTANCE_LIMIT=96

export class GroundLoot {
  readonly root=new T.Group()
  private readonly dummy=new T.Object3D()
  private readonly ink=new T.Color()
  private readonly piles: T.InstancedMesh[]
  constructor(gold:T.Material) {
    const material=new T.MeshStandardMaterial({ color:0xffffff, roughness:.78, emissive:0x735844, emissiveIntensity:.25 })
    const steel=new T.BoxGeometry(.065,.033,.43).translate(0,0,.061)
    const guard=new T.BoxGeometry(.17,.047,.042).translate(0,0,-.16)
    const grip=new T.BoxGeometry(.043,.046,.13).translate(0,0,-.227)
    const weapon=mergeGeometries([steel,guard,grip])!
    for(const piece of [steel,guard,grip])piece.dispose()
    const flask=new T.CylinderGeometry(.048,.080,.17,7)
    const gear=new T.BoxGeometry(.23,.075,.17)
    this.piles=[new T.InstancedMesh(new T.CylinderGeometry(.095,.095,.035,10),gold,INSTANCE_LIMIT),
      ...[weapon,flask,gear].map(geometry=>new T.InstancedMesh(geometry,material,INSTANCE_LIMIT))]
    for (const batch of this.piles) {
      batch.frustumCulled=false
      batch.count=0
      batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
      this.root.add(batch)
    }
  }
  draw(drops:readonly ItemDrop[],ground:readonly Ground[]|undefined,time:number,camera:T.Vector3,actors:readonly Actor[]) {
    for (const batch of this.piles) batch.count=0
    for (const drop of drops) {
      if (Math.abs(drop.x-camera.x)>28||Math.abs(drop.z-camera.z)>28)continue
      const template=drop.item&&itemTemplate(drop.item)
      const kind=!template?0:template.slot==='right'||drop.item==='arrow'||drop.item==='bolt'?1:template.slot?3:2
      const batch=this.piles[kind]
      if(batch.count>=INSTANCE_LIMIT)continue
      const floor=drop.y??support(ground,drop.x,drop.z)??0
      const seed=(drop.id&63)*.19
      this.dummy.position.set(drop.x,floor+(kind===0?.16+Math.sin(time*4+seed)*.042:kind===2?.10:.044),drop.z)
      if(!kind)this.dummy.rotation.set(.45,time*2+seed,.45)
      else this.dummy.rotation.set(0,seed,kind===2?.24:0)
      this.dummy.updateMatrix()
      batch.setMatrixAt(batch.count,this.dummy.matrix)
      if(template)batch.setColorAt(batch.count,this.ink.setHex(colors[drop.instance?.rarity??template.rarity]))
      batch.count++
    }
    const blades=this.piles[1]
    let cosmetics=0
    for(const actor of actors){
      if(cosmetics>=16||blades.count>=INSTANCE_LIMIT)break
      if(actor.kind==='human'||actor.role==='archer'||actor.role==='bonebeast'||actor.role==='venomkin'||actor.role==='rotter'||
        actor.action!=='dead'||actor.elapsed<34||Math.hypot(actor.x-camera.x,actor.z-camera.z)>18)continue
      const life=corpseLife(actor)
      if(life.retired||drops.some(drop=>drop.item&&itemTemplate(drop.item).slot==='right'&&Math.hypot(drop.x-actor.x,drop.z-actor.z)<.7))continue
      const side=(actor.id.charCodeAt(actor.id.length-1)&1)?1:-1
      const x=actor.x+Math.cos(actor.yaw)*side*.57,z=actor.z-Math.sin(actor.yaw)*side*.57
      const floor=support(ground,x,z,actor.y+.36)
      if(floor===undefined||Math.abs(actor.y-floor)>.45)continue
      const fall=Math.min(1,(actor.elapsed-34)/22)
      this.dummy.position.set(x,floor+.042+.37*(1-fall*fall)-life.sink,z)
      this.dummy.rotation.set((1-fall)*1.1,actor.yaw+side*.89,(1-fall)*side*.7)
      this.dummy.updateMatrix()
      blades.setMatrixAt(blades.count,this.dummy.matrix)
      blades.setColorAt(blades.count++,this.ink.setHex(0x6f6a64))
      cosmetics++
    }
    for (const batch of this.piles) if(batch.count) {
      batch.instanceMatrix.needsUpdate=true
      if(batch.instanceColor)batch.instanceColor.needsUpdate=true
    }
  }
}

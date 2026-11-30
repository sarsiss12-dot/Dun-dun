import * as T from 'three'
import { itemTemplate } from '../../shared/rpg/items.js'
import { support, type Ground } from '../../shared/world/ground.js'
import type { ItemDrop } from '../../shared/combat/simulation.js'

const colors = {ordinary:0xd3b182,uncommon:0xa9c186,rare:0x92b0eb,epic:0xc99cda,legendary:0xffdb78} as const
const INSTANCE_LIMIT=96

export class GroundLoot {
  readonly root=new T.Group()
  private readonly dummy=new T.Object3D()
  private readonly ink=new T.Color()
  private readonly piles: T.InstancedMesh[]
  constructor(gold:T.Material) {
    const material=new T.MeshStandardMaterial({ color:0xffffff, roughness:.78, emissive:0x735844, emissiveIntensity:.25 })
    const weapon=new T.BoxGeometry(.061,.045,.49)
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
  draw(drops:readonly ItemDrop[],ground:readonly Ground[]|undefined,time:number,camera:T.Vector3) {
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
    for (const batch of this.piles) if(batch.count) {
      batch.instanceMatrix.needsUpdate=true
      if(batch.instanceColor)batch.instanceColor.needsUpdate=true
    }
  }
}

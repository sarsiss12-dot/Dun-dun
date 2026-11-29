import * as T from 'three'
import { lathe, mesh, tube } from './geometry.js'

export interface EquipmentMaterials { steel: T.Material; edge: T.Material; gold: T.Material; leather: T.Material; fabric: T.Material }
const shape = (vertices: [number, number][]) => new T.Shape(vertices.map(([x, y]) => new T.Vector2(x, y)))
export function sword(parent: T.Object3D, m: EquipmentMaterials) {
  const root = new T.Group()
  root.position.set(0, -.082, .015)
  root.rotation.x = Math.PI / 2
  parent.add(root)
  mesh(root, lathe([[.027, -.18], [.041, -.162], [.035, -.133], [.026, -.11], [.024, .024]], 10), m.gold)
  mesh(root, lathe([[.024, -.132], [.031, -.112], [.025, .023]], 10), m.leather)
  for (let i = 0; i < 5; i++) {
    mesh(root, new T.TorusGeometry(.025, .003, 4, 9), m.gold, 0, -.105 + i * .022, 0).rotation.x = Math.PI / 2
  }
  mesh(root, tube([[-.145, .015, 0], [-.08, .053, 0], [0, .043, 0], [.08, .053, 0], [.145, .015, 0]], .018), m.gold)
  const blade = new T.ExtrudeGeometry(shape([[-.041, .048], [-.046, .23], [-.035, .69],
    [-.025, .835], [0, .935], [.025, .835], [.035, .69], [.046, .23], [.041, .048]]),
  { depth: .011, bevelEnabled: true, bevelSize: .009, bevelThickness: .006, bevelSegments: 1, curveSegments: 1 })
  mesh(root, blade, m.edge, 0, 0, -.006)
  for (const z of [-.015, .017]) mesh(root, tube([[0, .1, z], [0, .45, z], [0, .77, z]], .006, 4), m.steel)
  const tip = new T.Object3D()
  tip.position.y = .88
  root.add(tip)
  return { root, tip }
}

export function shield(parent: T.Object3D, m: EquipmentMaterials, guard: boolean) {
  const root = new T.Group()
  root.position.set(.02, -.05, .135)
  root.rotation.set(.12, .18, .18)
  parent.add(root)
  const outline: [number, number][] = [[-.245, .235], [-.23, -.014], [-.157, -.21], [0, -.33], [.157, -.21], [.23, -.014], [.245, .235],
    [.13, .276], [0, .269], [-.13, .276]]
  const surface = new T.ExtrudeGeometry(shape(outline), { depth: .035, bevelSize: .019, bevelThickness: .009, bevelSegments: 1 })
  mesh(root, surface, m.leather)
  const border = [...outline, outline[0]].map(([x, y]): [number, number, number] => [x, y, .053])
  mesh(root, tube(border, .016, 5), m.gold)
  const panel = new T.ExtrudeGeometry(shape(outline.map(([x, y]) => [x * .83, y * .84])), { depth: .014, bevelEnabled: false })
  mesh(root, panel, guard ? m.steel : m.fabric, 0, 0, .042)
  mesh(root, new T.SphereGeometry(.072, 12, 7).scale(1, 1, .36), m.edge, 0, .032, .063)
  for (const y of [-.13, .18]) for (const x of [-.14, .14]) mesh(root, new T.SphereGeometry(.017, 8, 6), m.gold, x, y, .055)
}

export function forgedWeapon(parent:T.Object3D,key:import('../../shared/combat/weapon-families.js').SpecialtyWeapon,m:EquipmentMaterials) {
  if(key==='longsword'||key==='greatsword'){
    const weapon=sword(parent,m)
    weapon.root.scale.set(key==='greatsword'?1.48:1.06,key==='greatsword'?1.52:1.24,1.24)
    return weapon
  }
  const root=new T.Group()
  root.position.set(0,-.08,.021)
  parent.add(root)
  const long=key==='spear'||key==='warstaff'||key==='runestaff'
  const length=key==='spear'?1.12:long?.91:key==='greataxe'?.83:key==='hammer'?.69:.51
  mesh(root,tube([[.014,long?-.52:-.29,.012],[0,-.11,0],[.007,length*.47,.005],[.012,length,0]],long?.023:.027,8),m.leather)
  for(let i=0;i<5;i++)mesh(root,new T.TorusGeometry(.028,.004,5,9).rotateX(Math.PI/2),m.gold,0,-.17+i*.036,0)
  if(key==='axe'||key==='greataxe'){
    const cut=shape([[.014,length-.12],[.125,length-.077],[.32,length-.175],[.393,length-.035],[.359,length+.14],[.164,length+.096],[.03,length+.06]])
    mesh(root,new T.ExtrudeGeometry(cut,{depth:.024,bevelSize:.012,bevelThickness:.009,bevelSegments:1}),m.edge,0,0,-.014)
    mesh(root,new T.BoxGeometry(.119,.11,.081),m.steel,-.049,length,.003)
  }else if(key==='mace'||key==='hammer'){
    mesh(root,key==='mace'?new T.DodecahedronGeometry(.109,0).scale(1,1.28,1):new T.BoxGeometry(.323,.157,.119),m.steel,0,length,.004)
    for(let i=0;i<6;i++){
      const angle=i*Math.PI/3
      mesh(root,new T.ConeGeometry(.035,.088,5),m.edge,Math.sin(angle)*.093,length+Math.cos(angle)*.095,0).rotation.z=-angle
    }
  }else if(key==='spear'){
    mesh(root,new T.ExtrudeGeometry(shape([[-.074,length-.055],[-.062,length+.072],[0,length+.29],[.064,length+.076],[.075,length-.057]]),
      {depth:.017,bevelSize:.006,bevelThickness:.005,bevelSegments:1}),m.edge)
  }else{
    for(const end of [-1,1]){
      const y=end>0?length:-.52
      mesh(root,lathe([[.027,-.11],[.043,-.08],[.044,.054],[.029,.078]],9),m.steel,0,y,0)
    }
    if(key==='runestaff')mesh(root,new T.OctahedronGeometry(.082).scale(.8,1.41,1),m.gold,0,length+.14,0)
  }
  const tip=new T.Object3D()
  tip.position.set(0,length+(key==='spear'?.28:.13),0)
  root.add(tip)
  return {root,tip}
}

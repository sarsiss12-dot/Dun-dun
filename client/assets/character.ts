import { BODY_PROPORTIONS } from '../animation/body-proportions.js'
import { isSpecialtyWeapon, isTwoHanded } from '../../shared/combat/weapon-families.js'
import { jointBands, shirtWeights, weightedCloth } from './humanoid-skin.js'
import type { EnemyRole } from '../../shared/combat/enemies.js'
import { DEFAULT_LOOK, EYES, HAIR, SKIN, type Race, type Appearance } from '../../shared/rpg/races.js'
import { template } from '../../shared/rpg/items.js'
import type { Character } from '../../shared/rpg/save.js'
import { jointSkin } from './joint-skin.js'
import { ANATOMICAL_SIDE } from '../animation/grip.js'
import * as T from 'three'
import { Batch, lathe, mesh, tube } from './geometry.js'
import { paintedTexture } from './materials.js'
import { CLOTH, hood, patch, simpleWeapon, type Outfit } from './starting-kit.js'
import { forgedWeapon, shield, sword, type EquipmentMaterials } from './equipment.js'

function loft(rings: [number, number, number, number][], segments = 24, head = false) {
  const vertices: number[] = [], uv: number[] = [], indices: number[] = []
  for (let r = 0; r < rings.length; r++) {
    const [y, width, depth, shift] = rings[r]
    for (let j = 0; j <= segments; j++) {
      const a = j / segments * Math.PI * 2
      const front = Math.cos(a)
      const recess = head ? Math.max(0, front) * Math.exp(-((Math.abs(Math.sin(a)) - .48) ** 2) * 32) * Math.exp(-((y - .136) ** 2) * 5400) * .014 : 0
      vertices.push(Math.sin(a) * width, y, front * depth + shift - recess)
      uv.push(j / segments, r / (rings.length - 1))
      if (r === 0 || j === segments) continue
      const i = r * (segments + 1) + j, previous = i - segments - 1
      indices.push(previous, previous + 1, i + 1, previous, i + 1, i)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const normals = geo.getAttribute('normal')
  const seamNormal = new T.Vector3()
  for (let ring = 0; ring < rings.length; ring++) {
    const a = ring * (segments + 1), b = a + segments
    seamNormal.set(normals.getX(a) + normals.getX(b), normals.getY(a) + normals.getY(b), normals.getZ(a) + normals.getZ(b)).normalize()
    normals.setXYZ(a, seamNormal.x, seamNormal.y, seamNormal.z)
    normals.setXYZ(b, seamNormal.x, seamNormal.y, seamNormal.z)
  }
  return geo
}

function ellipsoid(parent: T.Object3D, m: T.Material, center: [number, number, number], scale: [number, number, number], segments = 14) {
  return mesh(parent, new T.SphereGeometry(1, segments, 10).scale(...scale), m, ...center)
}
function joint(parent: T.Object3D, name: string, x: number, y: number, z: number) {
  const node = new T.Bone()
  node.name = name
  node.position.set(x, y, z)
  parent.add(node)
  return node
}
function surface(color: number, roughness = .83, metalness = 0, map?: T.Texture) {
  return new T.MeshStandardMaterial({ color, roughness, metalness, map: map ?? null })
}
function makeCloak(parent: T.Object3D, m: T.Material, border: T.Material, torn = false) {
  const width = .62, length = .86
  const geo = new T.PlaneGeometry(width, length, 20, 22)
  const p = geo.getAttribute('position')
  const si: number[] = [], sw: number[] = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), t = .5 - p.getY(i) / length
    p.setXYZ(i, x * (.73 + t * .42), -t * length + (t ** 10) * (Math.abs(x) * .19 + (torn ? .15 * Math.abs(Math.sin(x * 39)) : 0)),
      Math.sin(x * 26 + t * .8) * (.011 + t * .029) - t * .09)
    const index = t < .5 ? 0 : 1
    const blend = t < .5 ? t * 2 : (t - .5) * 2
    si.push(index, index + 1, 0, 0)
    sw.push(1 - blend, blend, 0, 0)
  }
  geo.computeVertexNormals()
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4))
  geo.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4))
  const cloak = new T.SkinnedMesh(geo, m)
  cloak.position.set(0, .466, -.192)
  cloak.frustumCulled = false
  cloak.castShadow = true
  const bones = [new T.Bone(), new T.Bone(), new T.Bone()]
  bones[1].position.y = bones[2].position.y = -length / 2
  cloak.add(bones[0])
  bones[0].add(bones[1])
  bones[1].add(bones[2])
  parent.add(cloak)
  // Attach bind matrices before the character is translated into the room.
  cloak.bind(new T.Skeleton(bones))
  mesh(parent, tube([[-.233, .48, -.162], [0, .496, -.215], [.233, .48, -.162]], .018), border)
  return bones
}

function face(parent: T.Object3D, undead: boolean, detail: T.Object3D, race: Race = 'human', look: Appearance = DEFAULT_LOOK) {
  const eyelids: T.Bone[] = []
  const marked = { human: SKIN[look.skin], elf: SKIN[look.skin], dwarf: SKIN[look.skin], orc: [0x817b5f,0x625f50,0x929178,0x535644][look.skin],
    ashborn: [0xafa9a0,0x827d90,0xc4b6ad,0x656677][look.skin], reptile: [0x889456,0x5a775e,0x9c9e6a,0x536758][look.skin] }
  const skin = surface(undead ? 0xd4c4a4 : marked[race])
  const skinShade = surface(undead ? 0xa5a187 : new T.Color(marked[race]).multiplyScalar(.72).getHex())
  const hair = surface(HAIR[look.hairColor])
  const hairLight = surface(new T.Color(HAIR[look.hairColor]).multiplyScalar(1.42).getHex())
  const dark = surface(0x332a35)
  const eye = surface(0xcfd4be)
  const iris = new T.MeshStandardMaterial({ color: undead ? 0xffa765 : EYES[look.eyes], emissive: undead ? 0xc75127 : 0x000000, emissiveIntensity: .5 })
  const skull: [number, number, number, number][] = [[-.036,.045,.052,.027],[-.007,.072,.075,.028],[.03,.093,.09,.009],
    [.067,.104,.089,.005],[.102,.108,.097,.002],[.135,.101,.087,-.006],[.164,.109,.092,0],
    [.204,.097,.088,-.003],[.239,.058,.064,-.008],[.25,.002,.005,-.022]]
  const jaw = { human: 1, elf: .75, dwarf: 1.16, orc: 1.33, ashborn: .78, reptile: .87 }[race]
  const brow = { human: 1, elf: .95, dwarf: 1.14, orc: 1.16, ashborn: 1.01, reptile: 1.04 }[race]
  if (!undead) for (const ring of skull) {
    const lower = 1 - T.MathUtils.smoothstep(ring[0], .035, .135)
    ring[1] *= T.MathUtils.lerp(brow, jaw + look.face * .06, lower)
    ring[2] *= T.MathUtils.lerp(1, jaw, lower)
    if (race === 'orc') ring[3] += lower * .026
    if (race === 'ashborn' && ring[0] < .16) ring[3] -= .008
  }
  mesh(parent, loft(skull, 30, true), skin)
  for (const side of [-1, 1]) {
    if (!undead && race === 'elf') {
      const ear = loft([[-.037,.005,.006,0],[-.021,.019,.011,0],[.006,.025,.015,-.004],[.038,.014,.009,-.008],[.077,.001,.001,-.024]], 9)
      const tip = mesh(parent, ear, skin, side * .113, .133, -.005)
      tip.rotation.z = -side * .82
      tip.rotation.x = -.52
      ellipsoid(detail, skinShade, [side*.128,.14,.006],[.013,.021,.006], 9).rotation.z = -side*.7
    } else {
      ellipsoid(parent, skin, [side*.107*brow,.106,-.003],[.021,.037,.019])
      ellipsoid(detail, skinShade, [side*.12*brow,.105,.009],[.008,.022,.009])
    }
    if (!undead && race === 'orc') {
      const tusk=mesh(parent,tube([[0,0,0],[side*.005,.024,.008],[side*.003,.046,.002]],.011,6),eye,side*.067,.036,.119)
      tusk.rotation.z=side*.12
      ellipsoid(detail,skinShade,[side*.067,.056,.105],[.022,.035,.025],9)
    }
    const depth = race === 'dwarf' || race === 'orc' ? .085 : .076
    if(!undead){
      const temple = race==='dwarf'? .047 : .039
      ellipsoid(detail,skin,[side*.067*brow,.106,.068],[temple,.032,.025],11)
      ellipsoid(detail,skin,[side*.045*brow,.151,.077],[.029,.014,.017],10).rotation.z=side*-.1
    }
    const eyeX = side * .045 * brow
    const shape = race === 'reptile' ? 1.12 : race === 'elf' ? .79 : 1
    ellipsoid(parent, dark, [eyeX,.132,depth],[undead ? .028 : .022,undead ? .024 : .009*shape,.009])
    const eyeRig = joint(detail, 'eyelid', eyeX, .132, depth)
    eyelids.push(eyeRig)
    if (!undead) ellipsoid(eyeRig, eye, [0,0,.008],[.016,.0054*shape,.005])
    ellipsoid(eyeRig, iris, [-side*.002,0,.013],[undead ? .012 : race === 'reptile' ? .003 : .005,undead ? .01 : .0055,.002])
    const eyebrow=undead?.005:race==='dwarf'?.008:.005
    mesh(detail,tube([[side*.02,.157,depth+.007],[side*.046*brow,.159,depth+.010],[side*.071*brow,.151,depth-.002]],eyebrow,5),undead?skinShade:hair)
    if (!undead) ellipsoid(detail, skinShade, [side * .02, .089, .099], [.011, .008, .01])
  }
  if (undead) {
    ellipsoid(parent, dark, [0, .091, .091], [.017, .018, .01])
    for (const sign of [-1, 1]) for (let i = -3; i <= 3; i++) {
      ellipsoid(detail, skin, [i * .012, .052 + sign * .008, .104 - Math.abs(i) * .004], [.0056, .009, .007], 8)
    }
    mesh(parent, tube([[-.049, .05, .093], [0, .055, .102], [.049, .05, .093]], .009, 5), dark)
    return eyelids
  }
  const nose = race === 'dwarf' ? 1.27 : race === 'elf' ? .88 : 1
  const snout=race==='dwarf'?.024:race==='elf'?.006:.014
  mesh(parent, loft([[.079,.008,.008,.101],[.092,.019,.024,.106+snout],[.112,.014,.022,.099+snout*.6],
    [.136,.011,.013,.082+snout*.42],[.158,.006,.006,.077]],14).scale(nose,1,1),skin)
  if(race!=='reptile')for(const side of [-1,1])
    ellipsoid(detail,skinShade,[side*.012*nose,.091,.121+snout],[.0085,.004,.003],8)
  mesh(parent, tube([[-.034, .052, .091], [0, .055, .106], [.034, .052, .091]], .004, 5), dark)
  mesh(detail, tube([[-.029, .045, .097], [0, .043, .107], [.029, .045, .097]], .005, 5), skinShade)
  if (race === 'reptile') {
    ellipsoid(parent, skin, [0,.094,.114], [.079,.058,.091])
    ellipsoid(parent, skinShade, [0,.046,.13], [.071,.028,.075])
    mesh(parent, tube([[-.063,.069,.143],[0,.066,.204],[.063,.069,.143]], .003, 5), dark)
    for (let i = 0; i < 5; i++) mesh(parent, new T.ConeGeometry(.015,.04,5), skinShade, 0, .25 - i*.019, -.048 - i*.012).rotation.x = -.58
    return eyelids
  }
  if (race === 'ashborn') mesh(parent, tube([[-.072,.197,.065],[-.059,.174,.077],[-.075,.158,.067],[-.052,.144,.08]], .0026, 4), surface(0x5a437d))
  if (look.beard === 3) mesh(detail,tube([[-.039,.046,.104],[-.022,.061,.117],[0,.057,.116],[.022,.061,.117],[.039,.046,.104]],.006,6),hair)
  if (look.beard === 1 || look.beard === 2) {
    const broad=race==='dwarf'?1.16:1
    const long=look.beard===2||race==='dwarf'
    const beardGrowth=loft([[long?-.086:-.036,.041,.066,.065],[-.019,.077*broad,.089,.068],[.024,.092*broad,.092,.027],
      [.061,.095*broad,.091,.01]],25)
    const positions=beardGrowth.getAttribute('position')
    for(let i=positions.count-26;i<positions.count;i++){
      const edge=Math.abs(positions.getX(i))/(.095*broad)
      positions.setY(i,.028+.061*edge**2.3+Math.sin(i*2.4)*.007)
    }
    beardGrowth.computeVertexNormals()
    mesh(parent,beardGrowth,hair)
    for(let i=-4;i<=4;i++){
      const x=i*.016
      mesh(detail,tube([[x,.039,.11+(1-Math.abs(i/4))*.014],[x*.88,-.001,.147-Math.abs(i)*.005],
        [x*.69,long?-.075:-.024,.119-Math.abs(i)*.004]],.0035,5),hairLight)
    }
  }
  if (race === 'dwarf' && look.beard === 2) for (const side of [-1,1]) {
    for (let strand=0; strand<3; strand++) {
      const x = side * .038
      const points: [number,number,number][] = []
      for (let k=0; k<9; k++) {
        const angle = k * 1.23 + strand * Math.PI * 2 / 3
        points.push([x + Math.sin(angle)*.008, .035-k*.017, .114+Math.cos(angle)*.008-k*.0015])
      }
      mesh(detail,tube(points,.0065,5),strand===1 ? hairLight : hair)
    }
    ellipsoid(detail,hairLight,[side*.038,-.108,.10],[.012,.008,.012],8)
  }
  if (!look.hair) return eyelids
  const hairCrown = joint(parent, 'hairCrown', 0,0,0)
  if (look.hair === 2) ellipsoid(hairCrown, hair, [0,.115,-.11], [.073,.115,.038])
  if (look.hair === 3) {
    mesh(hairCrown, tube([[0,.184,-.11],[0,.147,-.159],[.014,.071,-.177],[.029,-.008,-.15]],.028,8),hair)
    ellipsoid(hairCrown,hairLight,[0,.154,-.155],[.032,.011,.027],9)
  }
  if (look.hair === 4) for (let i=0; i<6; i++) {
    const x=(i-2.5)*.032
    mesh(hairCrown,tube([[x*.66,.227,.027],[x*.85,.28-i%2*.025,.072],[x+.015,.207,.117],[x+.021,.154+i%3*.015,.091]],.014,5),i%2?hair:hairLight)
  }
  const cap=loft([[.127,.084,.06,-.035],[.156,.112,.093,-.024],[.2,.115,.107,-.01],
    [.233,.101,.089,-.004],[.254,.071,.067,-.017],[.265,.009,.013,-.031]],26)
  const hairline=cap.getAttribute('position')
  for(let i=0;i<54;i++) {
    const side=hairline.getX(i)
    if(hairline.getZ(i)>0) hairline.setY(i,hairline.getY(i)+.025+.014*Math.sin(side*32)+.02*Math.cos(side*17))
  }
  cap.computeVertexNormals()
  mesh(hairCrown,cap,hair)
  ellipsoid(hairCrown, hair, [0, .146, -.067], [.097, .072, .046])
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * .0165
    const y = .226 - Math.abs(i - 6) * .004
    mesh(hairCrown, tube([[x * .91, y - .026, .077 - Math.abs(x) * .32],
      [x * .83 + .014, y + .019, .071 - Math.abs(x) * .38], [x * .63 + .02, y + .026, -.031],
      [x * .7, y - .088 + Math.abs(x) * .29, -.106]], .0065, 4), i % 3 === 0 ? hairLight : hair)
  }
  for (const x of [-.088, .088]) {
    ellipsoid(hairCrown, hair, [x, .154, .037], [.021, .054, .029])
  }
  return eyelids
}

function boneLimb(parent: T.Object3D, length: number, radius: number, bone: T.Material, shin = false) {
  mesh(parent, lathe([[radius * .67, -length], [radius, -length * .88], [radius * .54, -length * .68],
    [radius * .49, -length * .27], [radius * .92, -length * .07], [radius * .55, .005]], 10), bone)
  if (shin) mesh(parent, tube([[.038, -.014, -.012], [.057, -length * .43, -.013], [.043, -length * .91, 0]], radius * .4, 6), bone)
}
export function makeCharacter(kind: 'human' | 'skeleton' | 'guard', outfit: Outfit = 'armor', avatar?: Pick<Character, 'race' | 'look' | 'gear'>, role?: EnemyRole, unified = true) {
  const undead = kind !== 'human'
  const starter = !undead && outfit !== 'armor' ? outfit : undefined
  const cloth = starter ? CLOTH[starter] : undefined
  const root = new T.Group()
  const physique = {
    human:{shoulder:.27,hip:.116,shirt:1,depth:1,neck:1,limb:1,hand:1},
    elf:{shoulder:.247,hip:.107,shirt:.91,depth:.92,neck:.89,limb:.88,hand:.91},
    dwarf:{shoulder:.306,hip:.137,shirt:1.17,depth:1.32,neck:1.22,limb:1.22,hand:1.25},
    orc:{shoulder:.321,hip:.135,shirt:1.18,depth:1.22,neck:1.43,limb:1.23,hand:1.33},
    ashborn:{shoulder:.254,hip:.113,shirt:.96,depth:.91,neck:.94,limb:.93,hand:.95},
    reptile:{shoulder:.255,hip:.113,shirt:.94,depth:1.14,neck:1.06,limb:.96,hand:1.07}
  }
  const race = avatar?.race ?? 'human'
  const look = avatar?.look ?? DEFAULT_LOOK
  const anatomy=physique[race]
  const proportions=BODY_PROPORTIONS[race]
  if (avatar && !undead) root.scale.set(proportions.width * (1 + look.build * .042),proportions.height,proportions.width)
  if (role === 'boss') root.scale.setScalar(1.28)
  else if (role==='rot-king')root.scale.set(1.48,1.27,1.34)
  else if (role==='high-priest')root.scale.set(1.04,1.18,1.03)
  else if (role==='bonebeast')root.scale.set(1.37,.71,1.25)
  else if (role==='venomkin')root.scale.set(.80,.85,1.09)
  else if (role==='knight')root.scale.set(1.11,1.13,1.10)
  else if (role === 'brute') root.scale.set(1.13,1.09,1.13)
  const hips = joint(root, 'pelvis', 0, .87, 0)
  const torso = joint(hips, 'spine', 0, .045, 0)
  const chest = joint(torso,'chest',0,.325,0)
  let shirt:T.BufferGeometry|undefined
  let collar:T.BufferGeometry|undefined
  let trousers:T.BufferGeometry|undefined
  let skirt:T.BufferGeometry|undefined
  const neck = joint(chest,'neck',0,.188,.008)
  const head = joint(neck, 'head', 0, .079, .010)
  const detail = joint(head, 'faceDetails', 0, 0, 0)
  const slots = {
    head: joint(head, 'gearHead', 0, 0, 0), torso: joint(torso, 'gearTorso', 0, 0, 0),
    cape: joint(torso, 'gearCape', 0, 0, 0), bag: joint(torso, 'gearBag', 0, .26, -.13)
  }
  const steelTexture = paintedTexture('metal', 540)
  const clothTexture = paintedTexture('cloth', 412)
  const bone = surface(0xcec0a0)
  const m: EquipmentMaterials = {
    steel: surface(undead ? 0x6e6964 : starter ? 0x605352 : 0x899aaa, .46, .56, steelTexture),
    edge: surface(starter ? 0x9d7f67 : 0xcbd7dc, .42, .52, steelTexture), gold: surface(cloth?.trim ?? 0xc3a46d, .68, starter ? 0 : .42, starter ? clothTexture : steelTexture),
    leather: surface(starter === 'farmer' ? 0x6e543c : 0x66504a, .95, 0, clothTexture),
    fabric: surface(undead ? 0x5e343a : cloth?.top ?? 0x35687b, .89, 0, clothTexture)
  }
  const under = surface(cloth?.base ?? 0x303d4a, .98, 0, clothTexture)
  const cloakMat = new T.MeshStandardMaterial({ color: 0x305d75, roughness: .96, map: clothTexture, side: T.DoubleSide })
  const eyelids = face(head, undead, detail, race, look)
  if(!undead&&race==='dwarf')head.scale.set(.92,1.19,1.04)
  if(!undead&&race==='orc')head.scale.set(1.06,.98,1.13)
  const tail = race === 'reptile' && !undead ? joint(hips, 'tail', 0,0,-.085) : undefined
  const tailMiddle=tail&&unified ? joint(tail,'tailMiddle',.031,-.249,-.34) : undefined
  const tailTip=tailMiddle ? joint(tailMiddle,'tailTip',.081,-.111,-.24) : undefined
  let tailSurface:{geometry:T.BufferGeometry;material:T.Material}|undefined
  if (tail) {
    const scales = surface([0x889456,0x5a775e,0x9c9e6a,0x536758][look.skin], .89)
    if(tailMiddle&&tailTip){
      const geometry=tube([[0,0,0],[0,-.15,-.19],[.054,-.29,-.4],[.1,-.35,-.55],[.14,-.38,-.69],[.18,-.40,-.79]],.043,8)
      const position=geometry.getAttribute('position')
      for(let i=0;i<position.count;i++){
        const at=T.MathUtils.clamp(-position.getZ(i)/.8,0,1), scale=1-at*.76
        position.setX(i,position.getX(i)*scale + at*.12)
      }
      geometry.computeVertexNormals()
      tailSurface={geometry,material:scales}
    }else{
      mesh(tail, tube([[0,0,0],[0,-.15,-.19],[.054,-.29,-.4],[.1,-.35,-.55]], .044, 7), scales)
      mesh(tail, tube([[.1,-.35,-.55],[.14,-.38,-.69],[.18,-.40,-.79]], .022, 7), scales)
    }
  }
  if (avatar?.gear.torso && ['plate','leather','chain','doublet','hardleather'].includes(avatar.gear.torso.template)) {
    mesh(slots.torso, loft([[.11,.16,.14,.01],[.21,.217,.159,.006],[.375,.255,.153,0],[.46,.17,.12,0]], 19),
      avatar.gear.torso.template==='doublet'?m.fabric:['leather','hardleather'].includes(avatar.gear.torso.template)?m.leather:m.steel)
    if(avatar.gear.torso.template==='chain') for(let row=0;row<7;row++) for(let x=0;x<8;x++){
      const offset=(x-3.5+row%2*.43)*.043
      mesh(slots.torso,new T.TorusGeometry(.023,.004,4,8),m.edge,offset,.168+row*.037,.149+(.035-Math.abs(offset)*.20))
    }
  }
  if (avatar?.gear.head?.template === 'helm') head.children.filter(child => child.name === 'hairCrown').forEach(child => { child.visible = false })
  if (starter === 'drifter') hood(slots.head, m.fabric, m.gold)
  let cloak: T.Bone[] = []
  if (undead) {
    mesh(torso, tube([[0, .02, -.035], [0, .24, -.043], [0, .44, -.027], [0, .61, .015]], .042), bone)
    for (let i = 0; i < 7; i++) for (const side of [-1, 1]) {
      const y = .18 + i * .045, width = .14 + Math.sin(i / 7 * Math.PI) * .07
      mesh(torso, tube([[.01 * side, y + .017, -.06], [side * width * .76, y+.018, -.08],
        [side * width, y, .006], [side * width * .65, y - .028, .094], [.017 * side, y - .046, .097]],
      .012 + i * .00065, 6), bone)
    }
    mesh(torso, tube([[-.207, .43, .052], [0, .39, .08], [.207, .43, .052]], .025), bone)
    for (const x of [-.114, .114]) ellipsoid(hips, bone, [x, .06, 0], [.093, .102, .075])
    if (kind === 'guard' && !['archer','rotter','rot-king','bonebeast','venomkin','warlock','high-priest'].includes(role??'')) {
      mesh(torso, loft([[.21, .013, .041, .117], [.25, .144, .084, .054], [.43, .211, .095, .053],
        [.49, .151, .09, .02]], 18), m.steel)
      mesh(head, loft([[.159, .116, .111, -.01], [.204, .12, .113, -.009], [.247, .096, .099, -.011],
        [.28, .067, .063, -.017], [.301, .005, .01, -.016]], 23), m.steel)
    }
  } else if (starter) {
    collar=loft([[.389, .075, .073, 0], [.51, .073, .067, 0], [.598, .071, .064, .011]], 14)
    shirt=loft([[-.13, .196, .126, 0], [.02, .171, .109, 0], [.22, .203, .125, .008],
      [.375, .245, .133, .005], [.453, .225, .112, -.01], [.506, .097, .082, 0]], 22)
    trousers=loft([[-.178,.174,.12,0],[-.124,.207,.126,0],[-.065,.2,.124,0],[.04,.185,.12,0],[.13,.172,.11,0]],18)
    const waist = lathe([[.181, -.017], [.183, -.009], [.18, .009], [.178, .016]], 24).scale(1.06, 1, .72)
    mesh(hips, waist, starter === 'drifter' ? m.gold : m.leather, 0, -.02, .006)
    patch(torso, m.gold, -.09, .239, .134, .083, .104, -.22)
    patch(torso, m.leather, .098, .115, -.123, .09, .10, .11)
    mesh(torso, tube([[-.092, .487, .059], [-.023, .339, .146], [.054, .265, .141]], .008, 5), m.gold)
    if (starter === 'student') {
      skirt=loft([[-.54,.252,.146,-.014],[-.45,.246,.14,-.006],[-.33,.23,.135,0],[-.20,.22,.127,0],[-.11,.20,.126,0],[-.02,.19,.123,0]],22)
      patch(hips, m.gold, .083, -.344, .132, .079, .126, .18)
      patch(hips, m.leather, -.098, -.455, .132, .098, .111, -.08)
    } else if (starter === 'drifter') {
      cloak = makeCloak(slots.cape, new T.MeshStandardMaterial({ color: 0x514144, roughness: .98, map: clothTexture, side: T.DoubleSide }), m.gold, true)
      mesh(hips, tube([[.07, -.017, .137], [.119, -.078, .144], [.117, -.168, .147]], .01, 6), m.gold)
    } else {
      mesh(torso, tube([[.16, .439, .095], [.147, .301, .122], [.123, .052, .117]], .009, 5), m.leather)
      patch(hips, m.gold, -.073, -.13, .119, .09, .093, .12)
    }
  } else {
    collar=loft([[.35,.083,.073,0],[.49,.084,.071,0],[.59,.072,.065,.013]],16)
    trousers=loft([[-.17,.221,.117,-.014],[-.13,.219,.123,-.012],[-.07,.226,.13,-.017],[.04,.196,.121,-.008],[.15,.172,.114,0]],18)
    shirt=loft([[0, .165, .103, 0], [.12, .174, .12, -.006], [.24, .205, .128, 0],
      [.37, .263, .141, -.014], [.454, .247, .124, -.004], [.515, .105, .091, 0]])
    mesh(torso, loft([[.112, .174, .117, .004], [.16, .189, .136, .004], [.224, .214, .143, .002],
      [.353, .256, .157, -.009], [.418, .22, .152, -.009], [.477, .139, .112, 0]]), m.steel)
    for (let i = 0; i < 3; i++) {
      const y = .077 + i * .042
      mesh(torso, loft([[y - .035, .179 + i * .003, .112 + i * .007, .004], [y, .179 + i * .005, .129 + i * .006, .008]], 20), m.edge)
    }
    for (const side of [-1, 1]) {
      mesh(torso, tube([[0, .246, .148], [.12 * side, .275, .131], [.198 * side, .357, .098],
        [.133 * side, .459, .093]], .008, 5), m.gold)
      for (let i = 0; i < 3; i++) ellipsoid(torso, m.edge, [side * (.092 + i * .042), .352 + i * .025, .143 - i * .017], [.013, .013, .008], 8)
    }
    mesh(hips, loft([[.02, .193, .124, 0], [.079, .191, .126, 0]], 24), m.leather)
    mesh(hips, new T.BoxGeometry(.084, .072, .028), m.gold, 0, .054, .128)
    mesh(hips, new T.BoxGeometry(.046, .038, .03), m.leather, 0, .054, .142)
    for (const x of [-.164, .164]) mesh(hips, lathe([[.034, -.104], [.058, -.071], [.057, .019], [.034, .038]], 10), m.leather, x, 0, .095)
    cloak = makeCloak(slots.cape, cloakMat, m.gold)
  }
  if (!undead) {
    shirt?.scale(anatomy.shirt,1,anatomy.depth)
    collar?.scale(anatomy.neck,1,anatomy.neck)
  }
  const arms = Object.entries(ANATOMICAL_SIDE).map(([label, side]) => {
    const clavicle=joint(chest,label+'Collarbone',side*.09,.112,0)
    const upper = joint(clavicle, label + 'UpperArm', side*(anatomy.shoulder-.09),0,0)
    const lower = joint(upper, label + 'Forearm', 0, -.297, 0)
    const hand = joint(lower, label + 'Hand', 0, -.267, .015)
    if (undead) {
      boneLimb(upper, .289, .046, bone)
      boneLimb(lower, .256, .036, bone, true)
      ellipsoid(hand, bone, [0, -.04, 0], [.051, .068, .03])
      if (kind === 'guard') mesh(upper, loft([[-.139, .073, .084, 0], [-.087, .113, .106, 0],
        [.004, .123, .109, .004], [.074, .038, .045, .017]], 16), m.steel)
    } else if (starter) {
      if(!unified) ellipsoid(upper, m.fabric, [-side * .014, -.023, 0], [.079, .086, .073], 12)
      if(!unified) mesh(upper, loft([[-.3, .063, .06, 0], [-.235, .071, .075, 0], [-.11, .088, .08, .003], [.038, .069, .071, 0]], 17), m.fabric)
      if(!unified) mesh(lower, loft([[-.261, .044, .051, 0], [-.186, .059, .061, 0], [-.069, .068, .071, 0], [.014, .059, .054, 0]], 16), starter === 'farmer' ? under : m.fabric)
      mesh(lower, lathe([[.046, 0], [.056, .016], [.052, .046]], 11), m.gold, 0, -.237, 0)
      if(!unified) ellipsoid(hand, m.leather, [0, -.052, 0], [.049, .071, .036])
    } else {
      if(!unified) mesh(upper, loft([[-.303, .063, .061, 0], [-.205, .077, .077, -.008], [-.108, .09, .081, .008], [.035, .065, .075, 0]]), under)
      mesh(upper, loft([[-.14, .084, .1, 0], [-.105, .122, .118, .007], [-.037, .139, .125, .003],
        [.034, .101, .098, .008], [.077, .041, .043, .017]], 22), m.steel)
      for (const y of [-.124, -.064]) mesh(upper, loft([[y - .012, .12, .117, .004], [y, .126, .121, .004]], 20), m.gold)
      if(!unified) mesh(lower, loft([[-.269, .044, .051, .004], [-.196, .06, .064, .003], [-.081, .073, .076, 0], [-.016, .053, .056, 0]], 18), m.leather)
      mesh(lower, loft([[-.21, .057, .065, .013], [-.195, .064, .067, .011], [-.081, .077, .074, .01],
        [-.05, .055, .057, .01]], 16), m.steel)
      if(!unified) ellipsoid(hand, m.leather, [0, -.052, 0], [.051, .074, .04])
      for (let j = 0; j < 4; j++) ellipsoid(hand, m.steel, [j * .021 - .032, -.066, .031], [.011, .022, .009], 8)
    }
    const fingers=joint(hand,label+'Fingers',0,-.071,.017)
    if (!undead && starter) {
      for(const x of [-.029,-.010,.012,.031]) ellipsoid(fingers,m.leather,[x,-.014,.012],[.010,.028,.015],8)
      ellipsoid(hand,m.leather,[side*.043,-.034,.020],[.018,.035,.018],8).rotation.z=side*.27
    }
    if (!undead && anatomy.limb!==1) {
      for(const limb of [upper,lower,hand]) for(const node of limb.children) if(node instanceof T.Mesh) {
        const width=limb===hand?anatomy.hand:anatomy.limb
        node.geometry.scale(width,1,width)
      }
    }
    return { upper, lower, hand, clavicle, fingers }
  })
  const legs = [-1, 1].map(side => {
    const label = side === ANATOMICAL_SIDE.right ? 'right' : 'left'
    const upper = joint(hips, label + 'Thigh', side * anatomy.hip, -.047, 0)
    const lower = joint(upper, label + 'Shin', 0, -.4, 0)
    const foot = joint(lower, label + 'Foot', 0, -.35, .007)
    const toe = joint(foot,label+'Toe',0,-.042,.09)
    if (undead) {
      boneLimb(upper, .4, .046, bone)
      boneLimb(lower, .343, .044, bone, true)
      ellipsoid(foot, bone, [0, -.021, .038], [.058, .036, .10])
    } else {
      if(!unified) mesh(upper, loft([[-.41, .065, .069, .001], [-.293, .084, .088, -.009], [-.131, .105, .109, 0],
        [.005, .099, .08, 0]], 22), under)
      if (starter) {
        if(!unified) mesh(lower, loft([[-.36, .055, .061, 0], [-.21, .072, .072, 0], [-.12, .073, .077, 0], [.021, .064, .069, 0]], 16), under)
        if (starter === 'farmer' && side < 0) patch(lower, m.gold, 0, -.096, .08, .074, .094, -.22)
        if (starter !== 'student') mesh(lower, lathe([[.056, 0], [.064, .043], [.075, .108]], 14), m.leather, 0, -.35, 0)
        if(!unified||starter!=='student')ellipsoid(foot, starter === 'student' ? m.fabric : m.leather, [0, -.039, .063], [.072, .06, .135])
        ellipsoid(foot, under, [0, -.073, .058], [.076, .02, .132])
        return { upper, lower, foot, toe }
      }
      ellipsoid(lower, m.steel, [0, -.017, .028], [.077, .091, .085])
      if(!unified) mesh(lower, loft([[-.354, .055, .065, .006], [-.245, .066, .071, -.006], [-.127, .081, .089, -.012],
        [-.068, .078, .078, 0]], 19), m.leather)
      mesh(lower, loft([[-.299, .06, .066, .013], [-.267, .07, .073, .015], [-.089, .075, .078, .017]], 18), m.steel)
      mesh(lower, loft([[-.169, .085, .091, -.009], [-.152, .087, .092, -.009]], 14), m.gold)
      ellipsoid(foot, m.leather, [0, -.031, .057], [.071, .064, .137])
      ellipsoid(foot, m.steel, [0, -.036, .126], [.069, .05, .072])
      ellipsoid(foot, under, [0, -.073, .059], [.077, .021, .139])
    }
    return { upper, lower, foot, toe }
  })
  const gear = {
    ...slots,
    shoulders: arms.map(({ upper }) => joint(upper, 'gearShoulder', 0, 0, 0)),
    gloves: arms.map(({ hand }) => joint(hand, 'gearGlove', 0, 0, 0)),
    legs: legs.map(({ upper }) => joint(upper, 'gearLeg', 0, 0, 0)),
    footwear: legs.map(({ foot }) => joint(foot, 'gearFootwear', 0, 0, 0)),
    mainHand: joint(arms[0].hand, 'gearMainHand', 0, 0, 0),
    offHand: joint(arms[1].hand, 'gearOffHand', 0, 0, 0)
  }
  let skeleton: T.Skeleton | undefined
  if (!undead) {
    root.updateMatrixWorld(true)
    const joints=[hips,torso,chest,neck,head,...arms.flatMap(arm=>[arm.clavicle,arm.upper,arm.lower,arm.hand,arm.fingers]),
      ...legs.flatMap(leg=>[leg.upper,leg.lower,leg.foot,leg.toe]),...(tail?[tail]:[]),...(tailMiddle&&tailTip?[tailMiddle,tailTip]:[])]
    skeleton=unified?new T.Skeleton(joints):undefined
    if(shirt) weightedCloth(torso,shirt,starter?m.fabric:under,[hips,torso,chest,...arms.map(arm=>arm.upper),...legs.map(leg=>leg.upper)],shirtWeights,skeleton)
    if(collar) weightedCloth(torso,collar,m.leather,[chest,neck,head],(_x,y)=>{
      const high=T.MathUtils.smoothstep(y,.53,.61)
      const low=1-T.MathUtils.smoothstep(y,.40,.54)
      return [[0,low],[1,1-low-high],[2,high]]
    },skeleton)
    if(skeleton){
      const sleeveProfile:[number,number,number,number][]=[[-.585,.042,.045,.012],[-.552,.043,.048,.011],
        [-.51,.051,.054,.008],[-.45,.061,.062,.004],[-.375,.065,.064,.002],[-.322,.063,.061,0],[-.286,.064,.061,0],
        [-.245,.073,.069,0],[-.15,.084,.076,0],[-.069,.084,.075,0],[0,.074,.073,0],[.053,.060,.055,0]]
      for(const {upper,lower,hand,clavicle,fingers} of arms){
        const sleeve=loft(sleeveProfile,14).scale(anatomy.limb,1,anatomy.limb)
        const garment=weightedCloth(upper,sleeve,starter?m.fabric:under,[clavicle,upper,lower,hand],
          (_x,y)=>jointBands(y,[[.028,.065],[-.297,.075],[-.564,.047]]),skeleton)
        garment.name='continuous-sleeve'
        const palm=new T.SphereGeometry(1,10,9).scale(.05*anatomy.hand,.073,.039*anatomy.hand).translate(0,-.049,0)
        weightedCloth(hand,palm,m.leather,[lower,hand,fingers],(_x,y)=>jointBands(y,[[.004,.039],[-.077,.035]]),skeleton).name='bound-palm'
      }
      for(const {upper,lower,foot,toe} of legs){
        const leg=loft([[-.761,.055,.057,.008],[-.718,.062,.06,.008],[-.65,.062,.068,0],[-.57,.074,.078,-.011],
          [-.469,.072,.073,0],[-.42,.065,.067,0],[-.37,.068,.072,0],[-.318,.079,.081,-.002],
          [-.25,.095,.094,0],[-.128,.103,.104,0],[-.047,.102,.092,0],[.032,.088,.075,0]],15).scale(1+(anatomy.limb-1)*.57,1,1+(anatomy.limb-1)*.66)
        weightedCloth(upper,leg,under,[hips,upper,lower,foot],(_x,y)=>jointBands(y,[[.016,.108],[-.4,.074],[-.75,.067]]),skeleton).name='continuous-trouser'
        if(starter==='student'){
          const flat=new T.SphereGeometry(1,11,8).scale(.073,.054,.129).translate(0,-.04,.06)
          weightedCloth(foot,flat,m.fabric,[foot,toe],(_x,_y,z)=>[[0,1-T.MathUtils.smoothstep(z,.06,.15)],[1,T.MathUtils.smoothstep(z,.06,.15)]],skeleton).name='bound-shoe'
        }
      }
      for(const [geometry,material,limit] of [[trousers,under,.56],[skirt,m.fabric,.36]] as const)if(geometry){
        weightedCloth(hips,geometry,material,[hips,...legs.map(leg=>leg.upper)],(x,y)=>{
          const thighs=limit*(1-T.MathUtils.smoothstep(y,-.16,.02)), right=1-T.MathUtils.smoothstep(x,-.09,.09)
          return [[0,1-thighs],[1,thighs*right],[2,thighs*(1-right)]]
        },skeleton).name='bound-hip-cloth'
      }
      if(tailSurface&&tail&&tailMiddle&&tailTip)weightedCloth(tail,tailSurface.geometry,tailSurface.material,
        [tail,tailMiddle,tailTip],(_x,_y,z)=>jointBands(z,[[-.34,.16],[-.58,.14]]),skeleton).name='bound-tail'
    }else{
      if(trousers)mesh(hips,trousers,under)
      if(skirt)mesh(hips,skirt,m.fabric)
      const sleeves=arms.map(({upper,lower})=>jointSkin(upper,lower,.051*anatomy.limb,starter?m.fabric:under))
      const knees=legs.map(({upper,lower})=>jointSkin(upper,lower,.06,under))
      for(const bind of [...sleeves,...knees])bind()
    }
  }
  const worn=avatar?.gear
  if(undead===false&&worn){
    if(worn.head?.template==='hood'&&starter!=='drifter')hood(gear.head,under,m.leather)
    if(worn.head?.template==='helm'){
      mesh(gear.head,loft([[.143,.115,.108,0],[.18,.128,.112,0],[.231,.106,.108,-.01],[.272,.063,.063,-.023],[.292,.018,.017,-.025]],18),m.steel)
      mesh(gear.head,new T.BoxGeometry(.035,.123,.033),m.edge,0,.135,.112)
    }
    if(worn.shoulders)for(const joint of gear.shoulders){
      mesh(joint,loft([[-.075,.107,.098,0],[-.005,.117,.105,0],[.056,.085,.092,0],[.087,.026,.035,0]],13),m.steel)
      mesh(joint,lathe([[.105,-.081],[.11,-.075],[.105,-.062]],12),m.gold)
    }
    if(worn.gloves)for(const joint of gear.gloves){
      mesh(joint,lathe([[.056,-.028],[.057,.021],[.051,.034]],11),m.leather)
      mesh(joint,new T.BoxGeometry(.068,.035,.014),m.gold,0,-.013,.046)
    }
    if(worn.legs)for(const joint of gear.legs){
      mesh(joint,loft([[-.27,.074,.072,.013],[-.19,.091,.085,.015],[-.06,.103,.080,.013]],12),m.leather)
      for(const x of [-.04,.04])mesh(joint,new T.BoxGeometry(.012,.22,.026),m.steel,x,-.16,.078)
    }
    if(worn.feet)for(const joint of gear.footwear){
      mesh(joint,loft([[-.084,.079,.135,.045],[-.066,.08,.134,.047],[-.041,.074,.12,.047]],12),m.leather)
    }
    if(worn.cape&&cloak.length===0)cloak=makeCloak(gear.cape,new T.MeshStandardMaterial({
      color:0x54424b,map:clothTexture,roughness:.94,side:T.DoubleSide}),m.gold,true)
  }
  if(role==='rotter'||role==='rot-king'){
    const sinew=surface(role==='rot-king'?0x615342:0x62534f,.98,0,clothTexture)
    mesh(torso,loft([[-.12,.20,.12,-.03],[.02,.194,.15,-.02],[.26,.23,.17,.012],[.45,.26,.14,-.013],[.54,.116,.09,-.015]],16),sinew)
    ellipsoid(head,sinew,[.015,.07,.008],[.110,.104,.115])
    for(const arm of arms){
      mesh(arm.upper,loft([[-.30,.047,.051,0],[-.23,.065,.063,0],[-.07,.101,.08,0],[.036,.068,.072,0]],12),sinew)
      for(let i=0;i<(role==='rot-king'?5:2);i++)mesh(arm.upper,tube([[0,.018,0],[.09,.065+i*.022,-.05],[.17,.126+i*.025,-.11]],.026-i*.002,5),bone)
    }
  } else if(role==='bonebeast'||role==='venomkin'){
    const hide=surface(role==='venomkin'?0x41493b:0x797163,.83,0,clothTexture)
    mesh(head,loft([[.024,.073,.054,.126],[.069,.092,.091,.111],[.124,.093,.1,.091],[.167,.099,.085,.049]],16),hide)
    mesh(torso,loft([[.05,.139,.11,-.052],[.23,.195,.16,-.061],[.45,.235,.16,-.045],[.55,.14,.11,-.022]],14),hide)
    for(let i=0;i<7;i++)mesh(torso,new T.ConeGeometry(.056,.18+i%2*.09,5),bone,0,.158+i*.065,-.158).rotation.x=-.78
    for(const arm of arms)for(let i=0;i<3;i++)mesh(arm.hand,new T.ConeGeometry(.018,.095,5),bone,(i-1)*.036,-.128,.035).rotation.x=Math.PI
  } else if(role==='warlock'||role==='high-priest'){
    const robe=surface(role==='high-priest'?0x52405b:0x352a49,.92,0,clothTexture)
    mesh(hips,loft([[-.64,.24,.17,0],[-.42,.254,.155,0],[-.12,.203,.134,0],[.08,.193,.107,0]],19),robe)
    mesh(torso,loft([[.03,.18,.117,0],[.26,.208,.14,0],[.411,.248,.137,0],[.52,.13,.107,-.032]],19),robe)
    hood(head,robe,m.gold)
    for(const d of [-1,1])mesh(head,tube([[d*.13,.166,0],[d*.141,.258,-.01],[d*.11,.35,-.018]],.019,5),m.gold)
  }
  const pack = avatar?.gear.bag
  if (pack && !undead) {
    const width = .106 + (template(pack).capacity ?? 6) * .0035
    ellipsoid(gear.bag,m.leather,[0,-.02,-.094],[width,.121+width*.36,.091],10)
    mesh(gear.bag,loft([[.024,width*.87,.058,-.105],[.079,width,.065,-.10],[.115,width*.69,.04,-.088]],10),m.fabric)
    for (const x of [-width*.51,width*.51]) {
      mesh(gear.bag,tube([[x,.09,-.132],[x,.032,-.171],[x,-.107,-.156]],.008,5),m.gold)
    }
  }
  const equipped=avatar?.gear.right?.template
  const handKit = avatar?.gear.right ? template(avatar.gear.right).weapon ?? starter : starter
  const blade = isSpecialtyWeapon(equipped)?forgedWeapon(gear.mainHand,equipped,m):
    handKit&&handKit!=='armor'?simpleWeapon(gear.mainHand,handKit,m):sword(gear.mainHand,m)
  if(avatar&&!equipped)blade.root.visible=false
  if(worn?.ring)mesh(arms[0].fingers,new T.TorusGeometry(.012,.003,4,11).rotateX(Math.PI/2),m.gold,-.011,-.012,.009)
  if(worn?.necklace)mesh(chest,new T.OctahedronGeometry(.043),m.gold,0,.077,.139)
  if(worn?.talisman)mesh(hips,new T.ConeGeometry(.031,.091,6),m.leather,.12,-.114,.139)
  const ranged=equipped==='longbow'?'bow':equipped
  let bowString:T.Line|undefined, supportGrip:T.Object3D|undefined
  if (ranged==='bow'||ranged==='crossbow') {
    blade.root.visible=false
    const holder=ranged==='bow'?gear.offHand:gear.mainHand
    if (ranged==='bow') {
      mesh(holder,tube([[0,-.40,.17],[0,-.24,.28],[0,0,.35],[0,.24,.28],[0,.40,.17]],.019,7),m.leather)
      const string=new T.BufferGeometry().setFromPoints([new T.Vector3(0,-.40,.17),new T.Vector3(0,0,.17),new T.Vector3(0,.40,.17)])
      bowString=new T.Line(string,new T.LineBasicMaterial({color:0xa48d6c}))
      bowString.frustumCulled=false
      holder.add(bowString)
      supportGrip=joint(holder,'bowNock',0,0,.17)
    } else {
      mesh(holder,new T.BoxGeometry(.076,.09,.42),m.leather,0,-.043,.13)
      mesh(holder,tube([[-.29,.01,.18],[-.16,.02,.31],[0,.02,.35],[.16,.02,.31],[.29,.01,.18]],.021,6),m.steel)
      mesh(holder,tube([[-.29,.01,.18],[.29,.01,.18]],.003,4),m.gold)
      supportGrip=joint(holder,'frontGrip',0,-.09,.29)
    }
  } else if(isTwoHanded(equipped)){
    supportGrip=joint(blade.root,'rearGrip',0,-.19,.004)
  } else if (role === 'boss' || role === 'brute' || role==='knight') {
    blade.root.scale.set(1.27,1.26,1.12)
    mesh(gear.head,new T.ConeGeometry(.038,.13,5),m.steel,.077,.293,-.036).rotation.z = -.26
  } else if (role === 'archer') {
    blade.root.visible = false
    mesh(gear.mainHand,tube([[0,-.25,.02],[.085,-.12,.07],[.10,0,.08],[.085,.14,.07],[0,.28,.02]],.018,6),m.leather)
    mesh(gear.mainHand,tube([[0,-.25,.02],[0,.28,.02]],.003,4),m.gold)
  } else if (role==='rot-king'||role==='rotter'||role==='venomkin'||role==='bonebeast'){
    blade.root.visible=false
  } else if (role === 'mage' || role==='warlock'||role==='high-priest') {
    if(role!=='mage'){
      blade.root.visible=false
      mesh(gear.mainHand,tube([[0,-.42,.03],[-.01,.18,.05],[.04,.59,.03]],.024,7),m.leather)
    }
    mesh(gear.mainHand,new T.OctahedronGeometry(.095).scale(.75,1.53,.8),new T.MeshBasicMaterial({color:0xad75cc}),0,.14,.29)
  }
  if (ranged!=='bow' && ranged!=='crossbow' && !['archer','mage','rotter','rot-king','bonebeast','venomkin','warlock','high-priest'].includes(role??'') && !isTwoHanded(equipped) && kind !== 'skeleton' && (!starter || avatar?.gear.left)) shield(gear.offHand, m, kind === 'guard'||worn?.left?.template==='ironshield')
  // Merge geometries that live on the same rigid joint and use the same material.
  // The joints remain independent for gear swapping, blending and future regional damage.
  const joints: T.Object3D[] = []
  root.traverse(node => { if (node instanceof T.Group || node instanceof T.Bone) joints.push(node) })
  for (const node of joints) {
    const batch = new Batch()
    for (const child of [...node.children]) {
      if (!(child instanceof T.Mesh) || child instanceof T.SkinnedMesh || Array.isArray(child.material)) continue
      batch.solid(child.geometry, child.material, child.position.x, child.position.y, child.position.z,
        child.rotation.x, child.rotation.y, child.rotation.z)
      node.remove(child)
    }
    batch.build(node)
  }
  root.traverse(node => { if (node instanceof T.Mesh) { node.castShadow = true; node.receiveShadow = true } })
  return { root, hips, torso, chest, head, detail, arms, legs, blade, cloak, gear, ranged, race, tail, tailMiddle, tailTip, eyelids, neck, skeleton, bowString, supportGrip }
}
export type CharacterRig = ReturnType<typeof makeCharacter>

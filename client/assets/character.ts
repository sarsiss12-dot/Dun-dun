import { shirtWeights, weightedCloth } from './humanoid-skin.js'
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
import { shield, sword, type EquipmentMaterials } from './equipment.js'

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
  const node = new T.Group()
  node.name = name
  node.position.set(x, y, z)
  parent.add(node)
  return node
}
function surface(color: number, roughness = .83, metalness = 0, map?: T.Texture) {
  return new T.MeshStandardMaterial({ color, roughness, metalness, map: map ?? null })
}
function makeCloak(parent: T.Group, m: T.Material, border: T.Material, torn = false) {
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

function face(parent: T.Group, undead: boolean, detail: T.Group, race: Race = 'human', look: Appearance = DEFAULT_LOOK) {
  const marked = { human: SKIN[look.skin], elf: SKIN[look.skin], dwarf: SKIN[look.skin], orc: [0x84916a,0x667658,0x8d9878,0x535c43][look.skin],
    ashborn: [0xafa9a0,0x827d90,0xc4b6ad,0x656677][look.skin], reptile: [0x889456,0x5a775e,0x9c9e6a,0x536758][look.skin] }
  const skin = surface(undead ? 0xd4c4a4 : marked[race])
  parent.scale.set(race === 'elf' ? .91 : race === 'orc' ? 1.13 : 1 + look.face * .036, race === 'dwarf' ? .96 : 1.02, 1 + look.face * .028)
  const skinShade = surface(undead ? 0xa5a187 : new T.Color(marked[race]).multiplyScalar(.72).getHex())
  const hair = surface(HAIR[look.hairColor])
  const hairLight = surface(new T.Color(HAIR[look.hairColor]).multiplyScalar(1.42).getHex())
  const dark = surface(0x332a35)
  const eye = surface(0xcfd4be)
  const iris = new T.MeshStandardMaterial({ color: undead ? 0xffa765 : EYES[look.eyes], emissive: undead ? 0xc75127 : 0x000000, emissiveIntensity: .5 })
  mesh(parent, loft([[-.036, .045, .052, .027], [-.007, .072, .075, .028], [.03, .093, .09, .009],
    [.067, .104, .089, .005], [.102, .108, .097, .002], [.135, .101, .087, -.006],
    [.164, .109, .092, 0], [.204, .097, .088, -.003], [.239, .058, .064, -.008], [.25, .002, .005, -.022]], 30, true), skin)
  for (const side of [-1, 1]) {
    ellipsoid(parent, skin, [side * .107, .106, -.003], [.021, .039, .019])
    ellipsoid(detail, skinShade, [side * .12, .105, .009], [.008, .022, .009])
    if (!undead && race === 'elf') mesh(parent, tube([[side * .099,.116,0], [side * .135,.146,.004], [side * .171,.201,-.012]], .013, 6), skin)
    if (!undead && race === 'orc') mesh(parent, new T.ConeGeometry(.013, .048, 6), eye, side * .043, .054, .105).rotation.z = side * .12
    ellipsoid(parent, dark, [side * .045, .132, .074], [undead ? .028 : .023, undead ? .024 : .009, .011])
    if (!undead) ellipsoid(detail, eye, [side * .045, .132, .082], [.017, .0055, .006])
    ellipsoid(detail, iris, [side * .043, .132, .087], [undead ? .012 : .006, undead ? .01 : .006, .003])
    mesh(detail, tube([[side * .02, .153, .082], [side * .042, .155, .085], [side * .069, .15, .075]], .006, 5), undead ? skinShade : hair)
    if (!undead) ellipsoid(detail, skinShade, [side * .02, .089, .099], [.011, .008, .01])
  }
  if (undead) {
    ellipsoid(parent, dark, [0, .091, .091], [.017, .018, .01])
    for (const sign of [-1, 1]) for (let i = -3; i <= 3; i++) {
      ellipsoid(detail, skin, [i * .012, .052 + sign * .008, .104 - Math.abs(i) * .004], [.0056, .009, .007], 8)
    }
    mesh(parent, tube([[-.049, .05, .093], [0, .055, .102], [.049, .05, .093]], .009, 5), dark)
    return
  }
  mesh(parent, loft([[.079, .01, .013, .094], [.092, .02, .022, .100], [.112, .014, .018, .096],
    [.136, .01, .011, .083], [.158, .006, .006, .08]], 14), skin)
  mesh(parent, tube([[-.034, .052, .091], [0, .055, .106], [.034, .052, .091]], .004, 5), dark)
  mesh(detail, tube([[-.029, .045, .097], [0, .043, .107], [.029, .045, .097]], .005, 5), skinShade)
  if (race === 'reptile') {
    ellipsoid(parent, skin, [0,.094,.114], [.079,.058,.091])
    ellipsoid(parent, skinShade, [0,.046,.13], [.071,.028,.075])
    mesh(parent, tube([[-.063,.069,.143],[0,.066,.204],[.063,.069,.143]], .003, 5), dark)
    for (let i = 0; i < 5; i++) mesh(parent, new T.ConeGeometry(.015,.04,5), skinShade, 0, .25 - i*.019, -.048 - i*.012).rotation.x = -.58
    return
  }
  if (race === 'ashborn') mesh(parent, tube([[-.072,.197,.065],[-.059,.174,.077],[-.075,.158,.067],[-.052,.144,.08]], .0026, 4), surface(0x5a437d))
  if (look.beard > 0) {
  const beardGrowth = loft([[-.04, .046, .053, .031], [-.009, .075, .079, .032], [.025, .095, .094, .014],
    [.04, .098, .094, .01]], 28)
  const beardPosition = beardGrowth.getAttribute('position')
  for (let i = beardPosition.count - 29; i < beardPosition.count; i++) {
    const edge = Math.abs(beardPosition.getX(i)) / .098
    beardPosition.setY(i, .025 + .057 * edge ** 2.2)
  }
  beardGrowth.computeVertexNormals()
  if (look.beard === 2) beardGrowth.scale(1, 1.24, 1)
  mesh(parent, beardGrowth, hair)
  for (let i = -4; i <= 4; i++) {
    const x = i * .014
    mesh(detail, tube([[x * .86, .035, .081 + .014 * (1 - Math.abs(i) / 4)],
      [x * .83, .004, .092 - Math.abs(i) * .004], [x * .69, -.014, .087 - Math.abs(i) * .004]], .0021, 4), hairLight)
  }
  }
  if (!look.hair) return
  if (look.hair === 2) ellipsoid(parent, hair, [0,.115,-.11], [.073,.115,.038])
  mesh(parent, loft([[.126, .082, .065, -.034], [.158, .113, .094, -.022], [.201, .119, .109, -.009],
    [.23, .105, .093, -.003], [.255, .068, .068, -.016], [.263, .009, .013, -.031]], 26), hair)
  ellipsoid(parent, hair, [0, .146, -.067], [.097, .072, .046])
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * .0165
    const y = .226 - Math.abs(i - 6) * .004
    mesh(detail, tube([[x * .91, y - .026, .077 - Math.abs(x) * .32],
      [x * .83 + .014, y + .019, .071 - Math.abs(x) * .38], [x * .63 + .02, y + .026, -.031],
      [x * .7, y - .088 + Math.abs(x) * .29, -.106]], .0065, 4), i % 3 === 0 ? hairLight : hair)
  }
  for (const x of [-.088, .088]) {
    ellipsoid(parent, hair, [x, .154, .037], [.021, .054, .029])
  }
}

function boneLimb(parent: T.Group, length: number, radius: number, bone: T.Material, shin = false) {
  mesh(parent, lathe([[radius * .67, -length], [radius, -length * .88], [radius * .54, -length * .68],
    [radius * .49, -length * .27], [radius * .92, -length * .07], [radius * .55, .005]], 10), bone)
  if (shin) mesh(parent, tube([[.038, -.014, -.012], [.057, -length * .43, -.013], [.043, -length * .91, 0]], radius * .4, 6), bone)
}
export function makeCharacter(kind: 'human' | 'skeleton' | 'guard', outfit: Outfit = 'armor', avatar?: Pick<Character, 'race' | 'look' | 'gear'>, role?: EnemyRole) {
  const undead = kind !== 'human'
  const starter = !undead && outfit !== 'armor' ? outfit : undefined
  const cloth = starter ? CLOTH[starter] : undefined
  const root = new T.Group()
  const widths = { human: 1, elf: .88, dwarf: 1.23, orc: 1.23, ashborn: .94, reptile: 1.04 }
  const heights = { human: 1, elf: 1.08, dwarf: .77, orc: 1.09, ashborn: 1.02, reptile: .96 }
  const race = avatar?.race ?? 'human'
  const look = avatar?.look ?? DEFAULT_LOOK
  if (avatar && !undead) root.scale.set(widths[race] * (1 + look.build * .042), heights[race], widths[race])
  if (role === 'boss') root.scale.setScalar(1.28)
  else if (role === 'brute') root.scale.set(1.13,1.09,1.13)
  const hips = joint(root, 'pelvis', 0, .87, 0)
  const torso = joint(hips, 'spine', 0, .045, 0)
  const chest = joint(torso,'chest',0,.325,0)
  let shirt:T.BufferGeometry|undefined
  let collar:T.BufferGeometry|undefined
  const head = joint(torso, 'head', 0, .592, .018)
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
  face(head, undead, detail, race, look)
  if (race === 'reptile' && !undead) mesh(hips, tube([[0,0,-.07],[0,-.18,-.23],[.065,-.37,-.47],[.11,-.52,-.68]], .045, 7), surface(0x66784e))
  if (avatar?.gear.torso && ['plate','leather','chain'].includes(avatar.gear.torso.template)) {
    mesh(slots.torso, loft([[.11,.16,.14,.01],[.21,.217,.159,.006],[.375,.255,.153,0],[.46,.17,.12,0]], 19),
      avatar.gear.torso.template==='leather'?m.leather:m.steel)
    if(avatar.gear.torso.template==='chain') for(let row=0;row<7;row++) for(let x=0;x<8;x++){
      const offset=(x-3.5+row%2*.43)*.043
      mesh(slots.torso,new T.TorusGeometry(.023,.004,4,8),m.edge,offset,.168+row*.037,.149+(.035-Math.abs(offset)*.20))
    }
  }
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
    if (kind === 'guard' && role !== 'archer') {
      mesh(torso, loft([[.21, .013, .041, .117], [.25, .144, .084, .054], [.43, .211, .095, .053],
        [.49, .151, .09, .02]], 18), m.steel)
      mesh(head, loft([[.159, .116, .111, -.01], [.204, .12, .113, -.009], [.247, .096, .099, -.011],
        [.28, .067, .063, -.017], [.301, .005, .01, -.016]], 23), m.steel)
    }
  } else if (starter) {
    collar=loft([[.389, .075, .073, 0], [.51, .073, .067, 0], [.598, .071, .064, .011]], 14)
    shirt=loft([[-.13, .196, .126, 0], [.02, .171, .109, 0], [.22, .203, .125, .008],
      [.375, .245, .133, .005], [.453, .225, .112, -.01], [.506, .097, .082, 0]], 22)
    mesh(hips, loft([[-.16, .203, .126, 0], [.04, .185, .12, 0], [.13, .172, .11, 0]], 16), under)
    const waist = lathe([[.181, -.017], [.183, -.009], [.18, .009], [.178, .016]], 24).scale(1.06, 1, .72)
    mesh(hips, waist, starter === 'drifter' ? m.gold : m.leather, 0, -.02, .006)
    patch(torso, m.gold, -.09, .239, .134, .083, .104, -.22)
    patch(torso, m.leather, .098, .115, -.123, .09, .10, .11)
    mesh(torso, tube([[-.092, .487, .059], [-.023, .339, .146], [.054, .265, .141]], .008, 5), m.gold)
    if (starter === 'student') {
      mesh(hips, loft([[-.54, .252, .146, -.014], [-.43, .246, .14, -.006], [-.20, .22, .127, 0],
        [-.02, .19, .123, 0]], 22), m.fabric)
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
    mesh(hips, loft([[-.17, .221, .117, -.014], [-.07, .226, .13, -.017], [.04, .196, .121, -.008], [.15, .172, .114, 0]]), m.fabric)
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
  const arms = Object.entries(ANATOMICAL_SIDE).map(([label, side]) => {
    const upper = joint(torso, label + 'UpperArm', side * .27, .437, 0)
    const lower = joint(upper, label + 'Forearm', 0, -.297, 0)
    const hand = joint(lower, label + 'Hand', 0, -.267, .015)
    if (undead) {
      boneLimb(upper, .289, .046, bone)
      boneLimb(lower, .256, .036, bone, true)
      ellipsoid(hand, bone, [0, -.04, 0], [.051, .068, .03])
      if (kind === 'guard') mesh(upper, loft([[-.139, .073, .084, 0], [-.087, .113, .106, 0],
        [.004, .123, .109, .004], [.074, .038, .045, .017]], 16), m.steel)
    } else if (starter) {
      ellipsoid(upper, m.fabric, [-side * .014, -.023, 0], [.079, .086, .073], 12)
      mesh(upper, loft([[-.3, .063, .06, 0], [-.235, .071, .075, 0], [-.11, .088, .08, .003], [.038, .069, .071, 0]], 17), m.fabric)
      mesh(lower, loft([[-.261, .044, .051, 0], [-.186, .059, .061, 0], [-.069, .068, .071, 0], [.014, .059, .054, 0]], 16), starter === 'farmer' ? under : m.fabric)
      mesh(lower, lathe([[.046, 0], [.056, .016], [.052, .046]], 11), m.gold, 0, -.237, 0)
      ellipsoid(hand, m.leather, [0, -.052, 0], [.049, .071, .036])
    } else {
      mesh(upper, loft([[-.303, .063, .061, 0], [-.205, .077, .077, -.008], [-.108, .09, .081, .008], [.035, .065, .075, 0]]), under)
      mesh(upper, loft([[-.14, .084, .1, 0], [-.105, .122, .118, .007], [-.037, .139, .125, .003],
        [.034, .101, .098, .008], [.077, .041, .043, .017]], 22), m.steel)
      for (const y of [-.124, -.064]) mesh(upper, loft([[y - .012, .12, .117, .004], [y, .126, .121, .004]], 20), m.gold)
      mesh(lower, loft([[-.269, .044, .051, .004], [-.196, .06, .064, .003], [-.081, .073, .076, 0], [-.016, .053, .056, 0]], 18), m.leather)
      mesh(lower, loft([[-.21, .057, .065, .013], [-.195, .064, .067, .011], [-.081, .077, .074, .01],
        [-.05, .055, .057, .01]], 16), m.steel)
      ellipsoid(hand, m.leather, [0, -.052, 0], [.051, .074, .04])
      for (let j = 0; j < 4; j++) ellipsoid(hand, m.steel, [j * .021 - .032, -.066, .031], [.011, .022, .009], 8)
    }
    return { upper, lower, hand }
  })
  const legs = [-1, 1].map(side => {
    const label = side === ANATOMICAL_SIDE.right ? 'right' : 'left'
    const upper = joint(hips, label + 'Thigh', side * .116, -.047, 0)
    const lower = joint(upper, label + 'Shin', 0, -.4, 0)
    const foot = joint(lower, label + 'Foot', 0, -.35, .007)
    if (undead) {
      boneLimb(upper, .4, .046, bone)
      boneLimb(lower, .343, .044, bone, true)
      ellipsoid(foot, bone, [0, -.021, .038], [.058, .036, .10])
    } else {
      mesh(upper, loft([[-.41, .065, .069, .001], [-.293, .084, .088, -.009], [-.131, .105, .109, 0],
        [.005, .099, .08, 0]], 22), under)
      if (starter) {
        mesh(lower, loft([[-.36, .055, .061, 0], [-.21, .072, .072, 0], [-.12, .073, .077, 0], [.021, .064, .069, 0]], 16), under)
        if (starter === 'farmer' && side < 0) patch(lower, m.gold, 0, -.096, .08, .074, .094, -.22)
        if (starter !== 'student') mesh(lower, lathe([[.056, 0], [.064, .043], [.075, .108]], 14), m.leather, 0, -.35, 0)
        ellipsoid(foot, starter === 'student' ? m.fabric : m.leather, [0, -.039, .063], [.072, .06, .135])
        ellipsoid(foot, under, [0, -.073, .058], [.076, .02, .132])
        return { upper, lower, foot }
      }
      ellipsoid(lower, m.steel, [0, -.017, .028], [.077, .091, .085])
      mesh(lower, loft([[-.354, .055, .065, .006], [-.245, .066, .071, -.006], [-.127, .081, .089, -.012],
        [-.068, .078, .078, 0]], 19), m.leather)
      mesh(lower, loft([[-.299, .06, .066, .013], [-.267, .07, .073, .015], [-.089, .075, .078, .017]], 18), m.steel)
      mesh(lower, loft([[-.169, .085, .091, -.009], [-.152, .087, .092, -.009]], 14), m.gold)
      ellipsoid(foot, m.leather, [0, -.031, .057], [.071, .064, .137])
      ellipsoid(foot, m.steel, [0, -.036, .126], [.069, .05, .072])
      ellipsoid(foot, under, [0, -.073, .059], [.077, .021, .139])
    }
    return { upper, lower, foot }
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
  if (!undead) {
    if(shirt) weightedCloth(torso,shirt,starter?m.fabric:under,[hips,torso,chest,...arms.map(arm=>arm.upper),...legs.map(leg=>leg.upper)],shirtWeights)
    if(collar) weightedCloth(torso,collar,m.leather,[chest,head],(_x,y)=>{
      const neck=T.MathUtils.smoothstep(y,.45,.61)
      return [[0,1-neck],[1,neck]]
    })
    const sleeves = arms.map(({upper, lower}) => jointSkin(upper, lower, .051, starter ? m.fabric : under))
    const knees = legs.map(({upper, lower}) => jointSkin(upper, lower, .06, under))
    for (const bind of [...sleeves, ...knees]) bind()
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
  const pack = avatar?.gear.bag
  if (pack && !undead) {
    const width = .106 + (template(pack).capacity ?? 6) * .0035
    ellipsoid(gear.bag,m.leather,[0,-.02,-.094],[width,.121+width*.36,.091],10)
    mesh(gear.bag,loft([[.024,width*.87,.058,-.105],[.079,width,.065,-.10],[.115,width*.69,.04,-.088]],10),m.fabric)
    for (const x of [-width*.51,width*.51]) {
      mesh(gear.bag,tube([[x,.09,-.132],[x,.032,-.171],[x,-.107,-.156]],.008,5),m.gold)
    }
  }
  const handKit = avatar?.gear.right ? template(avatar.gear.right).weapon ?? starter : starter
  const blade = handKit && handKit !== 'armor' ? simpleWeapon(gear.mainHand, handKit, m) : sword(gear.mainHand, m)
  const ranged=avatar?.gear.right?.template
  if (ranged==='bow'||ranged==='crossbow') {
    blade.root.visible=false
    const holder=gear.mainHand
    if (ranged==='bow') {
      mesh(holder,tube([[0,-.40,.17],[0,-.24,.28],[0,0,.35],[0,.24,.28],[0,.40,.17]],.019,7),m.leather)
      mesh(holder,tube([[0,-.40,.17],[0,.40,.17]],.003,4),m.gold)
    } else {
      mesh(holder,new T.BoxGeometry(.076,.09,.42),m.leather,0,-.043,.13)
      mesh(holder,tube([[-.29,.01,.18],[-.16,.02,.31],[0,.02,.35],[.16,.02,.31],[.29,.01,.18]],.021,6),m.steel)
      mesh(holder,tube([[-.29,.01,.18],[.29,.01,.18]],.003,4),m.gold)
    }
  } else if (role === 'boss' || role === 'brute') {
    blade.root.scale.set(1.27,1.26,1.12)
    mesh(gear.head,new T.ConeGeometry(.038,.13,5),m.steel,.077,.293,-.036).rotation.z = -.26
  } else if (role === 'archer') {
    blade.root.visible = false
    mesh(gear.mainHand,tube([[0,-.25,.02],[.085,-.12,.07],[.10,0,.08],[.085,.14,.07],[0,.28,.02]],.018,6),m.leather)
    mesh(gear.mainHand,tube([[0,-.25,.02],[0,.28,.02]],.003,4),m.gold)
  } else if (role === 'mage') {
    mesh(gear.mainHand,new T.OctahedronGeometry(.095).scale(.75,1.53,.8),new T.MeshBasicMaterial({color:0xad75cc}),0,.14,.29)
  }
  if (ranged!=='bow' && ranged!=='crossbow' && role !== 'archer' && role !== 'mage' && kind !== 'skeleton' && (!starter || avatar?.gear.left?.template === 'buckler')) shield(gear.offHand, m, kind === 'guard')
  // Merge geometries that live on the same rigid joint and use the same material.
  // The joints remain independent for gear swapping, blending and future regional damage.
  const joints: T.Group[] = []
  root.traverse(node => { if (node instanceof T.Group) joints.push(node) })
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
  return { root, hips, torso, chest, head, detail, arms, legs, blade, cloak, gear, ranged }
}
export type CharacterRig = ReturnType<typeof makeCharacter>

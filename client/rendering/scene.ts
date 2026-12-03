import { GroundLoot } from './ground-loot.js'
import { corpseLife } from '../animation/death.js'
import { SUMMONS } from '../../shared/combat/summons.js'
import { BOSS_SPECIAL, bossRole, enemyShot } from '../../shared/combat/enemies.js'
import { PROJECTILE_LIMIT, type ProjectileView } from '../../shared/combat/projectiles.js'
import { buildCamp } from './camp-view.js'
import { support } from '../../shared/world/ground.js'
import type { Character } from '../../shared/rpg/save.js'
import { DungeonView } from './dungeon-view.js'
import type { Lab } from '../../shared/world/lab.js'
import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { combatRule, type Actor, type Simulation } from '../../shared/combat/simulation.js'
import { weaponRule } from '../../shared/combat/rules.js'
import { eyeLevel } from '../animation/body-proportions.js'
import { Animator } from '../animation/pose.js'
import { altar, buildHall } from '../assets/architecture.js'
import type { Outfit } from '../assets/starting-kit.js'
import { makeCharacter } from '../assets/character.js'
import { barrel, dressHall, urn } from '../assets/decor.js'
import { mesh } from '../assets/geometry.js'
import { ART, materials, type Style } from '../assets/materials.js'
import { ShoulderCamera } from '../camera/shoulder.js'
import { Effects } from './effects.js'
import { contactShadows } from './contact.js'
import type { Quality } from './quality.js'

export type View = 'hero-front' | 'hero-full' | 'hero-back' | 'enemy' | 'hall' | 'torch' | 'corridor' | 'outfit'
export class LabScene {
  readonly scene = new T.Scene()
  readonly camera = new T.PerspectiveCamera(57, 1, .065, 62)
  readonly shoulder = new ShoulderCamera(this.camera)
  readonly renderer: T.WebGLRenderer
  readonly effects = new Effects()
  private readonly composer: EffectComposer
  private readonly bloom: UnrealBloomPass
  private readonly m = materials()
  private readonly hall = new T.Group()
  private readonly dressing: ReturnType<typeof dressHall>
  adaptiveResolution = true
  private dungeon?: DungeonView
  private camp?: ReturnType<typeof buildCamp>
  private hands?: Animator
  private poseFrame = 0
  private readonly models = new Map<string, Animator>()
  private readonly props = new Map<number, T.Object3D>()
  projectileViews?:readonly ProjectileView[]
  private readonly projectileMesh: T.InstancedMesh
  private readonly projectileAxis=new T.Vector3(0,1,0)
  private readonly projectileDirection=new T.Vector3()
  private readonly projectileColor=new T.Color()
  private readonly loot: GroundLoot
  private readonly actorIds = new Set<string>()
  private readonly telegraphs: T.InstancedMesh
  /** Alpha.12 boss depth attacks: ground zones announced at commit, shown until release (seconds, performance clock). */
  private omens: { x: number; y: number; z: number; yaw: number; sx: number; sz: number; until: number }[] = []
  private readonly shadows = contactShadows()
  private readonly ring: T.Mesh
  private readonly hemi = new T.HemisphereLight(0xb4ceec, 0x847776, 2.05)
  private readonly key = new T.DirectionalLight(0xf6d4b5, 2.1)
  private readonly rim = new T.DirectionalLight(0xabc7ef, 1.22)
  private readonly fog = new T.FogExp2(0x283546, .045)
  private readonly observer: ResizeObserver
  private readonly dummy = new T.Object3D()
  private readonly pos = new T.Vector3()
  private readonly tip = new T.Vector3()
  private readonly target = new T.Vector3()
  private style: Style = 'B'
  private readonly outfits = new Map<string, { outfit: Outfit; avatar?: Pick<Character, 'race' | 'look' | 'gear'> }>()
  private handsOwner = ''
  private quality: Quality
  private adaptive = 1
  private load = 0
  private performanceTimer = 0
  lights = 0
  view: View | undefined

  constructor(private host: HTMLElement, sim: Simulation, quality: Quality) {
    this.quality = quality
    performance.mark('abyss:webgl-start')
    this.renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', alpha: false })
    performance.mark('abyss:webgl-ready')
    this.renderer.toneMapping = T.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.25
    this.renderer.info.autoReset = false
    this.renderer.shadowMap.type = T.PCFShadowMap
    this.renderer.domElement.tabIndex = -1
    this.renderer.domElement.setAttribute('aria-label', 'Abyss gerçek zamanlı 3D sahnesi')
    host.append(this.renderer.domElement)
    this.scene.background = new T.Color(0x283546)
    this.key.position.set(2.4, 7.7, 8.3)
    this.key.target.position.set(-1, 0, -.5)
    this.key.shadow.camera.left = -10
    this.key.shadow.camera.right = 10
    this.key.shadow.camera.top = 14
    this.key.shadow.camera.bottom = -15
    this.key.shadow.camera.near = .25
    this.key.shadow.camera.far = 33
    this.key.shadow.normalBias = .04
    this.key.shadow.bias = -.00021
    this.key.shadow.radius = 2
    this.rim.position.set(-7, 5, -10)
    this.scene.add(this.key, this.key.target, this.hemi, this.rim, this.hall, this.effects.root)
    buildHall(this.hall, this.m, sim.lab.seed)
    altar(this.hall, this.m)
    this.dressing = dressHall(this.hall, this.m, sim.lab.seed)
    sim.lab.props.forEach(p => this.props.set(p.id, (p.kind === 'urn' ? urn : barrel)(this.hall, this.m, p.x, p.z)))
    this.loot=new GroundLoot(this.m.gold)
    this.scene.add(this.loot.root)
    this.projectileMesh=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffffff}),PROJECTILE_LIMIT)
    this.projectileMesh.frustumCulled=false
    this.projectileMesh.count=0
    this.scene.add(this.projectileMesh)
    this.telegraphs = new T.InstancedMesh(new T.TorusGeometry(.58, .026, 7, 38).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: 0xff9255, transparent: true, opacity: .75, depthWrite: false }), 14)
    this.telegraphs.frustumCulled = false
    this.telegraphs.count = 0
    this.scene.add(this.telegraphs, this.shadows)
    this.ring = mesh(this.scene, new T.RingGeometry(.36, .39, 36),
      new T.MeshBasicMaterial({ color: 0xffdd91, side: T.DoubleSide, transparent: true, opacity: .83 }))
    this.ring.rotation.x = -Math.PI / 2
    performance.mark('abyss:hall-ready')
    this.scene.add(this.camera)
    this.composer = new EffectComposer(this.renderer)
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.bloom = new UnrealBloomPass(new T.Vector2(1, 1), .34, .38, .88)
    this.composer.addPass(this.bloom)
    this.composer.addPass(new OutputPass())
    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(host)
    this.setArt('B')
    this.setQuality(quality)
  }

  private resize() {
    const width = Math.max(1, this.host.clientWidth), height = Math.max(1, this.host.clientHeight)
    const ratio = Math.min(1.6, Math.min(1.35, window.devicePixelRatio || 1) * this.quality.resolution * this.adaptive)
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(width, height, false)
    this.composer.setPixelRatio(ratio)
    this.composer.setSize(width, height)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }
  /** A boss depth attack was committed: show its ground zone until it lands (line for the grave crack, disc otherwise). */
  /** Cosmetic recoil on an actor's weapon arm (and the first-person hands for the local player). */
  recoil(id: string, strength: number, local: boolean) {
    this.models.get(id)?.recoil(strength)
    if (local) this.hands?.recoil(strength)
  }
  omen(event: { x: number; y?: number; z: number; yaw: number; amount?: number; region?: string }) {
    const reach = (event.amount ?? 20) / 10, line = event.region === 'leftLeg'
    this.omens.push({ x: event.x, y: event.y ?? 0, z: event.z, yaw: event.yaw, sx: (line ? .7 : reach) / .58, sz: (line ? reach / 2 : reach) / .58,
      until: performance.now() / 1000 + 1.2 })
    if (this.omens.length > 6) this.omens.shift()
  }
  setArt(style: Style) {
    this.style = style
    this.m.style(style)
    for (const key of ['A', 'B', 'C'] as const) this.dressing.variations[key].visible = key === style
    const art = ART[style]
    this.hemi.color.setHex(art.ambient)
    this.rim.color.setHex(art.fill)
    this.hemi.intensity = style === 'B' ? .94 : 2.05
    this.hemi.groundColor.setHex(style === 'B' ? 0x55515c : 0x847776)
    this.key.intensity = style === 'B' ? .72 : 2.1
    this.rim.intensity = style === 'B' ? .64 : 1.22
    this.key.color.setHex(style === 'A' ? 0xffdab0 : style === 'B' ? 0xe9ddca : 0xe6d4f8)
    this.fog.color.setHex(art.fog)
    this.fog.density = style === 'C' ? .046 : style === 'B' ? .035 : .021
    ;(this.scene.background as T.Color).setHex(art.fog)
  }
  lighting() {
    return { ambient: this.hemi.intensity, exposure: this.renderer.toneMappingExposure,
      torch: Math.max(...this.dressing.pool.lights.filter(t => t.visible).map(t => t.intensity), 0) }
  }
  setBrightness(exposure: number) {
    this.renderer.toneMappingExposure = exposure
  }
  setQuality(quality: Quality) {
    this.quality = quality
    this.adaptive = 1
    this.load = this.performanceTimer = 0
    this.renderer.shadowMap.enabled = this.key.castShadow = quality.shadow > 0
    if (this.key.shadow.map?.width !== quality.shadow) {
      this.key.shadow.map?.dispose()
      this.key.shadow.map = null
    }
    this.key.shadow.mapSize.setScalar(Math.max(256, quality.shadow))
    this.scene.fog = quality.fog ? this.fog : null
    this.dressing.extra.visible = quality.decor
    this.resize()
  }
  setCamp(active: boolean) {
    if (active && !this.camp) { this.camp = buildCamp(); this.scene.add(this.camp.root) }
    if (this.camp) this.camp.root.visible = active
  }
  setWorld(lab: Lab) {
    if (this.dungeon?.dungeon.checksum === lab.dungeon?.checksum) return
    if (this.dungeon) {
      this.dungeon.group.removeFromParent()
      this.release(this.dungeon.group)
      this.dungeon = undefined
    }
    if (lab.dungeon) {
      this.dungeon = new DungeonView(lab.dungeon)
      this.scene.add(this.dungeon.group)
    }
    this.effects.dungeon = Boolean(this.dungeon)
    this.hall.visible = !this.dungeon
  }
  reset() {
    this.effects.reset()
    this.shoulder.reset()
  }
  private clearHands() {
    if (!this.hands) return
    this.hands.rig.root.removeFromParent()
    this.release(this.hands.rig.root)
    this.hands = undefined
  }
  private drawHands(player: Actor, dt: number, visible: boolean) {
    if (!visible) { if (this.hands) this.hands.rig.root.visible = false; return }
    if (this.handsOwner !== player.id) this.clearHands()
    if (!this.hands) {
      const appearance = this.outfits.get(player.id)
      this.handsOwner = player.id
      const rig = makeCharacter('human', appearance?.outfit ?? player.kit, appearance?.avatar)
      const arms = new Set<T.Object3D>()
      for (const arm of rig.arms) arm.lower.traverse(node => arms.add(node))
      rig.root.traverse(node => {
        if (node instanceof T.Mesh || node instanceof T.Line) {
          node.visible = arms.has(node)
          node.castShadow = node.receiveShadow = false
        }
      })
      rig.root.scale.setScalar(.78)
      this.camera.add(rig.root)
      this.hands = new Animator(rig, true)
    }
    this.hands.rig.root.visible = true
    this.hands.setSway(this.shoulder.settings.fpsSway)
    this.hands.update(player, dt)
    this.hands.rig.root.position.set(0, -1.10, -.38)
    this.hands.rig.root.rotation.set(.09, Math.PI, 0)
  }
  anatomy(id: string) {
    const read = (animation?: Animator) => animation && {
      main: animation.rig.gear.mainHand.parent?.name, off: animation.rig.gear.offHand.parent?.name,
      rightX: animation.rig.arms[0].upper.position.x, leftX: animation.rig.arms[1].upper.position.x,
      bones:animation.rig.skeleton?.bones.map(bone=>bone.name),
      offhand: animation.rig.gear.offHand.children.length, skin: animation.rig.arms[0].upper.children.filter(node => node instanceof T.SkinnedMesh).length
    }
    return { world: read(this.models.get(id)), hands: read(this.hands) }
  }
  setOutfit(playerId: string, outfit: Outfit, avatar?: Pick<Character, 'race' | 'look' | 'gear'>) {
    const current = this.outfits.get(playerId)
    if (current?.outfit === outfit && current.avatar === avatar) return
    if (this.handsOwner === playerId) this.clearHands()
    this.outfits.set(playerId, { outfit, avatar })
    const model = this.models.get(playerId)
    if (!model) return
    model.rig.root.removeFromParent()
    this.release(model.rig.root)
    this.models.delete(playerId)
  }
  private ensureModel(actor: Actor) {
    let animation = this.models.get(actor.id)
    if (!animation) {
      const appearance = this.outfits.get(actor.id)
      animation = new Animator(makeCharacter(actor.kind, appearance?.outfit ?? actor.kit, appearance?.avatar, actor.role))
      if (actor.summon) animation.rig.root.scale.multiplyScalar(SUMMONS[actor.summon.kind].size)
      this.models.set(actor.id, animation)
      this.scene.add(animation.rig.root)
      animation.rig.root.rotation.y = actor.yaw
    }
    return animation
  }
  draw(sim: Simulation, player: Actor, dt: number, playing: boolean, previous: ReadonlyMap<string, { x: number; z: number }>, alpha: number, correction?: { x: number; z: number }, spectator?: Actor, foregroundPanel=false) {
    this.actorIds.clear()
    for (const actor of sim.actors) {
      if (actor===player||!corpseLife(actor).retired) this.actorIds.add(actor.id)
    }
    for (const [id, model] of this.models) {
      if (this.actorIds.has(id)) continue
      model.rig.root.removeFromParent()
      this.release(model.rig.root)
      this.models.delete(id)
      this.outfits.delete(id)
    }
    const time = performance.now() / 1000
    this.rim.intensity = this.view === 'outfit' ? 1.58 : this.style === 'B' ? .64 : 1.22
    const effectDt=Math.min(dt,.08)
    const visualDt=this.effects.hitStop>0?effectDt*.11:effectDt
    this.poseFrame++
    let ordinal = 0
    let shadowCount = 0, telegraphCount = 0
    for (const actor of sim.actors) {
      if(!this.actorIds.has(actor.id))continue
      const corpse=corpseLife(actor)
      const animator = this.ensureModel(actor)
      const before = previous.get(actor.id) ?? actor
      animator.rig.root.visible = true
      animator.rig.root.position.set(T.MathUtils.lerp(before.x, actor.x, alpha), actor.y-corpse.sink, T.MathUtils.lerp(before.z, actor.z, alpha))
      animator.rig.detail.visible = this.quality.detail > 0 && animator.rig.root.position.distanceToSquared(this.camera.position) < 70
      if (actor === player && correction) {
        animator.rig.root.position.x += correction.x
        animator.rig.root.position.z += correction.z
      }
      const far = actor !== player && animator.rig.root.position.distanceToSquared(this.camera.position) > 105
      const settled=actor.action==='dead'&&actor.elapsed>170
      if ((!far||((this.poseFrame+ordinal)%3)===0)&&(!settled||!animator.settled)) {
        animator.update(actor,settled?.28:far?visualDt*3:visualDt,far||!this.quality.detail?undefined:sim.lab.dungeon?.ground)
        animator.settled=settled
      }
      ordinal++
      if (shadowCount < 4) {
        this.dummy.position.copy(animator.rig.root.position)
        this.dummy.position.y += .021
        this.dummy.rotation.set(0, actor.yaw, 0)
        this.dummy.scale.setScalar(actor.action === 'dead' ? 1.24 : 1)
        this.dummy.updateMatrix()
        this.shadows.setMatrixAt(shadowCount++, this.dummy.matrix)
      }
      if (playing && telegraphCount < 8 && actor.action === 'enemy' && actor.elapsed < combatRule(actor,'enemy').windup) {
        this.dummy.position.set(actor.x, actor.y + .036, actor.z)
        const special = bossRole(actor.role) && actor.pattern === BOSS_SPECIAL
        this.dummy.scale.setScalar((special ? (actor.role === 'high-priest' ? 9 / .58 : 1.6) : bossRole(actor.role) ? (actor.pattern === 1 ? 4.7 : 2.4) : enemyShot(actor.role) ? 1.5 : 1) * (1 + Math.sin(time * 17) * .12))
        this.dummy.updateMatrix()
        this.telegraphs.setMatrixAt(telegraphCount++, this.dummy.matrix)
      }
    }
    const clock = performance.now() / 1000
    this.omens = this.omens.filter(omen => omen.until > clock)
    for (const omen of this.omens) {
      if (!playing || telegraphCount >= 14) break
      this.dummy.position.set(omen.x, omen.y + .045, omen.z)
      this.dummy.rotation.set(0, omen.yaw, 0)
      const pulse = 1 + Math.sin(time * 11) * .05
      this.dummy.scale.set(omen.sx * pulse, 1, omen.sz * pulse)
      this.dummy.updateMatrix()
      this.telegraphs.setMatrixAt(telegraphCount++, this.dummy.matrix)
    }
    this.shadows.count = shadowCount
    this.shadows.instanceMatrix.needsUpdate = true
    this.telegraphs.count = telegraphCount
    this.telegraphs.instanceMatrix.needsUpdate = true
    this.dummy.scale.setScalar(1)
    this.props.forEach((object, id) => { object.visible = !sim.broken.has(id) })
    const shots=this.projectileViews??sim.projectiles
    const colors = {spark:0xb89bff,fire:0xff7347,ice:0x7ad4fa,soul:0xc485d7,arrow:0xf2cd8e,bolt:0xd9e3ea,snare:0xac9868}
    this.projectileMesh.count=shots.length
    for(const [i,shot] of shots.entries()){
      const slender=shot.shot==='arrow'||shot.shot==='bolt'
      this.dummy.position.set(shot.x,shot.y,shot.z)
      this.projectileDirection.set(shot.vx,shot.vy,shot.vz).normalize()
      if(shot.shot==='snare') this.dummy.rotation.set(0,0,0)
      else this.dummy.quaternion.setFromUnitVectors(this.projectileAxis,this.projectileDirection)
      this.dummy.scale.set(shot.shot==='snare'?.33:slender?.022:.092,shot.shot==='snare'?.045:slender?.27:.17,shot.shot==='snare'?.33:slender?.022:.092)
      this.dummy.updateMatrix()
      this.projectileMesh.setMatrixAt(i,this.dummy.matrix)
      this.projectileMesh.setColorAt(i,this.projectileColor.setHex(colors[shot.shot]))
    }
    if(shots.length) { this.projectileMesh.instanceMatrix.needsUpdate=true; this.projectileMesh.instanceColor!.needsUpdate=true }
    this.dummy.scale.setScalar(1)
    this.loot.draw(sim.drops,sim.lab.dungeon?.ground,time,this.camera.position,sim.actors)
    const locked = sim.actors.find(a => a.id === this.shoulder.locked && a.hp > 0)
    this.ring.visible = Boolean(locked && playing)
    if (locked) this.ring.position.set(locked.x, locked.y + .052, locked.z)
    const root = this.models.get(player.id)!.rig.root
    if (this.view) this.inspectionCamera(this.view, player, sim)
    else if (!playing) {
      this.camera.position.set(2.6, 2.68 + Math.sin(time * .43) * .085, 10.85)
      this.camera.lookAt(.15, 1.57, -6.5)
    } else {
      if (spectator) {
        const cameraMode = this.shoulder.mode
        this.shoulder.mode = 'tps'
        this.shoulder.locked = undefined
        this.shoulder.yaw = spectator.yaw
        this.shoulder.pitch = .21
        this.shoulder.update(spectator.x,spectator.z,dt,sim.cameraSolids,0,spectator.stride,spectator.speed,spectator.y,eyeLevel(this.outfits.get(spectator.id)?.avatar?.race??'human',spectator.action==='block',spectator.limbs??0))
        this.shoulder.mode = cameraMode
      } else this.shoulder.update(root.position.x, root.position.z, dt, sim.cameraSolids,
        this.quality.shake ? Math.sin(time * 170) * this.effects.shake : 0, player.stride, player.speed, root.position.y,
        eyeLevel(this.outfits.get(player.id)?.avatar?.race??'human',player.action==='block',player.limbs??0))

    }
    const firstPerson = !spectator && playing && !this.view && this.shoulder.blend > .72
    root.visible = !firstPerson
    this.drawHands(player, visualDt, firstPerson && player.hp > 0)
    const blade = this.models.get(player.id)!.rig.blade
    const attack = player.action === 'light' || player.action === 'heavy' ? weaponRule(player.action, player.swingKit) : undefined
    this.effects.blade(blade.tip.getWorldPosition(this.tip), blade.root.getWorldPosition(this.pos),
      Boolean(!firstPerson && attack && player.elapsed >= attack.windup && player.elapsed < attack.windup + attack.active))
    this.effects.update(effectDt, this.quality)
    if (this.dungeon) this.lights = 3 + this.dungeon.update(sim, this.camera.position, time, dt, this.quality)
    else {
      this.dressing.animate(time, dt, this.style, this.quality.lights, this.camera.position, this.quality.blood, this.quality.particles)
      this.lights = 3 + Number(this.dressing.beacon.visible) + this.dressing.pool.lights.filter(t => t.visible).length
    }
    if (this.camp?.root.visible) { this.camp.update(player,dt,this.quality.detail); this.lights++ }
    this.renderer.info.reset()
    const started = performance.now()
    if (this.quality.bloom) this.composer.render()
    else this.renderer.render(this.scene, this.camera)
    if(foregroundPanel||!playing)return
    this.load += performance.now() - started
    if (++this.performanceTimer >= 80) {
      const average = this.load / this.performanceTimer
      const budget = 1000 / this.quality.fps
      const next = !this.adaptiveResolution ? 1 : average > budget * .71 ? Math.max(.7, this.adaptive - .08) :
        average < budget * .36 ? Math.min(1, this.adaptive + .04) : this.adaptive
      if (next !== this.adaptive) { this.adaptive = next; this.resize() }
      this.load = this.performanceTimer = 0
    }
  }
  private inspectionCamera(view: View, player: Actor, sim: Simulation) {
    if (view === 'torch') {
      this.camera.position.set(-4.45, 2.06, 2.85)
      this.camera.lookAt(-7.35, 2.02, .15)
      return
    }
    if (view === 'corridor') {
      this.camera.position.set(-7.42, 1.76, -2.68)
      this.camera.lookAt(-8.15, 1.68, -12.64)
      return
    }
    if (view === 'hall') {
      this.camera.position.set(-4.8, 1.83, -5.6)
      this.camera.lookAt(0, 2.05, -12.1)
      return
    }
    const actor = view === 'enemy' ? sim.actors.find(a => a.kind === 'guard') ?? player : player
    const forward = view === 'hero-back' ? -1 : 1
    const close = view === 'hero-front' ? .68 : view === 'hero-full' ? 2.62 : view === 'outfit' ? 2.35 : view === 'enemy' ? 2.3 : 1.82
    const side = view === 'outfit' ? .79 : .27
    this.camera.position.set(actor.x + Math.cos(actor.yaw) * side + Math.sin(actor.yaw) * close * forward,
      view === 'hero-front' ? 1.73 : 1.71, actor.z - Math.sin(actor.yaw) * side + Math.cos(actor.yaw) * close * forward)
    this.target.set(actor.x, view === 'hero-front' ? 1.57 : 1.03, actor.z)
    this.camera.lookAt(this.target)
  }
  private release(root: T.Object3D) {
    const geometries = new Set<T.BufferGeometry>(), materials = new Set<T.Material>(), textures = new Set<T.Texture>()
    const skeletons = new Set<T.Skeleton>()
    root.traverse(obj => {
      if (obj instanceof T.InstancedMesh) obj.dispose()
      if (obj instanceof T.SkinnedMesh) skeletons.add(obj.skeleton)
      if (obj instanceof T.Mesh || obj instanceof T.Points || obj instanceof T.Sprite || obj instanceof T.Line) geometries.add(obj.geometry)
      if (obj instanceof T.Mesh || obj instanceof T.Sprite || obj instanceof T.Points || obj instanceof T.Line) {
        for (const material of Array.isArray(obj.material) ? obj.material : [obj.material]) materials.add(material)
      }
    })
    for (const skeleton of skeletons) skeleton.dispose()
    for (const material of materials) {
      for (const value of Object.values(material)) if (value instanceof T.Texture) textures.add(value)
      material.dispose()
    }
    for (const texture of textures) texture.dispose()
    for (const geometry of geometries) geometry.dispose()
  }
  dispose() {
    this.observer.disconnect()
    this.release(this.scene)
    this.key.shadow.dispose()
    for (const pass of this.composer.passes) pass.dispose()
    this.composer.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}

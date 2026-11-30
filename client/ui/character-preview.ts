import * as T from 'three'
import { Animator } from '../animation/pose.js'
import { createActor, type Actor } from '../../shared/combat/simulation.js'
import { Batch } from '../assets/geometry.js'
import { makeCharacter } from '../assets/character.js'
import type { Character } from '../../shared/rpg/save.js'

export class CharacterPreview {
  private readonly renderer: T.WebGLRenderer
  private readonly scene = new T.Scene()
  private readonly camera = new T.PerspectiveCamera(38, 1, .08, 24)
  private readonly resize: ResizeObserver
  private model?: T.Group
  private stage = new T.Group()
  private animator?: Animator
  private actor?: Actor
  private frame = 0
  private last = 0
  private height = 1.75
  private fixedScale = false
  private hideWeapon = false
  private framing: 'full' | 'face' | 'torso' = 'full'
  private yaw = .26
  private scale = 1
  private pointer?: { id: number; x: number }
  private readonly input = new AbortController()

  constructor(private host: HTMLElement) {
    this.renderer = new T.WebGLRenderer({antialias:!matchMedia('(pointer:coarse)').matches,alpha:true,powerPreference:'low-power'})
    this.renderer.setPixelRatio(Math.min(1.2, devicePixelRatio))
    this.renderer.setClearAlpha(0)
    this.renderer.toneMapping = T.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.1
    this.scene.add(new T.HemisphereLight(0xb9cbef, 0x5c3f44, 1.8))
    const key = new T.DirectionalLight(0xffd5ae, 2.4)
    key.position.set(-2, 3, 4)
    const rim = new T.DirectionalLight(0x8e9dbf, 2)
    rim.position.set(2, 2, -3)
    this.scene.add(key, rim, this.stage)
    this.scene.fog = new T.FogExp2(0x121820, .16)
    const floor = new T.MeshStandardMaterial({color:0x373844,roughness:.94})
    const stone = new T.MeshStandardMaterial({color:0x52515b,roughness:.95})
    const lip = new T.MeshStandardMaterial({color:0x87714d,roughness:.76,metalness:.24})
    const batch = new Batch()
    batch.solid(new T.CylinderGeometry(.99,1.07,.14,12),stone,0,-.074,0)
    batch.solid(new T.TorusGeometry(.85,.011,5,36),lip,0,.002,0,-Math.PI/2)
    batch.solid(new T.PlaneGeometry(16,16),floor,0,-.155,0,-Math.PI/2)
    for(const side of [-1,1]) {
      batch.solid(new T.BoxGeometry(.35,.22,.42),stone,side*1.23,-.036,-.85)
      batch.solid(new T.CylinderGeometry(.16,.22,2.95,9),stone,side*1.23,1.48,-.85)
      for (let i=0; i<8; i++) batch.solid(new T.CylinderGeometry(.176,.181,.022,9),floor,side*1.23,.18+i*.34,-.85)
    }
    batch.build(this.stage)
    const shadow = new T.Mesh(new T.CircleGeometry(.40,28),new T.MeshBasicMaterial({color:0x242129,transparent:true,opacity:.55,depthWrite:false}))
    shadow.rotation.x=-Math.PI/2
    shadow.position.set(0,.003,-.06)
    shadow.scale.y=.67
    this.stage.add(shadow)
    host.prepend(this.renderer.domElement)
    this.resize = new ResizeObserver(() => {
      const width = host.clientWidth, height = host.clientHeight - (host.closest('.creator') ? 38 : 0)
      if (!width || !height) return
      this.camera.aspect = width / height
      this.camera.updateProjectionMatrix()
      this.renderer.setSize(width, height)
      this.draw()
    })
    this.resize.observe(host)
    const canvas = this.renderer.domElement, { signal } = this.input
    canvas.addEventListener('pointerdown', e => {
      if (this.pointer) return
      this.pointer = { id: e.pointerId, x: e.clientX }
      canvas.setPointerCapture(e.pointerId)
    }, { signal })
    canvas.addEventListener('pointermove', e => {
      if (!this.pointer || e.pointerId !== this.pointer.id) return
      this.yaw += (e.clientX - this.pointer.x) * .015
      this.pointer.x = e.clientX; this.draw()
    }, { signal })
    canvas.addEventListener('lostpointercapture', () => { this.pointer = undefined }, { signal })
    const tick = (now: number) => {
      this.frame = requestAnimationFrame(tick)
      if (document.hidden || now - this.last < 64 || !this.actor || !this.animator) return
      const dt = this.last ? Math.min((now-this.last)/1000, .15) : .05
      this.last = now
      this.animator.update(this.actor, dt)
      this.draw()
    }
    this.frame = requestAnimationFrame(tick)
    canvas.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.sign(e.deltaY) * .23) }, { signal, passive: false })
  }

  show(character: Character) {
    this.releaseModel()
    const rig = makeCharacter('human', character.root, character)
    this.model = rig.root
    this.animator = new Animator(rig)
    this.actor = createActor('creator-' + character.race, 'human', { x:0, y:0, z:0 }, character.root)
    this.actor.yaw = 0
    this.scene.add(rig.root)
    rig.root.updateMatrixWorld(true)
    this.height = new T.Box3().setFromObject(rig.head).max.y
    this.animator.update(this.actor,.09)
    this.draw()
  }
  zoom(delta: number) { this.scale = T.MathUtils.clamp(this.scale + delta*.34, .72, 1.62); this.draw() }
  reset() { this.yaw = .26; this.scale = 1; this.framing = 'full'; this.draw() }
  frameOn(pose: 'full' | 'face' | 'torso') { this.framing = pose; this.scale = 1; this.draw() }
  toggleScale() { this.fixedScale=!this.fixedScale;this.draw();return this.fixedScale }
  toggleWeapon() { this.hideWeapon=!this.hideWeapon;this.draw();return this.hideWeapon }
  rotate(delta: number) { this.yaw += delta; this.draw() }
  private draw() {
    if (!this.host.clientWidth || !this.host.clientHeight) return
    if (this.model) this.model.rotation.y = this.yaw
    if(this.animator)this.animator.rig.blade.root.visible=!this.hideWeapon&&this.framing==='full'
    const frameHeight=this.framing==='full'&&this.fixedScale?1.89:this.height
    const focus = frameHeight * (this.framing === 'face' ? .933 : this.framing === 'torso' ? .72 : .54)
    const extent = frameHeight * (this.framing === 'face' ? .63 : this.framing === 'torso' ? 1.03 : 2.24)
    const distance = extent * this.scale * (this.camera.aspect < .62 ? .62 / this.camera.aspect : 1)
    this.camera.position.set(0, focus + distance * .046, distance)
    this.camera.lookAt(0, focus, 0)
    this.renderer.render(this.scene, this.camera)
  }
  private releaseModel() {
    if (!this.model) return
    this.releaseGroup(this.model)
    this.model = this.actor = this.animator = undefined
  }
  private releaseGroup(group: T.Group) {
    const materials = new Set<T.Material>(), textures = new Set<T.Texture>(), geo = new Set<T.BufferGeometry>()
    const skeletons = new Set<T.Skeleton>()
    group.traverse(node => {
      if (node instanceof T.SkinnedMesh) skeletons.add(node.skeleton)
      if (!(node instanceof T.Mesh || node instanceof T.Line)) return
      geo.add(node.geometry)
      for (const mat of Array.isArray(node.material) ? node.material : [node.material]) materials.add(mat)
    })
    for (const skeleton of skeletons) skeleton.dispose()
    for (const mat of materials) {
      for (const value of Object.values(mat)) if (value instanceof T.Texture) textures.add(value)
      mat.dispose()
    }
    for (const texture of textures) texture.dispose()
    for (const geometry of geo) geometry.dispose()
    group.removeFromParent()
  }
  dispose() {
    cancelAnimationFrame(this.frame)
    this.input.abort(); this.resize.disconnect(); this.releaseModel(); this.releaseGroup(this.stage)
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    this.renderer.domElement.remove()
  }
}

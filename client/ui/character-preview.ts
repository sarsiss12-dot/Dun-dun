import * as T from 'three'
import { makeCharacter } from '../assets/character.js'
import type { Character } from '../../shared/rpg/save.js'

export class CharacterPreview {
  private readonly renderer: T.WebGLRenderer
  private readonly scene = new T.Scene()
  private readonly camera = new T.PerspectiveCamera(38, 1, .08, 24)
  private readonly resize: ResizeObserver
  private model?: T.Group
  private yaw = .26
  private distance = 3.5
  private pointer?: { id: number; x: number }
  private readonly input = new AbortController()

  constructor(private host: HTMLElement) {
    this.renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
    this.renderer.setPixelRatio(Math.min(1.2, devicePixelRatio))
    this.renderer.setClearAlpha(0)
    this.renderer.toneMapping = T.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.1
    this.scene.add(new T.HemisphereLight(0xb9cbef, 0x5c3f44, 1.8))
    const key = new T.DirectionalLight(0xffd5ae, 2.4)
    key.position.set(-2, 3, 4)
    const rim = new T.DirectionalLight(0x8e9dbf, 2)
    rim.position.set(2, 2, -3)
    this.scene.add(key, rim)
    host.prepend(this.renderer.domElement)
    this.resize = new ResizeObserver(() => {
      const width = host.clientWidth, height = host.clientHeight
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
    canvas.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.sign(e.deltaY) * .23) }, { signal, passive: false })
  }

  show(character: Character) {
    this.releaseModel()
    const rig = makeCharacter('human', character.root, character)
    rig.arms[0].upper.rotation.x = -.25
    rig.arms[0].lower.rotation.x = -.73
    rig.arms[1].upper.rotation.x = -.22
    rig.arms[1].lower.rotation.x = -.38
    rig.blade.root.rotation.x = 2.17
    this.model = rig.root
    this.scene.add(rig.root)
    this.draw()
  }
  zoom(delta: number) { this.distance = T.MathUtils.clamp(this.distance + delta, 2.5, 5); this.draw() }
  reset() { this.yaw = .26; this.distance = 3.5; this.draw() }
  rotate(delta: number) { this.yaw += delta; this.draw() }
  private draw() {
    if (this.model) this.model.rotation.y = this.yaw
    this.camera.position.set(.0, 1.19, this.distance)
    this.camera.lookAt(0, .99, 0)
    this.renderer.render(this.scene, this.camera)
  }
  private releaseModel() {
    if (!this.model) return
    const materials = new Set<T.Material>(), textures = new Set<T.Texture>(), geo = new Set<T.BufferGeometry>()
    this.model.traverse(node => {
      if (node instanceof T.SkinnedMesh) node.skeleton.dispose()
      if (!(node instanceof T.Mesh)) return
      geo.add(node.geometry)
      for (const mat of Array.isArray(node.material) ? node.material : [node.material]) materials.add(mat)
    })
    for (const mat of materials) {
      for (const value of Object.values(mat)) if (value instanceof T.Texture) textures.add(value)
      mat.dispose()
    }
    for (const texture of textures) texture.dispose()
    for (const geometry of geo) geometry.dispose()
    this.model.removeFromParent()
    this.model = undefined
  }
  dispose() {
    this.input.abort(); this.resize.disconnect(); this.releaseModel()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    this.renderer.domElement.remove()
  }
}

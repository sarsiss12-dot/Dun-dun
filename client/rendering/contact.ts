import * as T from 'three'

export function contactShadows() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 32
  const ctx = canvas.getContext('2d')!
  const ink = ctx.createRadialGradient(16, 16, 1, 16, 16, 16)
  ink.addColorStop(0, 'rgba(12,12,22,.62)')
  ink.addColorStop(.4, 'rgba(12,12,22,.4)')
  ink.addColorStop(1, 'transparent')
  ctx.fillStyle = ink
  ctx.fillRect(0, 0, 32, 32)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const material = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
  const geometry = new T.PlaneGeometry(1.65, 1.28).rotateX(-Math.PI / 2)
  const shadows = new T.InstancedMesh(geometry, material, 4)
  shadows.frustumCulled = false
  shadows.count = 0
  return shadows
}

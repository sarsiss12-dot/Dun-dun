import * as T from 'three'
import { Batch } from '../assets/geometry.js'

/** Warm contribution under every flame, in the same material batch. */
export function torchSpill(points: readonly T.Vector3[], radius = 2.65, flameHeight?: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 32
  const ctx = canvas.getContext('2d')!
  const glow = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
  glow.addColorStop(0, 'rgba(244,125,52,.32)')
  glow.addColorStop(.45, 'rgba(244,125,52,.12)')
  glow.addColorStop(1, 'rgba(244,125,52,0)')
  ctx.fillStyle = glow; ctx.fillRect(0, 0, 32, 32)
  const m = new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas), transparent: true, depthWrite: false, blending: T.AdditiveBlending })
  const batch = new Batch(), group = new T.Group()
  for (const point of points) batch.solid(new T.PlaneGeometry(radius * 2, radius * 2), m, point.x, (flameHeight === undefined ? 0 : point.y - flameHeight) + .038, point.z, -Math.PI / 2)
  batch.build(group)
  return group
}

export class TorchPool {
  private readonly slots: { source: number; gain: number }[]
  readonly lights: T.PointLight[]
  constructor(parent: T.Object3D, max: number) {
    this.slots = Array.from({ length: max }, () => ({ source: -1, gain: 0 }))
    this.lights = this.slots.map(() => {
      const light = new T.PointLight(0xff9a56, 0, 10, 2)
      light.visible = false
      parent.add(light)
      return light
    })
  }

  update(points: readonly T.Vector3[], camera: T.Vector3, budget: number, time: number, dt: number, strength: number) {
    const occupied = new Set(this.slots.map(slot => slot.source))
    const order = points.map((p, i) => ({ i, distance: p.distanceTo(camera) })).sort((a,b) => a.distance - b.distance)
    const count = Math.min(budget, points.length, this.lights.length)
    let active = 0
    for (const [i, slot] of this.slots.entries()) {
      const light = this.lights[i]
      const next = i < count ? order.find(point => !occupied.has(point.i)) : undefined
      const current = slot.source < 0 ? Infinity : points[slot.source].distanceTo(camera)
      const replace = i >= count || current > 18 || (next && next.distance + 1.3 < current)
      if (replace) slot.gain = Math.max(0, slot.gain - dt * 3.2)
      if (slot.gain === 0 && (replace || slot.source < 0)) {
        occupied.delete(slot.source)
        slot.source = next && next.distance < 16 ? next.i : -1
        occupied.add(slot.source)
      } else if (!replace) slot.gain = Math.min(1, slot.gain + dt * 3.2)
      light.visible = slot.source >= 0 && i < count
      if (light.visible) {
        light.position.copy(points[slot.source])
        light.intensity = strength * slot.gain * (.96 + .09 * Math.sin(time * 12 + slot.source * 2.7))
        active++
      }
    }
    return active
  }
}

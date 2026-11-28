import * as T from 'three'
import { seededRandom } from '../../shared/world/random.js'
import { Batch, tube } from './geometry.js'
import type { SurfaceLibrary } from './materials.js'

export function bloodTexture(dried: boolean) {
  const rng = seededRandom(dried ? 91574 : 5273)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  for (let i = 0; i < 125; i++) {
    const a = rng() * Math.PI * 2, reach = rng() ** 1.7
    const x = 63 + Math.cos(a) * reach * 57, y = 65 + Math.sin(a) * reach * 55
    const radius = (1 - reach) * (2 + rng() * 13) + .65
    const fade = ctx.createRadialGradient(x, y, .3, x, y, radius)
    fade.addColorStop(0, dried ? '#37191ad8' : '#4e101fe8')
    fade.addColorStop(.42, dried ? '#48231eaa' : '#601827c8')
    fade.addColorStop(1, 'transparent')
    ctx.fillStyle = fade
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    if (i % 6 === 0 && reach > .38) {
      ctx.fillStyle = dried ? '#44201c9c' : '#691727cc'
      ctx.beginPath()
      ctx.ellipse(x, y, radius * 1.5, Math.max(.45, radius * .29), a, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  return texture
}

export function dressGrimdark(parent: T.Group, m: SurfaceLibrary) {
  const ruin = new Batch()
  const red = new T.Group()
  parent.add(red)
  const marks = new Batch()
  const dried = new T.MeshBasicMaterial({ map: bloodTexture(true), transparent: true, opacity: .82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  const damp = new T.MeshBasicMaterial({ map: bloodTexture(true), color: 0x687779, transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  // Large directional smears guide the eye to the altar and west aisle.
  for (const [x, z, width, height, spin] of [[1.45, 5.6, 2.28, .92, -.47], [2.2, 4.34, 1.83, .6, -.58],
    [-2.4, .44, 2.36, 1.54, 1.9], [1.55, -6.75, 2.6, .6, .35], [-6.8, -6.15, 2.8, 1.38, .58],
    [6.13, -8.5, 1.7, 1.07, .51], [-7.35, 3.2, 1.9, .77, .74]]) {
    marks.solid(new T.PlaneGeometry(width, height), dried, x, .025, z, -Math.PI / 2, spin)
  }
  for (const [x, y, z] of [[-8.71, .75, -3.4], [-8.71, .69, -7.9], [8.71, .9, -.4], [8.71, .6, -8.3]]) {
    const side = -Math.sign(x) * Math.PI / 2
    marks.solid(new T.PlaneGeometry(1.54, 1.36), dried, x, y, z, 0, side)
    ruin.solid(new T.PlaneGeometry(1.62, 2.78), damp, x, y + .67, z + 1.2, 0, side)
  }
  marks.build(red)
  for (const [x, z, turn] of [[-6.55, -7.6, .3], [5.85, -8.9, -.7], [-5.95, 3.2, 1.2], [2.33, 4.02, -.3]]) {
    const bone = m.bone
    ruin.solid(new T.SphereGeometry(.139, 12, 9).scale(.87, 1.05, .92), bone, x, .151, z, 0, turn)
    ruin.solid(new T.SphereGeometry(.101, 10, 7).scale(.89, .46, .64), bone, x, .047, z + .089, 0, turn)
    for (const eye of [-.044, .044]) ruin.solid(new T.SphereGeometry(.035, 8, 6).scale(1, .78, .32), m.soot,
      x + Math.cos(turn) * eye + Math.sin(turn) * .116, .133, z + Math.cos(turn) * .116 - Math.sin(turn) * eye, 0, turn)
    for (const offset of [-.3, .23]) {
      ruin.solid(new T.CapsuleGeometry(.035, .28, 3, 6), bone, x + offset, .043, z + .22, Math.PI / 2, turn + offset * 6)
    }
  }
  for (const z of [-6.8, -8.8, -10.4]) {
    const x = -8.63
    ruin.solid(new T.TorusGeometry(.16, .027, 6, 14), m.iron, x, 1.94, z, 0, Math.PI / 2)
    for (let i = 0; i < 8; i++) ruin.solid(new T.TorusGeometry(.073, .014, 5, 10).scale(1, 1.5, 1), m.iron,
      x + .04 + Math.sin(i * .3) * .08, 1.82 - i * .161, z + .04 * i, 0, i % 2 ? 0 : Math.PI / 2)
    const stroke = (dx: number, top: number, bottom: number) =>
      tube([[x - .01, top, z + dx], [x - .01, (top + bottom) / 2, z + dx + .012], [x - .01, bottom, z + dx - .02]], .013, 4)
    for (const offset of [-.51, -.43, -.35]) ruin.solid(stroke(offset, 1.33, 1.09), m.soot, 0, 0, 0)
  }
  ruin.build(parent)
  return { red, dried }
}

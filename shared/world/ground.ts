import type { Solid, Vec2 } from './lab.js'

export interface Ground extends Vec2 { width: number; depth: number; y: number; sx?: number; sz?: number; steps?: number }
export interface VerticalBody extends Vec2 { y: number; fall: number }

function stairShape(surface: Ground) {
  const east = Boolean(surface.sx)
  const length = (east ? surface.width : surface.depth) - .24
  const slope = (east ? surface.sx : surface.sz) ?? 0
  const rise = Math.abs(slope * length)
  return { east, length, rise, direction: Math.sign(slope) }
}
export function heightOn(surface: Ground, x: number, z: number) {
  const y = surface.y + (surface.sx ?? 0) * (x - surface.x) + (surface.sz ?? 0) * (z - surface.z)
  if (!surface.steps) return y
  const { rise } = stairShape(surface)
  const low = surface.y - rise / 2
  const band = Math.max(0, Math.min(surface.steps, Math.floor((y - low) / rise * surface.steps + 1e-6)))
  return low + band * rise / surface.steps
}
export function stairTreads(surface: Ground): Solid[] {
  if (!surface.steps) return []
  const { east, length, rise, direction } = stairShape(surface)
  const count = surface.steps, run = length / count
  return Array.from({ length:count }, (_, i) => {
    const offset = direction * (i + .5 - count / 2) * run
    const height = surface.y - rise / 2 + i * rise / count
    return { x:surface.x + (east ? offset : 0), z:surface.z + (east ? 0 : offset),
      width:east ? run : surface.width, depth:east ? surface.depth : run, height, bottom:height - .24 }
  })
}

export function support(ground: readonly Ground[] | undefined, x: number, z: number, cap = Infinity) {
  if (!ground) return 0
  let best: number | undefined
  for (const g of ground) {
    if (Math.abs(x - g.x) > g.width / 2 + .015 || Math.abs(z - g.z) > g.depth / 2 + .015) continue
    const y = heightOn(g, x, z)
    if (y <= cap && (best === undefined || best < y)) best = y
  }
  return best
}

export function gravity(body: VerticalBody, ground: readonly Ground[] | undefined, spawn: Vec2) {
  const height = support(ground, body.x, body.z, body.y + .28)
  if (height !== undefined && height >= body.y - .14) {
    body.y = height
    body.fall = 0
  } else {
    body.fall -= 9.8 / 60
    body.y += body.fall / 60
    if (height !== undefined && body.y <= height) { body.y = height; body.fall = 0 }
    if (body.y < -8) {
      body.x = spawn.x; body.z = spawn.z; body.y = support(ground, spawn.x, spawn.z) ?? 0; body.fall = 0
      return true
    }
  }
  return false
}

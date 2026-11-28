import type { Vec2 } from './lab.js'

export interface Ground extends Vec2 { width: number; depth: number; y: number; sx?: number; sz?: number }
export interface VerticalBody extends Vec2 { y: number; fall: number }
export const heightOn = (surface: Ground, x: number, z: number) =>
  surface.y + (surface.sx ?? 0) * (x - surface.x) + (surface.sz ?? 0) * (z - surface.z)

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

import type { Solid, Vec2, Vec3 } from './lab.js'

export function moveBody(position: Vec2, dx: number, dz: number, radius: number, solids: readonly Solid[]) {
  const overlaps = (x: number, z: number) => solids.some(s =>
    Math.hypot(Math.max(0, Math.abs(s.x - x) - s.width / 2), Math.max(0, Math.abs(s.z - z) - s.depth / 2)) < radius)
  if (!overlaps(position.x + dx, position.z)) position.x += dx
  if (!overlaps(position.x, position.z + dz)) position.z += dz
}

export function clipSegment(from: Vec3, to: Vec3, solids: readonly Solid[], padding = .16) {
  let earliest = 1
  for (const solid of solids) {
    let enter = 0
    let exit = earliest
    const bounds = [
      [from.x, to.x - from.x, solid.x - solid.width / 2, solid.x + solid.width / 2],
      [from.y, to.y - from.y, solid.bottom ?? 0, solid.height],
      [from.z, to.z - from.z, solid.z - solid.depth / 2, solid.z + solid.depth / 2]
    ]
    for (const [origin, delta, lower, upper] of bounds) {
      const min = lower - padding
      const max = upper + padding
      if (Math.abs(delta) < .00001) {
        if (origin < min || origin > max) { enter = 2; break }
        continue
      }
      const a = (min - origin) / delta
      const b = (max - origin) / delta
      enter = Math.max(enter, Math.min(a, b))
      exit = Math.min(exit, Math.max(a, b))
      if (enter > exit) break
    }
    if (enter <= exit) earliest = enter
  }
  return earliest
}

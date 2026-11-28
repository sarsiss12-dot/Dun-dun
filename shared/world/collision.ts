import type { Solid, Vec2, Vec3 } from './lab.js'

export function moveBody(position: Vec2 & { y?: number }, dx: number, dz: number, radius: number, solids: readonly Solid[]) {
  const feet = position.y ?? 0, radiusSquared = radius * radius
  const overlaps = (x: number, z: number) => {
    for (const solid of solids) {
      if (solid.height <= feet + .09 || (solid.bottom ?? 0) >= feet + 1.72) continue
      const gapX = Math.max(0,Math.abs(solid.x-x)-solid.width/2)
      const gapZ = Math.max(0,Math.abs(solid.z-z)-solid.depth/2)
      if (gapX * gapX + gapZ * gapZ < radiusSquared) return true
    }
    return false
  }
  if (dx && !overlaps(position.x + dx, position.z)) position.x += dx
  if (dz && !overlaps(position.x, position.z + dz)) position.z += dz
}

export function clipSegment(from: Vec3, to: Vec3, solids: readonly Solid[], padding = .16) {
  let earliest = 1
  const dx = to.x-from.x, dy = to.y-from.y, dz = to.z-from.z
  const alongX = Math.abs(dx) >= .00001, alongY = Math.abs(dy) >= .00001, alongZ = Math.abs(dz) >= .00001
  const endX = alongX ? to.x : from.x, endY = alongY ? to.y : from.y, endZ = alongZ ? to.z : from.z
  const xMin = Math.min(from.x,endX), xMax = Math.max(from.x,endX)
  const yMin = Math.min(from.y,endY), yMax = Math.max(from.y,endY)
  const zMin = Math.min(from.z,endZ), zMax = Math.max(from.z,endZ)
  for (const solid of solids) {
    const lowX = solid.x-solid.width/2-padding, highX = solid.x+solid.width/2+padding
    const lowZ = solid.z-solid.depth/2-padding, highZ = solid.z+solid.depth/2+padding
    const lowY = (solid.bottom ?? 0)-padding, highY = solid.height+padding
    if (highX < xMin || lowX > xMax || highZ < zMin || lowZ > zMax || highY < yMin || lowY > yMax) continue
    let enter = 0, exit = earliest
    if (alongX) {
      const a = (lowX-from.x)/dx,b = (highX-from.x)/dx
      enter = Math.max(enter,Math.min(a,b)); exit = Math.min(exit,Math.max(a,b))
    }
    if (alongY) {
      const a = (lowY-from.y)/dy,b = (highY-from.y)/dy
      enter = Math.max(enter,Math.min(a,b)); exit = Math.min(exit,Math.max(a,b))
    }
    if (alongZ) {
      const a = (lowZ-from.z)/dz,b = (highZ-from.z)/dz
      enter = Math.max(enter,Math.min(a,b)); exit = Math.min(exit,Math.max(a,b))
    }
    if (enter <= exit) earliest = enter
    if (!earliest) break
  }
  return earliest
}

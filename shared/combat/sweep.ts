import type { Vec2 } from '../world/lab.js'
import { angleDelta, heading } from './rules.js'

function distanceToBlade(dx: number, dz: number, yaw: number, length: number) {
  const x = Math.sin(yaw), z = Math.cos(yaw)
  const along = Math.max(0, Math.min(length, dx * x + dz * z))
  return Math.hypot(dx - along * x, dz - along * z)
}

export function sweptBlade(origin: Vec2, point: Vec2, yaw: number, from: number, to: number, length: number, radius: number) {
  const x = point.x - origin.x, z = point.z - origin.z
  const distance = Math.hypot(x, z)
  if (distance > length + radius) return false
  const bearing = angleDelta(heading(x, z), yaw)
  if (bearing >= from && bearing <= to) return true
  return Math.min(distanceToBlade(x, z, yaw + from, length), distanceToBlade(x, z, yaw + to, length)) <= radius
}

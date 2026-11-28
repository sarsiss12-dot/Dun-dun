import type { Vec2 } from '../../shared/world/lab.js'

export function cameraRelative(stick: Vec2, viewYaw: number): Vec2 {
  const sin = Math.sin(viewYaw), cos = Math.cos(viewYaw)
  return { x: -stick.x * cos + stick.z * sin, z: stick.x * sin + stick.z * cos }
}

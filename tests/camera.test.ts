import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PerspectiveCamera } from 'three'
import { ShoulderCamera } from '../client/camera/shoulder.js'
import { clipSegment } from '../shared/world/collision.js'
import { Simulation } from '../shared/combat/simulation.js'

test('100 reversible camera transitions keep the near plane outside inflated barriers', () => {
  const camera = new PerspectiveCamera(57, 2.3, .065, 35)
  const rig = new ShoulderCamera(camera)
  const obstacles = [{ x: 0, z: 2, width: 4, depth: 1, height: 4 },
    { x: -.8, z: -.4, width: .6, depth: .6, height: 2 }]
  for (let cycle = 0; cycle < 100; cycle++) {
    rig.toggle()
    const from = { x: .14, y: 1.66, z: .75 }
    for (let frame = 0; frame < (cycle % 5 ? 23 : 5); frame++) {
      rig.update(from.x, from.z, 1 / 60, obstacles, 0)
      assert.equal(clipSegment(from, camera.position, obstacles, .11), 1)
      assert.ok(camera.fov >= 57 && camera.fov <= 70)
    }
  }
  assert.equal(rig.mode, 'tps')
  assert.equal(rig.blend, 0)
  assert.equal(rig.yaw, Math.PI)
})

test('FPS intent rotates movement-facing without changing a committed sweep', () => {
  const world = new Simulation(undefined, false)
  const player = world.addPlayer('self')
  world.step(new Map([['self', { x: 0, z: 0, facingYaw: 1.2, attack: 'light' }]]))
  assert.equal(player.attackYaw, 1.2)
  world.step(new Map([['self', { x: 0, z: 0, facingYaw: -1.8 }]]))
  assert.equal(player.attackYaw, 1.2)
  assert.equal(player.yaw, 1.2)
})

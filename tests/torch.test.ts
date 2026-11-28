import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { TorchPool } from '../client/rendering/torch-light.js'
import { ANATOMICAL_SIDE, GRIP } from '../client/animation/grip.js'

test('the anatomical right is on negative local X and the resting weapon profiles point forwards', () => {
  assert.deepEqual(ANATOMICAL_SIDE, { right: -1, left: 1 })
  for (const grip of Object.values(GRIP)) assert.ok(grip.forward > .5 && grip.rise > 0)
})
test('torch selection keeps its budget, with hysteresis and a dark handoff', () => {
  const pool = new TorchPool(new Group(), 2)
  const points = [new Vector3(0, 2, 0), new Vector3(6, 2, 0)]
  const camera = new Vector3(0, 2, 0)
  for (let i = 0; i < 24; i++) assert.equal(pool.update(points, camera, 1, 0, 1/60, 60), 1)
  camera.x = 3.35
  pool.update(points, camera, 1, 0, 1/60, 60)
  assert.equal(pool.lights[0].position.x, 0)
  camera.x = 6
  const before = pool.lights[0].intensity
  pool.update(points, camera, 1, 0, 1/60, 60)
  assert.ok(pool.lights[0].intensity < before)
  for (let tick = 0; tick < 24 && Number(pool.lights[0].position.x) !== 6; tick++) pool.update(points, camera, 1, 0, 1/60, 60)
  assert.equal(pool.lights[0].position.x, 6)
  assert.equal(pool.lights[0].intensity, 0)
  assert.equal(pool.update(points, camera, 0, 0, 1/60, 60), 0)
})

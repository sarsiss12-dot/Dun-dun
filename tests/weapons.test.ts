import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sweptBlade } from '../shared/combat/sweep.js'
import { weaponRule } from '../shared/combat/rules.js'

test('swept blade hits the traversed arc and near endpoints, not through the rear or beyond reach', () => {
  const root = { x: 0, z: 0 }
  assert.equal(sweptBlade(root, { x: .14, z: 1.65 }, 0, -.12, .16, 1.7, .18), true)
  assert.equal(sweptBlade(root, { x: .28, z: 1.58 }, 0, -.12, .12, 1.7, .15), true)
  assert.equal(sweptBlade(root, { x: 0, z: -1.2 }, 0, -.12, .12, 1.7, .15), false)
  assert.equal(sweptBlade(root, { x: 0, z: 2 }, 0, -.12, .12, 1.7, .15), false)
})
test('root weapons trade reach, tempo and damage', () => {
  const spear = weaponRule('light', 'farmer'), dagger = weaponRule('light', 'drifter'), staff = weaponRule('light', 'student')
  assert.ok(spear.reach > staff.reach && staff.reach > dagger.reach)
  assert.ok(dagger.windup < spear.windup && staff.damage < dagger.damage)
  assert.equal(dagger.targets, 1)
})

// Alpha.12 combat feedback is cosmetic: material choice reads actor state only; recoil lives in the client animator.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createActor } from '../shared/combat/simulation.js'
import { hitMaterial } from '../client/audio/materials.js'

test('hit material: plate rings, leather and bare flesh thud, undead bone clicks, armoured enemies ring', () => {
  const human = createActor('p', 'human', { x: 0, z: 0 })
  assert.equal(hitMaterial(human), 'flesh')
  human.protection = { torso: 3 }
  assert.equal(hitMaterial(human), 'leather')
  human.protection = { torso: 9 }
  assert.equal(hitMaterial(human), 'metal')
  const skeleton = createActor('s', 'skeleton', { x: 0, z: 0 })
  assert.equal(hitMaterial(skeleton), 'bone')
  for (const [role, material] of [['knight', 'metal'], ['boss', 'metal'], ['rot-king', 'flesh'], ['mage', 'leather'], ['archer', 'bone']] as const) {
    const enemy = createActor('e', 'guard', { x: 0, z: 0 }); enemy.role = role
    const before = JSON.stringify(enemy)
    assert.equal(hitMaterial(enemy), material)
    assert.equal(JSON.stringify(enemy), before, 'reading the material changes nothing')
  }
})

import assert from 'node:assert/strict'
import test from 'node:test'
import { idleMotion, idleOffset } from '../client/animation/idle.js'
import { appearance, RACE_IDS } from '../shared/rpg/races.js'

test('each race has a bounded local breath with deterministic character phase', () => {
  const phase = idleOffset('resident-0')
  assert.equal(phase, idleOffset('resident-0'))
  assert.notEqual(phase, idleOffset('resident-1'))
  const samples = RACE_IDS.map(race => Array.from({ length:42 }, (_, i) => idleMotion(race,i*.18,phase,0,1,false)))
  assert.equal(new Set(samples.map(sample => sample.map(pose => pose.breath).join(','))).size,6)
  for (const track of samples) {
    assert.ok(track.some(pose => pose.breath > .008) && track.some(pose => pose.breath < -.008))
    assert.ok(track.every(pose => Math.abs(pose.breath) < .045))
  }
})

test('undead shift posture without breathing and exertion or injury affects humanoids', () => {
  const skeleton = idleMotion('human',1,.3,1,.2,true)
  assert.equal(skeleton.breath,0)
  assert.equal(skeleton.pain,0)
  assert.notEqual(skeleton.balance,0)
  const relaxed = idleMotion('dwarf',0,0,0,1,false)
  const hurt = idleMotion('dwarf',0,0,.8,.2,false)
  assert.ok(hurt.breath > relaxed.breath && hurt.pain > relaxed.pain)
  assert.equal(appearance({ hair:4, beard:3 }).hair,4)
  assert.equal(appearance({ hair:4, beard:3 }).beard,3)
})

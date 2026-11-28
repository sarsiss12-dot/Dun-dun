import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Room } from '../server/sessions/room.js'
import { applyDelta, encodeDelta } from '../shared/protocol/delta.js'

test('delta is equivalent after a wire round trip and refuses an absent, stale or foreign epoch baseline', () => {
  const room = new Room()
  room.add('one')
  const base = room.snapshot('ROOM')
  room.add('two')
  room.simulation.actors[0].hp -= 8
  room.simulation.actors[0].stamina -= 10
  room.simulation.broken.add(4)
  const next = room.snapshot('ROOM')
  const wire = JSON.parse(JSON.stringify(encodeDelta(base, next)))
  assert.deepEqual(JSON.parse(JSON.stringify(applyDelta(base, wire))), JSON.parse(JSON.stringify(next)))
  assert.equal(applyDelta(undefined, wire), undefined)
  assert.equal(applyDelta(next, wire), undefined)
  assert.equal(applyDelta({ ...base, epoch: 16 }, wire), undefined)
  room.remove('one')
  const removed = room.snapshot('ROOM')
  assert.deepEqual(applyDelta(next, encodeDelta(next, removed)), removed)
})

test('delta keeps the sliding authoritative event suffix', () => {
  const room = new Room()
  const full = room.snapshot('ROOM')
  const event = (id: number) => ({ id, type: 'step' as const, x: 0, z: 0, yaw: 0 })
  const old = { ...full, events: [event(1), event(2)] }
  const next = { ...room.snapshot('ROOM'), events: [event(2), event(3)] }
  assert.deepEqual(applyDelta(old, encodeDelta(old, next)), next)
})

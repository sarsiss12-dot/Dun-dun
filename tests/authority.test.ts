import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Room } from '../server/sessions/room.js'
import { Simulation } from '../shared/combat/simulation.js'
import { SnapshotTimeline } from '../client/networking/snapshots.js'

test('local prediction cannot spend a drop or change the authoritative gold balance', () => {
  const sim = new Simulation(undefined, false)
  const player = sim.addPlayer('p')
  sim.drops.push({ x: player.x, z: player.z, id: 1, amount: 12 })
  sim.predict(player, { x: 0, z: 0, interact: true })
  assert.equal(player.gold, 0)
  assert.equal(sim.drops.length, 1)
  sim.step(new Map([[player.id, { x: 0, z: 0, interact: true }]]))
  assert.equal(player.gold, 12)
  assert.equal(sim.drops.length, 0)
})

test('room controls attack, confirmed health, death, one drop, and dead command rejection', () => {
  const room = new Room(true, true)
  room.add('p', 'Gezgin', 'farmer')
  const player = room.simulation.actors.find(a => a.id === 'p')!
  const enemy = room.simulation.actors.find(a => a.id === 'bone-0')!
  player.x = 0; player.z = 4
  enemy.x = 0; enemy.z = 2.8; enemy.hp = 8
  enemy.cooldown = 200
  room.input('p', { type: 'input', sequence: 1, epoch: 0, x: 0, z: 0, facingYaw: Math.PI, attack: 'heavy' })
  for (let i = 0; i < 50; i++) room.step()
  const state = room.snapshot('S')
  assert.equal(state.peers.find(a => a.id === enemy.id)?.hp, 0)
  assert.equal(state.events.filter(e => e.type === 'death' && e.target === enemy.id).length, 1)
  assert.equal(state.drops.length, 1)
  const health = player.hp
  const position = { x: player.x, z: player.z }
  player.action = 'dead'; player.hp = 0
  room.input('p', { type: 'input', sequence: 2, epoch: 0, x: 1, z: 0, attack: 'light' })
  for (let i = 0; i < 65; i++) room.step()
  assert.equal(player.action, 'dead')
  assert.equal(player.gold, 0)
  assert.deepEqual({ x: player.x, z: player.z }, position)
  assert.ok(health > 0)
})

test('late snapshot interpolation holds its last accepted position without extrapolating', () => {
  const room = new Room()
  room.add('p')
  const snapshot = room.peers()[0]
  const timeline = new SnapshotTimeline()
  timeline.accept([snapshot], 1000)
  timeline.accept([{ ...snapshot, x: snapshot.x + 2 }], 1050)
  assert.equal(timeline.sample('p', 1075)?.x, snapshot.x + 1)
  for (const rtt of [50,100,200,400]) assert.equal(timeline.sample('p', 1100 + rtt)?.x, snapshot.x + 2)
  timeline.clear()
  assert.equal(timeline.sample('p', 1600), undefined)
})

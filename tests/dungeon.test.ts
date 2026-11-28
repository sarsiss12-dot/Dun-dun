import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dungeonLab, generateDungeon, validateDungeon } from '../shared/world/dungeon.js'
import { Simulation } from '../shared/combat/simulation.js'
import { clipSegment } from '../shared/world/collision.js'

test('1000 seeds have stable topology, reachable exit, and spawn points outside walls', () => {
  const checksums = new Set<string>()
  for (let seed = 0; seed < 1000; seed++) {
    const world = generateDungeon(seed)
    assert.deepEqual(validateDungeon(world), [], 'seed ' + seed)
    assert.equal(world.checksum, generateDungeon(seed).checksum)
    for (const spawn of [...world.props, ...world.enemies]) assert.ok(!world.walls.some(wall =>
      Math.abs(spawn.x - wall.x) < wall.width / 2 && Math.abs(spawn.z - wall.z) < wall.depth / 2), 'seed ' + seed)
    checksums.add(world.checksum)
  }
  assert.equal(checksums.size, 1000)
})
test('locked door blocks camera, key unlocks, shared chest emits a single drop', () => {
  const lab = dungeonLab(99)
  const sim = new Simulation(lab.seed, false, true, lab)
  const door = lab.dungeon!.entities.find(entity => entity.kind === 'door' && entity.lock)!
  const key = lab.dungeon!.entities.find(entity => entity.kind === 'key')!
  const chest = lab.dungeon!.entities.find(entity => entity.kind === 'chest')!
  const player = sim.addPlayer('a', { x: door.x + (door.solid!.width < 1 ? .9 : 0), z: door.z + (door.solid!.depth < 1 ? .9 : 0) })
  const peer = sim.addPlayer('b')
  const activate = new Map([[player.id, { x: 0, z: 0, interact: true }]])
  const shutter = () => clipSegment({ ...player, y: 1.6 }, { ...door, y: 1.6 }, sim.cameraSolids)
  assert.ok(shutter() < 1)
  sim.step(activate)
  assert.equal(sim.open.has(door.id), false)
  player.x = key.x; player.z = key.z + .6
  sim.step(activate)
  assert.ok(sim.keys.has(1))
  player.x = door.x + (door.solid!.width < 1 ? .9 : 0); player.z = door.z + (door.solid!.depth < 1 ? .9 : 0)
  sim.step(activate)
  assert.equal(shutter(), 1)
  player.x = chest.x; player.z = chest.z + .65
  sim.step(activate)
  assert.equal(sim.drops.length, 1)
  peer.x = chest.x; peer.z = chest.z - .65
  sim.step(new Map([[player.id, { x: 0, z: 0, interact: true }], [peer.id, { x: 0, z: 0, interact: true }]]))
  assert.equal(sim.drops.length, 0)
  assert.equal(player.gold + peer.gold, 21)
})
test('an active spike pulse is authoritative and changes player health once', () => {
  const lab = dungeonLab(874)
  const trap = lab.dungeon!.entities.find(entity => entity.kind === 'trap')!
  const sim = new Simulation(lab.seed, false, false, lab)
  const player = sim.addPlayer('p', trap)
  for (let i = 0; i < 150; i++) sim.step(new Map())
  assert.equal(player.hp, player.maxHp - 23)
})

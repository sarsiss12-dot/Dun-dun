import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation } from '../shared/combat/simulation.js'
import { validCheckpoint } from '../shared/combat/checkpoint.js'
import { dungeonLab } from '../shared/world/dungeon.js'
import { blankSave, decodeSave, finishSavedRun, newCharacter, writeRun, type ActiveRun } from '../shared/rpg/save.js'
import { DEFAULT_LOOK } from '../shared/rpg/races.js'
import { routesFor } from '../shared/rpg/routes.js'

function fixture() {
  const lab = dungeonLab(31, { biome: 'ritual', floors: 2 })
  const sim = new Simulation(undefined, true, true, lab, true)
  const actor = sim.addPlayer('local')
  const character = newCharacter('character','profile','Gezgin','human','farmer',DEFAULT_LOOK)
  const save = blankSave('profile')
  const dungeon = lab.dungeon!
  const world = { v: 1 as const, id: 'world', name: 'Mahzen', seed: 31, generator: dungeon.version, options: dungeon.options, depth: 0, wins: 0 }
  save.slots[0] = character
  save.worlds.push(world)
  const make = (): ActiveRun => ({ id: 'run', owner: 'owner', character: character.id, world: world.id, depth: world.depth,
    seed: world.seed, generator: world.generator, options: world.options, checksum: dungeon.checksum,
    state: sim.checkpoint(), xp: 0, claimed: [], loot: [] })
  return { lab, sim, actor, character, save, make, world }
}

test('simulation checkpoint roundtrips actor actions, drops, RNG and AI across fresh simulation', () => {
  const { sim, lab, actor } = fixture()
  sim.drops.push({ id: -3, x: 18, z: 10, amount: 7 })
  sim.keys.add(1)
  sim.broken.add(100)
  sim.open.add(50)
  actor.gold = 70
  actor.targets.add('bone-1')
  for (let i = 0; i < 108; i++) sim.step(new Map([['local',{x:0,z:1,sprint:true}]]))
  const checkpoint = JSON.parse(JSON.stringify(sim.checkpoint()))
  assert.ok(validCheckpoint(checkpoint))
  const recovered = new Simulation(undefined, true, true, lab, true)
  recovered.addPlayer('local')
  assert.ok(recovered.restore(checkpoint))
  assert.deepEqual(recovered.checkpoint(), sim.checkpoint())
  for (let i = 0; i < 200; i++) {
    const commands = new Map([['local',{x:1,z:0}]])
    sim.step(commands); recovered.step(commands)
  }
  assert.deepEqual(recovered.checkpoint(), sim.checkpoint())
})

test('checkpoint rolls forward once, rejects a stale tab and invalid nested data, and settles rewards once', () => {
  const { sim, save, make, character, world } = fixture()
  const first = make()
  assert.ok(writeRun(save, first, true))
  sim.step(new Map())
  const newer = make()
  assert.ok(writeRun(save, newer))
  assert.equal(writeRun(save, first), false)
  assert.equal(writeRun(save, { ...newer, owner: 'old-tab' }), false)
  assert.equal(writeRun(save, newer, true), false)
  assert.deepEqual(JSON.parse(JSON.stringify(decodeSave(JSON.parse(JSON.stringify(save))))), JSON.parse(JSON.stringify(save)))
  const corrupted = structuredClone(save)
  corrupted.runs[0].state.actors[0].hp = Infinity
  assert.equal(decodeSave(corrupted), undefined)
  character.gold = 20
  const result = { id: 'run', character: 'character', world: 'world', won: false, xp: 40, gold: 17, seconds: 5, loot: [] }
  assert.ok(finishSavedRun(save, newer, result))
  assert.equal(finishSavedRun(save, newer, result), false)
  assert.equal(save.runs.length, 0)
  assert.equal(character.gold, 28)
  assert.equal(world.depth, 0)
})

test('unlocked branch choices are deterministic, distinct, and depend on world depth rather than character', () => {
  const { world } = fixture()
  assert.equal(routesFor(world)[0].seed, world.seed)
  world.depth++
  const options = routesFor(world)
  assert.deepEqual(routesFor(structuredClone(world)), options)
  assert.equal(new Set(options.map(route => route.seed)).size, 3)
  assert.equal(new Set(options.map(route => route.options.biome)).size, 3)
  assert.ok(options.some(route => route.options.treasure === 2))
})

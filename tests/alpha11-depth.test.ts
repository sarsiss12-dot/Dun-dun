import assert from 'node:assert/strict'
import test from 'node:test'
import { applyDepthScale, applyPartyScale, BALANCE, DEFAULT_BALANCE, depthScale, reinforcements, setBalanceProfile } from '../shared/combat/tuning.js'
import { Simulation } from '../shared/combat/simulation.js'
import { validCheckpoint } from '../shared/combat/checkpoint.js'
import { dungeonLab } from '../shared/world/dungeon.js'
import { routePreview, routesFor } from '../shared/rpg/routes.js'
import { dungeonOptions } from '../shared/world/dungeon-options.js'

test('the default (alpha12 since Alpha.12) keeps the alpha11 depth curve (plus boss tiers) and depth 1 is exactly Alpha.10', () => {
  assert.equal(DEFAULT_BALANCE, 'alpha12')
  // Same numeric curve; Alpha.12 only adds the boss depth-attack tiers (11/21/31).
  const { bossVariant, ...curve } = BALANCE.alpha12.depth!
  assert.deepEqual(curve, BALANCE.alpha11.depth)
  assert.deepEqual(bossVariant, [11, 21, 31])
  const one = depthScale(1)
  assert.deepEqual([one.hp, one.damage, one.reward, one.trap, one.tempo, one.eliteExtra, one.bossPosture], [1, 1, 1, 1, 1, false, undefined])
  const lab = dungeonLab(23, { length: 'normal' })
  for (const players of [1, 2, 3, 4]) assert.deepEqual(reinforcements(lab, players, BALANCE.alpha11, 1), reinforcements(lab, players, BALANCE.alpha10, 1))
})

test('the depth curve grows with soft, bounded steps and never overflows', () => {
  let prior = depthScale(1)
  const steps: number[] = []
  for (let depth = 2; depth <= 400; depth++) {
    const scale = depthScale(depth)
    assert.ok(scale.hp >= prior.hp && scale.damage >= prior.damage && scale.reward >= prior.reward, 'monotonic at ' + depth)
    steps.push(scale.hp - prior.hp)
    prior = scale
  }
  assert.deepEqual([depthScale(10).hp, depthScale(30).hp, depthScale(50).hp, depthScale(100).hp], [1.36, 1.8, 2.04, 2.29])
  assert.deepEqual([depthScale(10).damage, depthScale(30).damage, depthScale(50).damage, depthScale(100).damage], [1.18, 1.42, 1.56, 1.71])
  assert.equal(depthScale(100).hp, depthScale(100_000).hp)
  assert.ok(steps[0] > steps[20] && steps[20] > steps[40] && steps[40] > steps[80], 'growth slows down')
  assert.ok(depthScale(11).tempo < 1 && depthScale(21).tempo < depthScale(11).tempo && depthScale(21).bossPosture === 70)
  assert.ok(Number.isFinite(depthScale(Number.MAX_SAFE_INTEGER).hp) && depthScale(-5).hp === 1 && depthScale(NaN).hp === 1)
})

test('alpha9 and alpha10 profiles ignore depth', () => {
  for (const id of ['alpha9', 'alpha10'] as const) assert.equal(depthScale(80, BALANCE[id]).hp, 1)
})

test('depth scale is locked at run start, survives a checkpoint and is not re-applied on restore', () => {
  const lab = () => dungeonLab(91, { length: 'normal', biome: 'rot' })
  const sim = new Simulation(undefined, true, true, lab(), true)
  sim.reinforce(reinforcements(sim.lab, 1, undefined, 12))
  sim.addPlayer('p')
  applyPartyScale(sim.actors, 1)
  sim.hazardScale = applyDepthScale(sim.actors, 12).trap
  const enemy = sim.actors.find(actor => actor.kind !== 'human' && !actor.id.startsWith('bone-r'))!
  assert.ok(enemy.rewardScale! > 1 && enemy.tempo! < 1)
  const saved = sim.checkpoint()
  assert.ok(validCheckpoint(saved))
  // Restoring into a fresh roster built for a different depth keeps the saved values exactly.
  const again = new Simulation(undefined, true, true, lab(), true)
  again.reinforce(reinforcements(again.lab, 1, undefined, 40))
  again.addPlayer('p')
  applyPartyScale(again.actors, 1)
  applyDepthScale(again.actors, 40)
  assert.ok(again.restore(saved))
  assert.deepEqual(again.actors.map(a => [a.id, a.maxHp, a.damageScale, a.rewardScale, a.tempo]), sim.actors.map(a => [a.id, a.maxHp, a.damageScale, a.rewardScale, a.tempo]))
  // A depth-1 journal (no reinforcements, no depth fields) restores unchanged into a deep-depth roster.
  const shallow = new Simulation(undefined, true, true, lab(), true)
  shallow.addPlayer('p')
  applyPartyScale(shallow.actors, 1)
  const old = shallow.checkpoint()
  const deep = new Simulation(undefined, true, true, lab(), true)
  deep.reinforce(reinforcements(deep.lab, 1, undefined, 30))
  deep.addPlayer('p')
  applyDepthScale(deep.actors, 30)
  assert.ok(deep.restore(old))
  assert.deepEqual(deep.actors.map(a => [a.id, a.maxHp, a.rewardScale]), shallow.actors.map(a => [a.id, a.maxHp, a.rewardScale]))
})

test('deeper enemies drop proportionally more gold through the real kill path', () => {
  const lab = dungeonLab(23, { length: 'normal' })
  const gold = (depth: number) => {
    const sim = new Simulation(undefined, true, true, lab, false)
    const player = sim.addPlayer('p')
    applyDepthScale(sim.actors, depth)
    const target = sim.actors.find(actor => actor.role === 'brute' || actor.kind === 'guard')!
    target.hp = 1
    ;(sim as unknown as { harm: (a: typeof player, t: typeof target, d: number, p: number, r: string) => void }).harm(player, target, 5, 0, 'torso')
    return sim.drops.find(drop => drop.id < 0 && !drop.item)!.amount
  }
  assert.ok(gold(30) > gold(1))
})

test('route cards state the depth risk and reward honestly', () => {
  const world = { v: 1 as const, id: 'w', name: 'Deneme', seed: 5, generator: 6, depth: 14, wins: 14, options: dungeonOptions({ length: 'normal' }) }
  const preview = routePreview(routesFor(world)[0])
  assert.match(preview, /Derinlik 15/)
  assert.match(preview, /düşman canı ×1,4/)
  assert.match(preview, /ödül ×1,5/)
  setBalanceProfile('alpha10')
  try { assert.doesNotMatch(routePreview(routesFor(world)[0]), /×/) } finally { setBalanceProfile(DEFAULT_BALANCE) }
})

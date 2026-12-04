// Alpha.12 boss depth variants: Mezar çatlağı (Muhafız), Çürüme gölü (Efendi), Kara mühür (Başrahip).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Simulation, createActor, type Actor } from '../shared/combat/simulation.js'
import { validCheckpoint } from '../shared/combat/checkpoint.js'
import { BOSS_SPECIAL, ENEMIES, enemyAttackName, enemyRule, SEAL_BREAK, type EnemyRole } from '../shared/combat/enemies.js'
import { applyDepthScale, BALANCE, DEFAULT_BALANCE, depthScale } from '../shared/combat/tuning.js'
import type { Region } from '../shared/characters/body.js'

type Harm = { harm(actor: Actor, target: Actor, damage: number, posture: number, region: Region): number }
function arena(role: EnemyRole, variant: number | undefined, players: [number, number][]) {
  const sim = new Simulation(undefined, false)
  const party = players.map(([x, z], i) => { const p = sim.addPlayer('p' + i, { x, z }); p.hp = p.maxHp = 5000; return p })
  const boss = createActor('boss', 'guard', { x: 0, z: 4 })
  boss.role = role; boss.hp = boss.maxHp = ENEMIES[role].hp * 20; boss.alert = true; boss.variant = variant
  sim.actors.push(boss)
  return { sim, party, boss }
}
/** Steps until the boss commits its depth attack (strike 12 is special at every tier). Returns the omens of that tick. */
function commitSpecial(sim: Simulation, boss: Actor, inputs = () => new Map()) {
  boss.strikes = 12; boss.cooldown = 0
  for (let i = 0; i < 240; i++) {
    sim.step(inputs())
    if (boss.action === 'enemy') break
  }
  return boss.action === 'enemy' && boss.pattern === BOSS_SPECIAL ? sim.events.filter(event => event.type === 'omen').length : 0
}
const runUntilRelease = (sim: Simulation, boss: Actor, inputs = () => new Map()) => {
  const windup = enemyRule(boss.role, BOSS_SPECIAL).windup
  while (boss.action === 'enemy' && boss.elapsed <= windup) sim.step(inputs())
}

test('depth tiers 11/21/31 are locked at run start by the alpha12 profile; earlier depths and profiles have none', () => {
  assert.equal(depthScale(10).bossTier, undefined)
  assert.equal(depthScale(11).bossTier, 1)
  assert.equal(depthScale(21).bossTier, 2)
  assert.equal(depthScale(31).bossTier, 3)
  assert.equal(depthScale(31, BALANCE.alpha11).bossTier, undefined)
  const boss = { kind: 'guard', role: 'rot-king', maxHp: 284, hp: 284 } as unknown as Actor
  const grunt = { kind: 'guard', role: 'brute', maxHp: 132, hp: 132 } as unknown as Actor
  applyDepthScale([boss, grunt], 25)
  assert.equal(boss.variant, 2)
  assert.equal(grunt.variant, undefined)
  assert.equal(DEFAULT_BALANCE, 'alpha12')
  for (const role of ['boss', 'rot-king', 'high-priest'] as const) assert.ok(enemyAttackName(role, BOSS_SPECIAL).length > 3)
})

test('without a variant the depth attack never appears (depth 1 is unchanged)', () => {
  const { sim, boss } = arena('boss', undefined, [[0, 2.6]])
  const patterns = new Set<number>()
  for (let i = 0; i < 2400; i++) { sim.step(new Map()); if (boss.action === 'enemy') patterns.add(boss.pattern) }
  assert.ok(!patterns.has(BOSS_SPECIAL), [...patterns].join())
  assert.ok(!sim.events.some(event => event.type === 'omen'))
})

test('Mezar çatlağı: line locked at commit with an omen; on the line is hit, beside it or dodging is safe', () => {
  const { sim, boss, party: [onLine, beside] } = arena('boss', 1, [[0, 1.2], [3.4, 1.2]])
  assert.equal(commitSpecial(sim, boss), 1, 'one omen at commit')
  const before = [onLine.hp, beside.hp]
  runUntilRelease(sim, boss)
  assert.ok(onLine.hp < before[0], 'standing on the crack line is hit')
  assert.equal(beside.hp, before[1], 'beside the line is safe')
  // Same commit, the target dodges through the release frame.
  const second = arena('boss', 1, [[0, 1.2]])
  assert.ok(commitSpecial(second.sim, second.boss))
  const windup = enemyRule('boss', BOSS_SPECIAL).windup
  while (second.boss.elapsed < windup - 6) second.sim.step(new Map())
  const hp = second.party[0].hp
  second.party[0].stamina = 100
  second.sim.step(new Map([['p0', { x: 1, z: 0, dodge: true }]]))
  runUntilRelease(second.sim, second.boss)
  assert.equal(second.party[0].hp, hp, 'dodge i-frames avoid the crack')
})

test('Çürüme gölü: the pool lands where the target stood at commit; moving out avoids it, staying is poisoned', () => {
  const stay = arena('rot-king', 1, [[0, 2.4]])
  assert.ok(commitSpecial(stay.sim, stay.boss))
  assert.equal(stay.boss.marks?.length, 1)
  const hp = stay.party[0].hp
  runUntilRelease(stay.sim, stay.boss)
  assert.ok(stay.party[0].hp < hp)
  assert.ok(stay.party[0].effects?.poison, 'poisoned')
  const move = arena('rot-king', 1, [[0, 2.4]])
  assert.ok(commitSpecial(move.sim, move.boss))
  const walk = () => new Map([['p0', { x: 1, z: 0 }]])
  const hp2 = move.party[0].hp
  runUntilRelease(move.sim, move.boss, walk)
  assert.equal(move.party[0].hp, hp2, 'stepping out of the marked pool avoids it')
  const tier3 = arena('rot-king', 3, [[0, 2.4]])
  assert.ok(commitSpecial(tier3.sim, tier3.boss))
  assert.equal(tier3.boss.marks?.length, 2, 'tier 3 adds a second pool')
})

test('Kara mühür: a completed seal curses everyone in sight; enough damage during the cast breaks it', () => {
  const done = arena('high-priest', 1, [[0, 1.5], [1.5, 2]])
  assert.ok(commitSpecial(done.sim, done.boss))
  runUntilRelease(done.sim, done.boss)
  for (const p of done.party) assert.ok(p.effects?.weak && p.effects?.slow, 'curse lands')
  const broken = arena('high-priest', 1, [[0, 1.5]])
  assert.ok(commitSpecial(broken.sim, broken.boss))
  const harm = (broken.sim as unknown as Harm).harm.bind(broken.sim)
  harm(broken.party[0], broken.boss, SEAL_BREAK / 2, 0, 'torso')
  assert.equal(broken.boss.action, 'enemy', 'half the break value is not enough')
  harm(broken.party[0], broken.boss, SEAL_BREAK / 2 + 1, 0, 'torso')
  assert.equal(broken.boss.action, 'stagger')
  for (let i = 0; i < 120; i++) broken.sim.step(new Map())
  assert.ok(!broken.party[0].effects?.weak, 'a broken seal curses no one')
})

test('variant, pool marks and seal progress are journaled and validated', () => {
  const { sim, boss } = arena('rot-king', 3, [[0, 2.4]])
  assert.ok(commitSpecial(sim, boss))
  const saved = sim.checkpoint()
  assert.ok(validCheckpoint(saved))
  const copy = arena('rot-king', undefined, [[0, 2.4]])
  assert.ok(copy.sim.restore(saved))
  const restored = copy.sim.actors.find(a => a.id === 'boss')!
  assert.equal(restored.variant, 3)
  assert.deepEqual(restored.marks, boss.marks)
  const forged = structuredClone(saved)
  forged.actors.find(a => a.id === 'boss')!.variant = 7
  assert.ok(!validCheckpoint(forged))
  const human = structuredClone(saved)
  human.actors.find(a => a.id === 'p0')!.variant = 1
  assert.ok(!validCheckpoint(human))
  // A journal from before Alpha.12 has no variant and restores without one.
  const old = structuredClone(saved)
  for (const a of old.actors) { delete a.variant; delete a.marks; delete a.sealBreak }
  assert.ok(copy.sim.restore(old))
  assert.equal(copy.sim.actors.find(a => a.id === 'boss')!.variant, undefined)
})

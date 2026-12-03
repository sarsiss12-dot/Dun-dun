import assert from 'node:assert/strict'
import test from 'node:test'
import { newCharacter } from '../shared/rpg/save.js'
import { DEFAULT_LOOK } from '../shared/rpg/races.js'
import { configureCharacter } from '../shared/combat/character.js'
import { Simulation, createActor, type Actor } from '../shared/combat/simulation.js'
import { validCheckpoint } from '../shared/combat/checkpoint.js'
import { applyPartyScale, BALANCE, DEFAULT_BALANCE, goldRule, setBalanceProfile, setGoldRule, shareOut, xpRule } from '../shared/combat/tuning.js'
import { DODGE } from '../shared/combat/rules.js'

const hero = (root: 'farmer' | 'drifter' | 'student') => newCharacter('c-' + root, 'p', 'Deneme', 'human', root, DEFAULT_LOOK)
type Harm = { harm: (a: Actor, t: Actor, d: number, p: number, r: string) => void }

function evadeTrial(root: 'farmer' | 'drifter') {
  const sim = new Simulation(undefined, false)
  const player = sim.addPlayer('p', { x: 0, z: 2 })
  configureCharacter(player, hero(root))
  const enemy = createActor('e', 'guard', { x: 0, z: 3.4 })
  enemy.yaw = Math.PI
  enemy.alert = true
  sim.actors.push(enemy)
  // Dodge just as the enemy swing becomes active.
  for (let i = 0; i < 400 && !(enemy.action === 'enemy' && enemy.elapsed >= 26); i++) sim.step(new Map())
  player.stamina = 60
  sim.step(new Map([['p', { x: 1, z: 0, dodge: true }]]))
  for (let i = 0; i < DODGE.duration && player.hp === player.maxHp; i++) sim.step(new Map())
  return { hp: player.hp, max: player.maxHp, counter: (player.counterUntil ?? 0) > sim.tick, stamina: player.stamina, tick: sim.tick }
}

test('a drifter evade opens one counter window and a small stamina refund; other roots unchanged', () => {
  const drifter = evadeTrial('drifter'), farmer = evadeTrial('farmer')
  assert.equal(drifter.hp, drifter.max, 'the dodge evaded the real swing')
  assert.ok(drifter.counter, JSON.stringify(drifter))
  assert.ok(!farmer.counter || farmer.hp < farmer.max)
  assert.ok(drifter.stamina > farmer.stamina, JSON.stringify({ drifter, farmer }))
  setBalanceProfile('alpha10')
  try { assert.ok(!evadeTrial('drifter').counter) } finally { setBalanceProfile(DEFAULT_BALANCE) }
})

test('Rot King phase-two minions follow the party size: one solo, two in a party', () => {
  for (const [players, expected] of [[1, 1], [2, 2], [4, 2]] as const) {
    const boss = createActor('b', 'guard', { x: 0, z: 0 })
    boss.role = 'rot-king'
    applyPartyScale([boss], players)
    assert.equal(boss.minions, expected)
  }
  assert.equal(BALANCE.alpha10.bossMinions, undefined)
})

test('shareOut splits integers deterministically and conserves the total', () => {
  assert.deepEqual([...shareOut(13, ['a', 'b', 'c'])], [['a', 5], ['b', 4], ['c', 4]])
  assert.deepEqual([...shareOut(7, ['a'])], [['a', 7]])
  assert.deepEqual([...shareOut(9, ['a', 'a', 'b'])], [['a', 5], ['b', 4]])
  for (const total of [0, 1, 17, 99]) assert.equal([...shareOut(total, ['x', 'y', 'z', 'w']).values()].reduce((a, b) => a + b, 0), total)
})

test('contribution gold: helpers who fought, healed or blocked share, a following leech does not', () => {
  // Since Alpha.12 this is the shipped default (option D); the explicit override keeps the Alpha.11 test intact.
  assert.equal(goldRule(), 'contribution')
  assert.equal(xpRule(), 'contribution')
  setGoldRule('contribution')
  try {
    const sim = new Simulation(undefined, false)
    const picker = sim.addPlayer('a', { x: 0, z: 2 }), fighter = sim.addPlayer('b', { x: 1, z: 2 }), leech = sim.addPlayer('c', { x: 2, z: 2 })
    const enemy = createActor('e', 'guard', { x: 0, z: 4 })
    sim.actors.push(enemy)
    ;(sim as unknown as Harm).harm(fighter, enemy, 5, 0, 'torso')
    sim.drops.push({ id: -1, x: 0, z: 2.3, amount: 13 })
    sim.step(new Map([['a', { x: 0, z: 0, interact: true }]]))
    assert.equal(picker.gold + fighter.gold + leech.gold, 13)
    assert.deepEqual([picker.gold, fighter.gold, leech.gold], [7, 6, 0])
    // The window is journaled: a restored run keeps who contributed.
    const saved = sim.checkpoint()
    assert.ok(validCheckpoint(saved))
    const again = new Simulation(undefined, false)
    for (const id of ['a', 'b', 'c']) again.addPlayer(id)
    again.actors.push(createActor('e', 'guard', { x: 0, z: 4 }))
    assert.ok(again.restore(saved))
    assert.deepEqual(again.contributors(again.actors.find(x => x.id === 'a')!), ['a', 'b'])
    // After the window expires only the picker remains.
    for (let i = 0; i < 1300; i++) again.step(new Map())
    assert.deepEqual(again.contributors(again.actors.find(x => x.id === 'a')!), ['a'])
  } finally { setGoldRule(undefined) }
})

test('a stat at its effective cap cannot take more SP; legacy values above it are kept', async () => {
  const { trainable, trainLimit, STAT_SOFT_CAP } = await import('../shared/rpg/progression.js')
  const c = hero('drifter')
  assert.equal(trainLimit('dexterity'), STAT_SOFT_CAP)
  assert.equal(trainLimit('strength'), 99)
  c.stats.dexterity = STAT_SOFT_CAP - 1
  assert.ok(trainable(c.stats, 'dexterity'))
  c.stats.dexterity = STAT_SOFT_CAP
  assert.ok(!trainable(c.stats, 'dexterity'))
  // An old save with 18 Perception keeps it (no deletion, no SP refund) and simply cannot add more.
  c.stats.perception = 18
  assert.ok(!trainable(c.stats, 'perception'))
  assert.equal(c.stats.perception, 18)
  assert.ok(trainable(c.stats, 'endurance'))
})

test('AI attack slots: at most two regular melee enemies swing at one player, the rest hold flank positions', () => {
  const run = (profile: 'alpha10' | 'alpha11') => {
    setBalanceProfile(profile)
    try {
      const sim = new Simulation(undefined, false)
      const player = sim.addPlayer('p', { x: 0, z: 2 })
      player.hp = player.maxHp = 99_999
      for (const [i, [x, z]] of [[0, 3.4], [1.2, 3], [-1.2, 3], [0.9, 0.8], [-0.9, 0.8]].entries()) {
        const enemy = createActor('e' + i, 'skeleton', { x, z })
        enemy.alert = true
        sim.actors.push(enemy)
      }
      let peak = 0, crowd = 0
      const trace: string[] = []
      for (let i = 0; i < 900; i++) {
        sim.step(new Map())
        const swinging = sim.actors.filter(a => a.kind !== 'human' && a.action === 'enemy').length
        peak = Math.max(peak, swinging)
        crowd += sim.actors.filter(a => a.kind !== 'human' && Math.hypot(a.x - player.x, a.z - player.z) < 1.25).length
        if (i % 90 === 0) trace.push(sim.actors.map(a => a.action[0]).join(''))
      }
      return { peak, crowd: crowd / 900, trace: trace.join('|') }
    } finally { setBalanceProfile(DEFAULT_BALANCE) }
  }
  const slotted = run('alpha11'), free = run('alpha10')
  assert.ok(slotted.peak <= 2, JSON.stringify(slotted))
  // Waiting enemies hold a flank ring instead of crowding the player.
  assert.ok(slotted.crowd < free.crowd, JSON.stringify({ slotted, free }))
  assert.equal(run('alpha11').trace, slotted.trace, 'deterministic')
})

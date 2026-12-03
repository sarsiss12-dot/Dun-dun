import assert from 'node:assert/strict'
import test from 'node:test'
import { newCharacter } from '../shared/rpg/save.js'
import { STAT_SOFT_CAP, STATS, statsFor } from '../shared/rpg/progression.js'
import { DEFAULT_LOOK } from '../shared/rpg/races.js'
import { configureCharacter } from '../shared/combat/character.js'
import { Simulation, createActor } from '../shared/combat/simulation.js'
import { validCheckpoint } from '../shared/combat/checkpoint.js'
import { applyPartyScale, reinforcements, BALANCE, DEFAULT_BALANCE, goldRule, partyBand, setBalanceProfile, setGoldRule } from '../shared/combat/tuning.js'
import { ENEMIES } from '../shared/combat/enemies.js'
import { DODGE, weaponRule } from '../shared/combat/rules.js'
import { dungeonLab } from '../shared/world/dungeon.js'
import { buy, buyPrice } from '../shared/rpg/economy.js'

const hero = (race: 'human'|'elf' = 'human', root: 'farmer'|'drifter'|'student' = 'drifter') =>
  newCharacter('c-'+race+root, 'p', 'Deneme', race, root, DEFAULT_LOOK)

test('every one of the six stats changes at least one real derived value from 5 to 6', () => {
  const c = hero()
  for (const stat of STATS) {
    const before = statsFor(c.stats, c.race, c.gear, c.skills)
    const after = statsFor({ ...c.stats, [stat]: 6 }, c.race, c.gear, c.skills)
    const changed = (Object.keys(before) as (keyof typeof before)[]).filter(key => before[key] !== after[key])
    assert.ok(changed.length > 0, stat + ' must change a derived value')
  }
})

test('Dexterity and Perception keep base characters unchanged and stop at the soft cap', () => {
  const c = hero()
  const base = statsFor(c.stats, c.race, c.gear)
  assert.equal(base.dodgeCost, DODGE.cost)
  assert.equal(base.rangedDamage, 1)
  assert.equal(base.trapWard, 0)
  assert.equal(base.senseRange, 0)
  const dex = statsFor({ ...c.stats, dexterity: 10 }, c.race, c.gear)
  assert.ok(dex.dodge > base.dodge && dex.dodgeCost < base.dodgeCost)
  const per = statsFor({ ...c.stats, perception: 10 }, c.race, c.gear)
  assert.ok(per.rangedDamage > 1 && per.trapWard > 0 && per.senseRange > 0)
  const atCap = statsFor({ ...c.stats, dexterity: STAT_SOFT_CAP, perception: STAT_SOFT_CAP }, c.race, c.gear)
  const over = statsFor({ ...c.stats, dexterity: STAT_SOFT_CAP + 1, perception: STAT_SOFT_CAP + 1 }, c.race, c.gear)
  for (const key of ['dodge','dodgeCost','rangedDamage','trapWard','senseRange'] as const) assert.equal(over[key], atCap[key], key)
  assert.ok(atCap.trapWard <= .3 && atCap.rangedDamage <= 1.2)
})

function dodgeTrial(dexterity: number) {
  const sim = new Simulation(undefined, false)
  const actor = sim.addPlayer('p', { x: 0, z: 2 })
  const c = hero('human', 'drifter')
  c.stats.dexterity = dexterity
  configureCharacter(actor, c)
  const start = { x: actor.x, z: actor.z, stamina: actor.stamina }
  sim.step(new Map([['p', { x: 1, z: 0, dodge: true }]]))
  for (let i = 0; i < DODGE.duration; i++) sim.step(new Map([['p', { x: 0, z: 0 }]]))
  return { distance: Math.hypot(actor.x - start.x, actor.z - start.z), spent: start.stamina - actor.stamina }
}

test('a Dexterity point moves a real dodge farther for less stamina in the simulation', () => {
  const base = dodgeTrial(5), trained = dodgeTrial(10)
  assert.ok(trained.distance > base.distance + .05, JSON.stringify({ base, trained }))
  assert.ok(trained.spent < base.spent, JSON.stringify({ base, trained }))
})

test('Perception reduces real trap damage on the same trap tick', () => {
  const lab = dungeonLab(31, { length: 'normal', biome: 'ash', traps: 2 })
  const trap = lab.dungeon!.entities.find(entity => entity.kind === 'trap' && entity.hazard === 'spikes')!
  const hit = (perception: number) => {
    const sim = new Simulation(undefined, false, false, lab)
    const actor = sim.addPlayer('p', { x: trap.x, z: trap.z, y: trap.y ?? 0 })
    const c = hero()
    c.stats.perception = perception
    configureCharacter(actor, c)
    const hp = actor.hp
    for (let i = 0; i < 400 && actor.hp === hp; i++) sim.step(new Map())
    return hp - actor.hp
  }
  const base = hit(5), keen = hit(15)
  assert.ok(base > 0)
  assert.ok(keen < base, base + ' vs ' + keen)
})

test('alpha9 profile reproduces the old boss formula and leaves regular enemies flat', () => {
  setBalanceProfile('alpha9')
  try {
    for (const players of [1, 2, 3, 4]) {
      const boss = createActor('b', 'guard', { x: 0, z: 0 })
      boss.role = 'rot-king'
      boss.hp = boss.maxHp = ENEMIES['rot-king'].hp
      const grunt = createActor('g', 'guard', { x: 0, z: 0 })
      applyPartyScale([boss, grunt], players)
      assert.equal(boss.maxHp, Math.round(ENEMIES['rot-king'].hp * (1 + (players - 1) * .16)))
      assert.equal(grunt.maxHp, 111)
      assert.equal(boss.damageScale, undefined)
    }
  } finally { setBalanceProfile(DEFAULT_BALANCE) }
})

test('alpha10 party scale is monotonic, skips players and summons and survives a checkpoint', () => {
  const profile = BALANCE.alpha10
  for (let i = 1; i < 4; i++) {
    assert.ok(profile.enemy[i].hp > profile.enemy[i - 1].hp && profile.boss[i].hp > profile.boss[i - 1].hp)
    assert.ok(profile.enemy[i].damage >= profile.enemy[i - 1].damage)
  }
  assert.equal(partyBand(0), 1)
  assert.equal(partyBand(9), 4)
  const sim = new Simulation(undefined, true, true, dungeonLab(23, { length: 'normal' }))
  const human = sim.addPlayer('p')
  const before = sim.actors.filter(actor => actor.kind !== 'human').map(actor => actor.maxHp)
  applyPartyScale(sim.actors, 4)
  assert.equal(human.maxHp, 116)
  sim.actors.filter(actor => actor.kind !== 'human').forEach((actor, i) => assert.ok(actor.maxHp > before[i]))
  const saved = sim.checkpoint()
  assert.ok(validCheckpoint(saved))
  const restored = new Simulation(undefined, true, true, dungeonLab(23, { length: 'normal' }))
  restored.addPlayer('p')
  assert.ok(restored.restore(saved))
  assert.deepEqual(restored.actors.map(actor => [actor.maxHp, actor.damageScale]), sim.actors.map(actor => [actor.maxHp, actor.damageScale]))
})

test('scaled enemy damage applies to real melee hits', () => {
  const strike = (scale?: number) => {
    const sim = new Simulation(undefined, false)
    const player = sim.addPlayer('p', { x: 0, z: 2 })
    const enemy = createActor('e', 'guard', { x: 0, z: 3.2 })
    enemy.yaw = Math.PI
    enemy.alert = true
    if (scale) enemy.damageScale = scale
    sim.actors.push(enemy)
    const hp = player.hp
    for (let i = 0; i < 200 && player.hp === hp; i++) sim.step(new Map())
    return hp - player.hp
  }
  const flat = strike(), reduced = strike(.86)
  assert.ok(flat > 0 && reduced > 0 && reduced < flat, flat + ' vs ' + reduced)
})

test('alpha10 profile keeps first-pickup gold unless an experiment switches it, and split keeps the total', () => {
  setBalanceProfile('alpha10')
  assert.equal(goldRule(), 'first-pickup')
  setGoldRule('party-split')
  try {
    const sim = new Simulation(undefined, false)
    const a = sim.addPlayer('a', { x: 0, z: 2 }), b = sim.addPlayer('b', { x: 1.5, z: 2 }), c = sim.addPlayer('c', { x: 3, z: 2 })
    sim.drops.push({ id: -1, x: 0, z: 2.4, amount: 13 })
    sim.step(new Map([['a', { x: 0, z: 0, interact: true }]]))
    assert.equal(a.gold + b.gold + c.gold, 13)
    assert.deepEqual([b.gold, c.gold], [4, 4])
  } finally { setGoldRule(undefined); setBalanceProfile(DEFAULT_BALANCE) }
})

test('party reinforcements are deterministic, leave solo and duo untouched and survive a room restore', () => {
  const lab = dungeonLab(91, { length: 'normal', floors: 2, biome: 'rot' })
  assert.deepEqual(reinforcements(lab, 1), [])
  assert.deepEqual(reinforcements(lab, 2), [])
  const four = reinforcements(lab, 4), three = reinforcements(lab, 3)
  assert.ok(four.length >= three.length && three.length > 0)
  assert.ok(four.every(point => !['archer','mage','warlock'].includes(point.role ?? '')))
  assert.deepEqual(reinforcements(lab, 4), four)
  const checksum = lab.dungeon!.checksum
  const sim = new Simulation(undefined, true, true, lab, true)
  sim.reinforce(four)
  for (const id of ['a','b','c','d']) sim.addPlayer(id)
  applyPartyScale(sim.actors, 4)
  sim.step(new Map())
  const saved = sim.checkpoint()
  const again = new Simulation(undefined, true, true, dungeonLab(91, { length: 'normal', floors: 2, biome: 'rot' }), true)
  for (const id of ['a','b','c','d']) again.addPlayer(id)
  assert.ok(again.restore(saved))
  assert.deepEqual(again.actors.map(actor => actor.id), sim.actors.map(actor => actor.id))
  assert.equal(again.lab.dungeon!.checksum, checksum)
  // A journal written before reinforcements existed still restores unchanged.
  const legacy = new Simulation(undefined, true, true, dungeonLab(91, { length: 'normal', floors: 2, biome: 'rot' }), true)
  for (const id of ['a','b']) legacy.addPlayer(id)
  const old = legacy.checkpoint()
  const reload = new Simulation(undefined, true, true, dungeonLab(91, { length: 'normal', floors: 2, biome: 'rot' }), true)
  for (const id of ['a','b']) reload.addPlayer(id)
  assert.ok(reload.restore(old))
})

test('root weapon overrides follow the active profile and leave alpha9 untouched', () => {
  assert.equal(weaponRule('light', 'drifter').damage, 18)
  setBalanceProfile('alpha9')
  try {
    assert.equal(weaponRule('light', 'drifter').damage, 15)
    assert.equal(weaponRule('heavy', 'farmer').damage, 32)
  } finally { setBalanceProfile(DEFAULT_BALANCE) }
  assert.equal(weaponRule('heavy', 'farmer').damage, 32)
})

test('party boss armor keeps a committed swing through a flinch but not through a posture break', () => {
  const swing = (profile: 'alpha9' | 'alpha10', players: number, posture: number) => {
    setBalanceProfile(profile)
    try {
      const sim = new Simulation(undefined, false)
      const player = sim.addPlayer('p', { x: 0, z: 2 })
      const boss = createActor('b', 'guard', { x: 0, z: 3.4 })
      boss.role = 'boss'
      boss.hp = boss.maxHp = 242
      sim.actors.push(boss)
      applyPartyScale(sim.actors, players)
      boss.action = 'enemy'
      boss.elapsed = 5
      boss.posture = posture
      ;(sim as unknown as { harm: (a: typeof player, t: typeof boss, d: number, p: number, r: string) => void }).harm(player, boss, 10, 5, 'torso')
      return boss.action
    } finally { setBalanceProfile(DEFAULT_BALANCE) }
  }
  assert.equal(swing('alpha9', 4, 0), 'hit')
  assert.equal(swing('alpha10', 1, 0), 'hit')
  assert.equal(swing('alpha10', 2, 0), 'enemy')
  assert.equal(swing('alpha10', 4, 52), 'stagger')
})

test('the first bag price follows the balance profile and the merchant charges it', () => {
  assert.equal(buyPrice('pack10'), 320)
  const c = hero()
  c.gold = 319
  assert.equal(buy(c, 'pack10', 'bag-a', 0), false)
  c.gold = 320
  assert.ok(buy(c, 'pack10', 'bag-a', 0))
  assert.equal(c.gold, 0)
  setBalanceProfile('alpha9')
  try { assert.equal(buyPrice('pack10'), 400) } finally { setBalanceProfile(DEFAULT_BALANCE) }
  assert.equal(buyPrice('pack14'), 1200)
})

test('the Endurance posture value shown in training is the real stagger threshold', () => {
  const stagger = (endurance: number) => {
    const sim = new Simulation(undefined, false)
    const player = sim.addPlayer('p', { x: 0, z: 2 })
    const c = hero()
    c.stats.endurance = endurance
    configureCharacter(player, c)
    const enemy = createActor('e', 'guard', { x: 0, z: 3 })
    sim.actors.push(enemy)
    player.posture = 56
    ;(sim as unknown as { harm: (a: typeof enemy, t: typeof player, d: number, p: number, r: string) => void }).harm(enemy, player, 1, 1, 'torso')
    return player.action
  }
  assert.equal(statsFor(hero().stats, 'human', {}).posture, 55)
  assert.equal(stagger(5), 'stagger')
  assert.equal(stagger(10), 'hit')
})

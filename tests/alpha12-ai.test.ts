// Alpha.12 AI-001: threat table, hysteresis, split support threat, summons, ranged back line and last-seen search.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Simulation, createActor, type Actor } from '../shared/combat/simulation.js'
import type { Region } from '../shared/characters/body.js'
import { validCheckpoint } from '../shared/combat/checkpoint.js'
import { ENEMIES, type EnemyRole } from '../shared/combat/enemies.js'
import { THREAT, ThreatTable } from '../shared/combat/threat.js'
import { DEFAULT_BALANCE, setBalanceProfile } from '../shared/combat/tuning.js'
import { dungeonLab } from '../shared/world/dungeon.js'

type Internals = {
  harm(actor: Actor, target: Actor, damage: number, posture: number, region: Region): number
  releaseSupport(actor: Actor, ability: { kind: 'heal' | 'protect'; reach: number; power: number; area?: boolean; duration?: number }): void
  focuses: Map<string, { id: string; until: number }>
}
const inner = (sim: Simulation) => sim as unknown as Internals
const harm = (sim: Simulation, actor: Actor, target: Actor, damage: number) => inner(sim).harm(actor, target, damage, 0, 'torso')
const focus = (sim: Simulation, enemy: Actor) => inner(sim).focuses.get(enemy.id)?.id
function enemy(sim: Simulation, id: string, role: EnemyRole | undefined, x: number, z: number) {
  const actor = createActor(id, role ? 'guard' : 'skeleton', { x, z })
  actor.role = role
  if (role) actor.hp = actor.maxHp = ENEMIES[role].hp
  actor.alert = true
  sim.actors.push(actor)
  return actor
}
function tough(actor: Actor) { actor.hp = actor.maxHp = 99_999; return actor }
function healerOf(actor: Actor) { actor.rpg = { ...(actor.rpg ?? {}), passive: undefined, gift: undefined } as Actor['rpg']; return actor }

test('threat table: capped, decays, deterministic top, split support never multiplies, forget removes everywhere', () => {
  const table = new ThreatTable()
  table.add('e1', 'b', 30); table.add('e1', 'a', 30)
  assert.equal(table.top('e1'), 'a', 'ties break by id')
  table.add('e1', 'a', 10_000)
  assert.equal(table.value('e1', 'a'), THREAT.cap)
  table.spread(['e1', 'e2', 'e3'], 'h', 30)
  assert.equal(table.value('e1', 'h') + table.value('e2', 'h') + table.value('e3', 'h'), 30)
  for (let tick = 1; tick <= 600; tick++) table.tick(tick)
  assert.ok(table.value('e1', 'a') < THREAT.cap * .4 && table.value('e1', 'a') > 0, 'decays: ' + table.value('e1', 'a'))
  table.forget('a')
  assert.equal(table.value('e1', 'a'), 0)
  assert.ok(table.metres('e1', 'b') <= THREAT.maxMetres)
})

test('a tank that deals damage pulls brutes off the nearer healer, and split heal threat does not mob the healer', () => {
  const sim = new Simulation(undefined, false)
  const healer = healerOf(tough(sim.addPlayer('h', { x: 0, z: 1.6 })))
  const tank = tough(sim.addPlayer('t', { x: 2.4, z: 2.2 }))
  const brutes = [[-.4, 3.6], [.3, 3.8], [-1.2, 3.4]].map(([x, z], i) => tough(enemy(sim, 'e' + i, 'brute', x, z)))
  for (let i = 0; i < 5; i++) sim.step(new Map())
  assert.ok(brutes.every(brute => focus(sim, brute) === 'h'), 'nearest first')
  for (const brute of brutes) { harm(sim, tank, brute, 35); harm(sim, tank, brute, 35) }
  for (let i = 0; i < 3; i++) sim.step(new Map())
  assert.ok(brutes.every(brute => focus(sim, brute) === 't'), 'real damage threat moves the brutes to the tank')
  let switches = 0, last = brutes.map(brute => focus(sim, brute)).join()
  for (let i = 0; i < 360; i++) {
    if (i % 30 === 0) { tank.hp = tank.maxHp - 60; inner(sim).releaseSupport(healer, { kind: 'heal', reach: 8, power: 30 }) }
    if (i % 60 === 0) for (const brute of brutes) harm(sim, tank, brute, 10)
    sim.step(new Map())
    const now = brutes.map(brute => focus(sim, brute)).join()
    if (now !== last) { switches++; last = now }
  }
  assert.ok(brutes.every(brute => focus(sim, brute) === 't'), 'heal threat is split between the engaged enemies: ' + last)
  assert.equal(switches, 0, 'no target flapping')
  const healThreat = brutes.reduce((sum, brute) => sum + sim.threat.value(brute.id, 'h'), 0)
  assert.ok(healThreat > 0, 'effective heals still create some threat')
})

test('overheal and walking create no threat; the policy is gated by the balance profile', () => {
  const sim = new Simulation(undefined, false)
  const healer = healerOf(tough(sim.addPlayer('h', { x: 0, z: 2 })))
  tough(sim.addPlayer('t', { x: 1, z: 2 }))
  enemy(sim, 'e', 'brute', 0, 4.2)
  for (let i = 0; i < 40; i++) sim.step(new Map([['t', { x: i % 2 ? .4 : -.4, z: 0 }]]))
  inner(sim).releaseSupport(healer, { kind: 'heal', reach: 8, power: 30, area: true })
  assert.equal(sim.threat.size, 0)
  setBalanceProfile('alpha11')
  try {
    const old = new Simulation(undefined, false)
    const p = tough(old.addPlayer('p', { x: 0, z: 2 }))
    const e = enemy(old, 'e', 'brute', 0, 4.2)
    harm(old, p, e, 30)
    assert.equal(old.threat.size, 0, 'alpha11 and older profiles keep the old targeting exactly')
  } finally { setBalanceProfile(DEFAULT_BALANCE) }
})

test('summon damage keeps most threat on the summon and a share on its owner; enemies may target the summon', () => {
  const sim = new Simulation(undefined, false)
  const owner = tough(sim.addPlayer('o', { x: -3, z: 0 }))
  const hound = createActor('summon-1', 'guard', { x: 0, z: 2.4 })
  hound.role = 'venomkin'; hound.summon = { kind: 'hound', owner: 'o', expires: 99_999 }
  tough(hound)
  sim.actors.push(hound)
  const brute = tough(enemy(sim, 'e', 'brute', 0, 4))
  harm(sim, hound, brute, 40)
  assert.equal(sim.threat.value('e', 'summon-1'), 40 * (1 - THREAT.ownerShare))
  assert.equal(sim.threat.value('e', 'o'), 40 * THREAT.ownerShare)
  for (let i = 0; i < 4; i++) sim.step(new Map())
  assert.equal(focus(sim, brute), 'summon-1')
  void owner
})

test('threat is journaled: checkpoint round trip, old journal without it, forged values rejected', () => {
  const sim = new Simulation(undefined, false)
  const p = tough(sim.addPlayer('p', { x: 0, z: 2 }))
  const e = tough(enemy(sim, 'e', 'brute', 0, 4))
  harm(sim, p, e, 25)
  const saved = sim.checkpoint()
  assert.ok(validCheckpoint(saved))
  assert.deepEqual(saved.threat, [['e', [['p', 25]]]])
  const copy = new Simulation(undefined, false)
  copy.addPlayer('p')
  enemy(copy, 'e', 'brute', 0, 4)
  assert.ok(copy.restore(saved))
  assert.equal(copy.threat.value('e', 'p'), 25)
  const old = structuredClone(saved); delete old.threat
  assert.ok(copy.restore(old))
  assert.equal(copy.threat.size, 0)
  assert.ok(!validCheckpoint({ ...saved, threat: [['e', [['p', 1e9]]]] }))
  assert.ok(!validCheckpoint({ ...saved, threat: [['e', [['p', -1]]]] }))
  assert.ok(!validCheckpoint({ ...saved, threat: [['bad id!', []]] }))
})

test('ranged back line: an archer steps back from a chasing player in bounded windows, never through a wall', () => {
  const run = (profile: 'alpha11' | 'alpha12') => {
    setBalanceProfile(profile)
    try {
      const sim = new Simulation(undefined, false)
      const player = tough(sim.addPlayer('p', { x: 0, z: 1.5 }))
      const archer = tough(enemy(sim, 'a', 'archer', 0, 2.8))
      let retreating = 0, minGap = Infinity, inside = 0
      const walls = (sim as unknown as { walls: { x: number; z: number; w: number; d: number }[] }).walls
      for (let i = 0; i < 900; i++) {
        const dx = archer.x - player.x, dz = archer.z - player.z, gap = Math.hypot(dx, dz)
        const before = gap
        sim.step(new Map([['p', { x: dx / gap * .8, z: dz / gap * .8 }]]))
        const after = Math.hypot(archer.x - player.x, archer.z - player.z)
        if (archer.speed > .05 && after > before) retreating++
        minGap = Math.min(minGap, after)
        if (walls.some(w => Math.abs(archer.x - w.x) < w.w / 2 - .05 && Math.abs(archer.z - w.z) < w.d / 2 - .05)) inside++
      }
      return { retreating, minGap, inside, shots: sim.projectiles.length, hp: player.maxHp - player.hp }
    } finally { setBalanceProfile(DEFAULT_BALANCE) }
  }
  const line = run('alpha12'), old = run('alpha11')
  assert.equal(line.inside, 0, 'never inside a wall')
  assert.ok(line.retreating > 0, JSON.stringify(line))
  assert.ok(line.retreating < 900 * .5, 'no endless kiting: ' + JSON.stringify(line))
  assert.deepEqual(run('alpha12'), line, 'deterministic')
  void old
})

test('last-seen search: an enemy that loses its target walks to the last point, checks two nearby spots, then gives up', () => {
  const sim = new Simulation(undefined, false, false, dungeonLab(23, { length: 'normal' }))
  const player = tough(sim.addPlayer('p', { x: 0, z: 2.7 }))
  const brute = tough(enemy(sim, 'e', 'brute', 2.2, 2.7))
  for (let i = 0; i < 10; i++) sim.step(new Map())
  assert.equal(focus(sim, brute), 'p')
  // The target leaves (disconnect): only the last seen point remains.
  sim.actors.splice(sim.actors.indexOf(player), 1)
  const seen = new Set<number>()
  let gaveUp = -1
  for (let i = 0; i < 1500; i++) {
    sim.step(new Map())
    const lost = sim.checkpoint().lostSight?.find(([id]) => id === 'e')?.[1]
    if (lost?.searched) seen.add(lost.searched)
    if (!brute.alert) { gaveUp = i; break }
  }
  assert.deepEqual([...seen].sort(), [1, 2], 'two search probes')
  assert.ok(gaveUp > 0 && gaveUp < 600, 'search ends: ' + gaveUp)
  assert.ok(Math.hypot(brute.x - 2.2, brute.z - 2.7) > 1.5, 'it really moved to search')
})

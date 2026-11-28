import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation, createActor, type Command } from '../shared/combat/simulation.js'
import { ATTACKS, DODGE, PARRY, STAMINA_DELAY } from '../shared/combat/rules.js'
import { clipSegment } from '../shared/world/collision.js'
import { generateLab } from '../shared/world/lab.js'
import { FixedClock } from '../shared/world/timestep.js'
import { Room } from '../server/sessions/room.js'
import { decode } from '../shared/protocol/messages.js'

function advance(sim: Simulation, count: number, command?: Command) {
  for (let i = 0; i < count; i++) sim.step(command ? new Map([['local', command]]) : new Map())
}
const light = { attack: 'light', x: 0, z: 0, targetYaw: Math.PI } as const

test('lab seed determinism', () => {
  assert.deepEqual(generateLab(18), generateLab(18))
  assert.notDeepEqual(generateLab(18).props, generateLab(19).props)
})
test('stamina spend and delayed recovery', () => {
  const sim = new Simulation(13, false), actor = sim.addPlayer('local')
  advance(sim, 1, light)
  assert.equal(actor.stamina, 100 - ATTACKS.light.cost)
  advance(sim, STAMINA_DELAY - 1)
  assert.equal(actor.stamina, 81)
  advance(sim, 1)
  assert.ok(actor.stamina > 81)
  advance(sim, 110)
  assert.equal(actor.stamina, 100)
})
test('windup, active sweep, one hit per target and recovery', () => {
  const sim = new Simulation(13, false)
  const player = sim.addPlayer('local', { x: 2, z: 0 })
  const enemy = createActor('target', 'skeleton', { x: 2, z: -1.16 })
  enemy.action = 'hit'; enemy.elapsed = -500
  sim.actors.push(enemy)
  advance(sim, 1, light)
  advance(sim, ATTACKS.light.windup - 1)
  assert.equal(enemy.hp, enemy.maxHp)
  advance(sim, ATTACKS.light.active + 4)
  assert.equal(enemy.hp, enemy.maxHp - ATTACKS.light.damage)
  advance(sim, ATTACKS.light.recovery - 4)
  assert.equal(player.elapsed, ATTACKS.light.windup + ATTACKS.light.active + ATTACKS.light.recovery - 1)
  assert.equal(player.action, 'light')
  advance(sim, 1)
  assert.equal(player.action, 'idle')
})
test('rapid inputs cannot restart a swing or spend unavailable stamina', () => {
  const sim = new Simulation(37, false), player = sim.addPlayer('local', { x: 2, z: 0 })
  advance(sim, 15, light)
  assert.equal(player.elapsed, 14)
  assert.equal(player.stamina, 81)
  advance(sim, 540, light)
  assert.ok(player.stamina >= 0 && player.stamina < 20)
})
function incoming(elapsed: number, reaction: 'dodge' | 'parry', yaw: number) {
  const sim = new Simulation(13, false), player = sim.addPlayer('local', { x: 2, z: 0 })
  const enemy = createActor('target', 'skeleton', { x: 2, z: 1.08 })
  player.action = reaction
  player.yaw = yaw
  player.elapsed = elapsed - 1
  enemy.action = 'enemy'
  enemy.yaw = enemy.attackYaw = Math.PI
  enemy.elapsed = ATTACKS.enemy.windup + 4
  sim.actors.push(enemy)
  advance(sim, 1)
  return { player, enemy }
}
test('dodge iframe lower and exclusive upper boundary', () => {
  for (const tick of [DODGE.safeStart, DODGE.safeEnd - 1]) {
    const { player } = incoming(tick, 'dodge', 0)
    assert.equal(player.hp, player.maxHp)
  }
  for (const tick of [DODGE.safeStart - 1, DODGE.safeEnd]) {
    const { player } = incoming(tick, 'dodge', 0)
    assert.ok(player.hp < player.maxHp)
  }
})
test('frontal parry staggers attacker', () => {
  const { player, enemy } = incoming(PARRY.start, 'parry', 0)
  assert.equal(player.hp, player.maxHp)
  assert.equal(enemy.action, 'stagger')
})
test('render pacing produces the same six seconds of simulation', () => {
  function run(fps: number) {
    const clock = new FixedClock(), sim = new Simulation(), actor = sim.addPlayer('local')
    for (let frame = 0; frame < fps * 6; frame++) clock.advance(1 / fps, () => {
      advance(sim, 1, { x: 0, z: -.6, attack: sim.tick % 60 === 0 ? 'light' : undefined })
    })
    return { tick: sim.tick, position: [actor.x, actor.z], stamina: actor.stamina, hp: sim.actors.map(a => a.hp), drops: sim.drops }
  }
  assert.deepEqual(run(30), run(60))
  assert.deepEqual(run(30), run(144))
})
test('breakable reward is spawned and collected once', () => {
  const sim = new Simulation(124, false)
  const prop = sim.lab.props[0]
  const player = sim.addPlayer('local', { x: prop.x, z: prop.z + .96 })
  advance(sim, 170, light)
  assert.equal(sim.broken.size, 1)
  assert.equal(sim.drops.length, 1)
  const reward = sim.drops[0].amount
  advance(sim, 10, { x: 0, z: 0, interact: true })
  assert.equal(player.gold, reward)
  assert.equal(sim.drops.length, 0)
})
test('camera segment hits a wall but ignores objects below its ray', () => {
  const wall = { x: 0, z: 2, height: 4, depth: 1, width: 3 }
  const start = { x: 0, z: 0, y: 1.4 }, end = { x: 0, z: 4, y: 2 }
  assert.ok(clipSegment(start, end, [wall]) < .4)
  assert.equal(clipSegment(start, end, [{ ...wall, height: .55 }]), 1)
})
test('room discards duplicate commands and times out stale movement', () => {
  const room = new Room()
  room.add('first'); room.add('second')
  room.input('first', { type: 'input', sequence: 2, x: 0, z: -1 })
  room.input('first', { type: 'input', sequence: 1, x: 0, z: 1 })
  Array.from({ length: 23 }, () => room.step())
  const [first, second] = room.peers()
  assert.ok(first.z < second.z)
  assert.equal(first.ack, 2)
  room.step()
  assert.equal(room.peers()[0].z, first.z)
  assert.equal(decode('{"type":"move","sequence":2,"x":1e400,"z":0}'), undefined)
})

test('free look cannot supply combat facing and a swing keeps its initial heading', () => {
  const sim = new Simulation(1, false)
  const player = sim.addPlayer('local', { x: 1, z: 2 })
  const forward = createActor('front', 'skeleton', { x: 1, z: .71 })
  const behind = createActor('rear', 'skeleton', { x: 1, z: 3.29 })
  for (const enemy of [forward, behind]) {
    enemy.action = 'stagger'; enemy.elapsed = -100
    sim.actors.push(enemy)
  }
  advance(sim, 1, { x: 0, z: 0, attack: 'heavy' })
  advance(sim, ATTACKS.heavy.windup + ATTACKS.heavy.active, { x: 0, z: 1, targetYaw: 0 })
  assert.equal(player.attackYaw, Math.PI)
  assert.equal(player.yaw, Math.PI)
  assert.equal(forward.hp, forward.maxHp - ATTACKS.heavy.damage)
  assert.equal(behind.hp, behind.maxHp)
})

test('lock facing overrides strafe heading, dodge follows movement or retreats from facing', () => {
  const sim = new Simulation(1, false)
  const player = sim.addPlayer('local', { x: 1, z: 2 })
  advance(sim, 5, { x: 1, z: 0, targetYaw: 0 })
  assert.equal(player.yaw, 0)
  assert.equal(player.gait, 'strafe')
  const start = { x: player.x, z: player.z }
  advance(sim, 5, { x: 1, z: 0, targetYaw: 0, dodge: true })
  assert.ok(player.x > start.x)
  assert.equal(player.z, start.z)
  advance(sim, DODGE.duration)
  const before = player.z
  advance(sim, 6, { x: 0, z: 0, dodge: true })
  assert.ok(player.z < before)
})

test('lock sends a sweep toward its target while sideways movement keeps travel independent', () => {
  const sim = new Simulation(1, false)
  const player = sim.addPlayer('local', { x: 1, z: 2 })
  const target = createActor('target', 'skeleton', { x: 2.35, z: 2 })
  target.action = 'stagger'; target.elapsed = -100
  sim.actors.push(target)
  advance(sim, 1, { x: 0, z: -1, attack: 'light', targetYaw: Math.PI / 2 })
  advance(sim, ATTACKS.light.windup + ATTACKS.light.active)
  assert.equal(player.attackYaw, Math.PI / 2)
  assert.equal(target.hp, target.maxHp - ATTACKS.light.damage)
})

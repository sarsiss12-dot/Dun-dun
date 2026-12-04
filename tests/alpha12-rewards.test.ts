// Alpha.12 P0: the user approved option D (contribution gold + contribution kill XP) as the shipped default.
// These tests use the production default profile with no experiment override.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Room } from '../server/sessions/room.js'
import { Simulation, createActor, type Actor } from '../shared/combat/simulation.js'
import type { Region } from '../shared/characters/body.js'
import { validCheckpoint } from '../shared/combat/checkpoint.js'
import { BALANCE, DEFAULT_BALANCE, goldRule, LEGACY_REWARDS, rewardPolicy, setBalanceProfile, setGoldRule, setXpRule, xpRule } from '../shared/combat/tuning.js'
import { goldMessage, goldSplit } from '../client/ui/gold-share.js'

type Harm = { harm(actor: Actor, target: Actor, damage: number, posture: number, region: Region): number }
const harm = (sim: Simulation, actor: Actor, target: Actor, damage: number) => (sim as unknown as Harm).harm(actor, target, damage, 0, 'torso')
function party(names: string[]) {
  const sim = new Simulation(undefined, false)
  const players = names.map((id, i) => sim.addPlayer(id, { x: i, z: 2 }))
  const enemy = createActor('e', 'guard', { x: 0, z: 5 })
  enemy.hp = enemy.maxHp = 500
  sim.actors.push(enemy)
  return { sim, players, enemy }
}
const pick = (sim: Simulation, id: string, amount: number, at: { x: number; z: number }) => {
  sim.drops.push({ id: -1 - sim.drops.length, x: at.x, z: at.z + .3, amount })
  sim.step(new Map([[id, { x: 0, z: 0, interact: true }]]))
}

test('option D is the production default: profile alpha12, contribution gold and XP, no env override', () => {
  assert.equal(DEFAULT_BALANCE, 'alpha12')
  assert.deepEqual(BALANCE.alpha12.rewards, { gold: 'contribution', xp: 'contribution' })
  assert.equal(goldRule(), 'contribution')
  assert.equal(xpRule(), 'contribution')
  assert.deepEqual(new Simulation(undefined, false).rewards, { gold: 'contribution', xp: 'contribution' })
  // Older profiles keep their rules for rollback/A-B only.
  setBalanceProfile('alpha11')
  try { assert.deepEqual(rewardPolicy(), LEGACY_REWARDS) } finally { setBalanceProfile(DEFAULT_BALANCE) }
})

test('finder and real contributors split coins evenly, remainder to the finder, total conserved, event carries the split', () => {
  const { sim, players: [a, b, c, d], enemy } = party(['a', 'b', 'c', 'd'])
  harm(sim, b, enemy, 4)
  harm(sim, c, enemy, 4)
  pick(sim, 'a', 20, a)
  assert.deepEqual([a.gold, b.gold, c.gold, d.gold], [8, 6, 6, 0])
  const loot = sim.events.find(event => event.type === 'loot')!
  assert.deepEqual(loot.shares, [['a', 8], ['b', 6], ['c', 6]])
  assert.equal(loot.amount, 20)
})

test('solo is unaffected and a lone finder keeps everything', () => {
  const { sim, players: [a] } = party(['a'])
  pick(sim, 'a', 13, a)
  assert.equal(a.gold, 13)
  const { sim: duo, players: [x, y] } = party(['x', 'y'])
  pick(duo, 'x', 13, x)
  assert.deepEqual([x.gold, y.gold], [13, 0])
})

test('walking, standing nearby and spamming attacks at air are not contributions; expired contribution is gone', () => {
  const { sim, players: [a, b, c], enemy } = party(['a', 'b', 'c'])
  // b swings at nothing for a while next to the finder.
  for (let i = 0; i < 40; i++) sim.step(new Map([['b', { x: i % 2 ? .3 : -.3, z: 0, attack: i % 10 === 0 ? 'light' : undefined }]]))
  assert.deepEqual(sim.contributors(a), ['a'])
  harm(sim, c, enemy, 3)
  for (let i = 0; i < 1201; i++) sim.step(new Map())
  assert.deepEqual(sim.contributors(a), ['a'], 'contribution older than 20 s does not count')
  void b
})

test('summon damage credits its owner exactly once', () => {
  const { sim, players: [a, b], enemy } = party(['a', 'b'])
  const hound = createActor('summon-1', 'guard', { x: 1, z: 3 })
  hound.role = 'venomkin'; hound.summon = { kind: 'hound', owner: 'b', expires: 9999 }
  sim.actors.push(hound)
  harm(sim, hound, enemy, 5)
  assert.deepEqual(sim.contributors(a), ['a', 'b'])
  pick(sim, 'a', 9, a)
  assert.deepEqual([a.gold, b.gold, hound.gold], [5, 4, 0])
})

test('the policy is journaled with the run: an old journal keeps first pickup, a new one keeps D after a profile change', () => {
  const { sim, players: [, b], enemy } = party(['a', 'b'])
  harm(sim, b, enemy, 4)
  const saved = sim.checkpoint()
  assert.deepEqual(saved.rewards, { gold: 'contribution', xp: 'contribution' })
  assert.ok(validCheckpoint(saved))
  // An Alpha.11 journal (no recorded policy) restores under the rule it started with.
  const legacy = structuredClone(saved); delete legacy.rewards
  const old = new Simulation(undefined, false)
  for (const id of ['a', 'b']) old.addPlayer(id)
  old.actors.push(createActor('e', 'guard', { x: 0, z: 5 }))
  assert.ok(old.restore(legacy))
  assert.deepEqual(old.rewards, LEGACY_REWARDS)
  const oa = old.actors.find(x => x.id === 'a')!, ob = old.actors.find(x => x.id === 'b')!
  pick(old, 'a', 10, oa)
  assert.deepEqual([oa.gold, ob.gold], [10, 0])
  // A D journal keeps D even if the server profile were rolled back mid-run.
  setBalanceProfile('alpha10')
  try {
    const again = new Simulation(undefined, false)
    for (const id of ['a', 'b']) again.addPlayer(id)
    again.actors.push(createActor('e', 'guard', { x: 0, z: 5 }))
    assert.ok(again.restore(saved))
    assert.deepEqual(again.rewards, { gold: 'contribution', xp: 'contribution' })
    const ga = again.actors.find(x => x.id === 'a')!, gb = again.actors.find(x => x.id === 'b')!
    pick(again, 'a', 10, ga)
    assert.deepEqual([ga.gold, gb.gold], [5, 5])
  } finally { setBalanceProfile(DEFAULT_BALANCE) }
  // A forged policy is rejected.
  assert.ok(!validCheckpoint({ ...saved, rewards: { gold: 'everything-to-me', xp: 'contribution' } as never }))
  assert.ok(!validCheckpoint({ ...saved, rewards: { gold: 'contribution', xp: 'contribution', bonus: 1 } as never }))
})

test('real room with the default config: kill XP splits between killer and contributors, totals are conserved', () => {
  setGoldRule(undefined); setXpRule(undefined)
  const room = new Room(true, true)
  for (const id of ['p', 'q', 'r']) room.add(id, 'Gezgin ' + id, 'farmer')
  const sim = room.simulation
  assert.deepEqual(sim.rewards, { gold: 'contribution', xp: 'contribution' })
  const [p, q, r] = ['p', 'q', 'r'].map(id => sim.actors.find(a => a.id === id)!)
  const enemy = sim.actors.find(a => a.id === 'bone-0')!
  r.x = 9; r.z = 9
  p.x = 0; p.z = 4; enemy.x = 0; enemy.z = 2.8; enemy.cooldown = 400; q.x = 1.5; q.z = 4
  const repo = (room as unknown as { repository: { load(id: string): { xp: number } | undefined } }).repository
  const members = (room as unknown as { members: Map<string, { identity: { characterId: string } }> }).members
  const xp = (id: string) => repo.load(members.get(id)!.identity.characterId)?.xp ?? 0
  const before = ['p', 'q', 'r'].map(xp)
  harm(sim, q, enemy, 2)
  enemy.hp = 8
  // The killing blow is a real authoritative swing from p.
  room.input('p', { type: 'input', sequence: 1, epoch: 0, x: 0, z: 0, facingYaw: Math.PI, attack: 'heavy' })
  for (let i = 0; i < 50 && enemy.hp > 0; i++) room.step()
  for (let i = 0; i < 3; i++) room.step()
  assert.equal(enemy.hp, 0)
  const gained = ['p', 'q', 'r'].map((id, i) => xp(id) - before[i])
  const total = gained.reduce((sum, value) => sum + value, 0)
  assert.ok(total > 0, 'kill XP was awarded')
  assert.equal(gained[2], 0, 'r never contributed')
  assert.ok(gained[0] >= gained[1] && gained[1] > 0, JSON.stringify(gained))
  assert.ok(gained[0] - gained[1] <= 1, 'equal split, remainder to the killer')
})

test('gold notifications: total, own share, people, and the honest no-share reason', () => {
  const event = { amount: 20, source: 'a', shares: [['a', 8], ['b', 6], ['c', 6]] as [string, number][] }
  assert.deepEqual(goldSplit(event, 'b'), { found: 20, mine: 6, people: ['a', 'b', 'c'], legacy: false })
  assert.equal(goldMessage(20, 6, 3, 1, 40), '20 altın bulundu · payın +6 (3 kişi) · seferde 40')
  assert.match(goldMessage(20, 0, 3, 1, 0), /pay yok: son 20 sn/)
  assert.match(goldMessage(30, 9, 2, 3, 9), /^3 keseden 30 altın bulundu/)
  const legacy = goldSplit({ amount: 10, source: 'a' }, 'b')
  assert.equal(legacy.legacy, true)
  assert.match(goldMessage(10, 0, 1, 1, 0, true), /eski kuralla/)
})

test('healing counts only when it really raises another player: self-heal and overheal do not', () => {
  type Support = { releaseSupport(actor: Actor, ability: { kind: 'heal'; reach: number; power: number; area?: boolean }): void }
  const { sim, players: [a, healer, hurt] } = party(['a', 'h', 'x'])
  healer.rpg = { ...(healer.rpg ?? {}), passive: undefined, gift: undefined } as Actor['rpg']
  const cast = (area = false) => (sim as unknown as Support).releaseSupport(healer, { kind: 'heal', reach: 6, power: 20, area })
  // Everyone at full health: an overheal is not a contribution.
  cast(true)
  assert.deepEqual(sim.contributors(a), ['a'])
  // Only the healer is hurt: a self-heal is not a contribution.
  healer.hp = healer.maxHp - 30
  cast()
  assert.deepEqual(sim.contributors(a), ['a'])
  // A real heal on another player counts.
  hurt.hp = hurt.maxHp - 30
  cast()
  assert.deepEqual(sim.contributors(a), ['a', 'h'])
})

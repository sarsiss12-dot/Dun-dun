// Alpha.12 boss depth attacks: raw event log and a small targeted comparison per boss and tier.
// A scripted player either ignores omens or reacts to them (dodge sideways for the crack/pool, hit the priest
// during the seal). Same seeds, 1 player, fixed gear. Bot behaviour, not human success. npm run build first.
import { writeFile } from 'node:fs/promises'
import { Simulation, createActor } from '../dist/server/shared/combat/simulation.js'
import { BOSS_SPECIAL, ENEMIES, enemyAttackName } from '../dist/server/shared/combat/enemies.js'
import { applyDepthScale } from '../dist/server/shared/combat/tuning.js'

function run(role, depth, react, seed) {
  const sim = new Simulation(seed, false)
  const p = sim.addPlayer('p', { x: 0, z: 1.6 })
  p.hp = p.maxHp = 2000
  const boss = createActor('boss', 'guard', { x: 0, z: 4 })
  boss.role = role; boss.hp = boss.maxHp = ENEMIES[role].hp * 30; boss.alert = true
  sim.actors.push(boss)
  applyDepthScale([boss], depth)
  const log = []
  let specials = 0, specialHits = 0, broken = 0, dodgeAt = -1
  let pendingSeal = false
  for (let t = 0; t < 3600 && p.hp > 0; t++) {
    const yaw = Math.atan2(boss.x - p.x, boss.z - p.z)
    const command = { x: 0, z: 0, facingYaw: yaw, targetYaw: yaw }
    if (react && dodgeAt === t) Object.assign(command, { x: Math.cos(yaw), z: -Math.sin(yaw), dodge: true })
    if (react && pendingSeal && boss.action === 'enemy' && t % 18 === 0) Object.assign(command, { attack: 'light' })
    if (react && pendingSeal && Math.hypot(boss.x - p.x, boss.z - p.z) > 1.4) Object.assign(command, { x: Math.sin(yaw) * .9, z: Math.cos(yaw) * .9 })
    if (react && pendingSeal) p.stamina = Math.max(p.stamina, 40)
    const hp = p.hp
    sim.step(new Map([['p', command]]))
    for (const e of sim.events) if (['omen', 'break', 'spell', 'blood', 'dodge'].includes(e.type) || e.source === 'boss')
      log.push({ tick: sim.tick, type: e.type, source: e.source, target: e.target, x: +e.x.toFixed(2), z: +e.z.toFixed(2), amount: e.amount })
    if (sim.events.some(e => e.type === 'omen')) {
      specials++
      if (role === 'high-priest') pendingSeal = true
      else dodgeAt = t + 60
    }
    if (boss.action === 'enemy' && boss.pattern === BOSS_SPECIAL && boss.elapsed === 72 && role === 'boss' && p.hp < hp) specialHits++
    if (role !== 'boss' && p.hp < hp && boss.pattern === BOSS_SPECIAL) specialHits++
    if (pendingSeal && boss.action === 'stagger') { broken++; pendingSeal = false }
    if (pendingSeal && boss.action !== 'enemy') pendingSeal = false
  }
  return { role, name: enemyAttackName(role, BOSS_SPECIAL), depth, tier: boss.variant ?? 0, react, seed, specials, specialHits, broken, playerHp: p.hp, events: log.length, log: log.slice(0, 60) }
}
const rows = []
for (const role of ['boss', 'rot-king', 'high-priest']) for (const depth of [1, 11, 21, 31]) for (const react of [false, true]) for (const seed of [3, 7]) rows.push(run(role, depth, react, seed))
console.table(rows.map(({ log, ...row }) => row))
await writeFile(new URL('../reports/alpha12-raw/boss-variants.json', import.meta.url), JSON.stringify({ note: 'Scripted single player, 60 s per run, boss HP ×30 so the attack cycle repeats. Bot behaviour only.', rows }, null, 1) + '\n')

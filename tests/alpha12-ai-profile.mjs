// Alpha.12 AI profile: step time with 10/20/40/80 actors (4 players + enemies) for the alpha11 and alpha12 AI.
// Same seed, same inputs, Node, no rendering. npm run build first.
import { writeFile } from 'node:fs/promises'
import { performance } from 'node:perf_hooks'
import { Simulation, createActor } from '../dist/server/shared/combat/simulation.js'
import { ENEMIES } from '../dist/server/shared/combat/enemies.js'
import { BALANCE, setBalanceProfile, DEFAULT_BALANCE } from '../dist/server/shared/combat/tuning.js'
import { dungeonLab } from '../dist/server/shared/world/dungeon.js'

const roles = ['brute', 'archer', 'knight', 'mage', 'venomkin', 'warlock', 'rotter', undefined]
const pct = (list, p) => list[Math.min(list.length - 1, Math.floor(list.length * p))]
function run(profile, actors, ticks = 1800) {
  setBalanceProfile(profile)
  try {
    const sim = new Simulation(undefined, false, false, dungeonLab(41, { length: 'long' }))
    const players = [0, 1, 2, 3].map(i => sim.addPlayer('p' + i, { x: -1.2 + i * .8, z: 2.7 }))
    for (const p of players) p.hp = p.maxHp = 1e6
    for (let i = 0; i < actors - 4; i++) {
      const role = roles[i % roles.length], ring = 2.5 + (i % 5) * .9, angle = i * 2.399
      const e = createActor('bone-' + i, role ? 'guard' : 'skeleton', { x: Math.sin(angle) * ring, z: 2.7 + Math.cos(angle) * ring })
      e.role = role; if (role) e.hp = e.maxHp = ENEMIES[role].hp * 40; else e.hp = e.maxHp = 4000
      e.alert = true
      sim.actors.push(e)
    }
    const times = []
    for (let t = 0; t < ticks; t++) {
      const commands = new Map(players.map((p, i) => [p.id, { x: Math.sin(t / 90 + i), z: Math.cos(t / 70 + i) * .6, attack: t % (40 + i * 7) === 0 ? 'light' : undefined }]))
      const start = performance.now()
      sim.step(commands)
      times.push(performance.now() - start)
    }
    times.sort((a, b) => a - b)
    const hash = sim.actors.reduce((h, a) => (h * 31 + Math.round(a.x * 100) + Math.round(a.z * 100) + a.hp) >>> 0, 7)
    return { profile, actors, ticks, p50: +pct(times, .5).toFixed(3), p95: +pct(times, .95).toFixed(3), p99: +pct(times, .99).toFixed(3), max: +times.at(-1).toFixed(3), threatRows: sim.threat.size, hash }
  } finally { setBalanceProfile(DEFAULT_BALANCE) }
}
const rows = []
for (const actors of [10, 20, 40, 80]) for (const profile of ['alpha11', 'alpha12']) { run(profile, actors, 200); rows.push(run(profile, actors)) }
// Cost of the Alpha.11 attack-slot scan itself: same alpha12 run with slots switched off (measurement only).
const slots = BALANCE.alpha12.aiSlots
for (const actors of [40, 80]) {
  BALANCE.alpha12.aiSlots = undefined
  try { const row = run('alpha12', actors); rows.push({ ...row, profile: 'alpha12 (slots off, measurement)' }) } finally { BALANCE.alpha12.aiSlots = slots }
}
console.table(rows)
await writeFile(new URL('../reports/alpha12-raw/ai-profile.json', import.meta.url), JSON.stringify({ node: process.version, note: 'Cloud container, Node, no rendering. Step time includes the whole simulation, not only AI.', rows }, null, 2) + '\n')

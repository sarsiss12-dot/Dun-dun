// Alpha.12 AI trace: a tank/healer duo against a brute, two skeletons, an archer and a mage in a real dungeon room.
// The tank strikes (real authoritative swings), the healer heals the tank, the archer/mage hold a back line.
// Writes a JSON trace (role, distance, line of sight, target per enemy) and an SVG top-down plot. npm run build first.
import { writeFile } from 'node:fs/promises'
import { Simulation, createActor } from '../dist/server/shared/combat/simulation.js'
import { ENEMIES } from '../dist/server/shared/combat/enemies.js'
import { clipSegment } from '../dist/server/shared/world/collision.js'
import { dungeonLab } from '../dist/server/shared/world/dungeon.js'

const sim = new Simulation(undefined, false, false, dungeonLab(23, { length: 'normal' }))
const tank = sim.addPlayer('tank', { x: .8, z: 2.7 }), healer = sim.addPlayer('healer', { x: -.6, z: 2.4 })
for (const p of [tank, healer]) p.hp = p.maxHp = 5000
healer.rpg = { ...(healer.rpg ?? {}), passive: undefined, gift: undefined }
const spawn = [['brute', 2.6, 2.9], [undefined, 2.4, 1.9], [undefined, 2.9, 3.6], ['archer', 3.6, 2.2], ['mage', 3.4, 3.4]]
const enemies = spawn.map(([role, x, z], i) => {
  const e = createActor('bone-' + i, role ? 'guard' : 'skeleton', { x, z }); e.role = role
  e.hp = e.maxHp = (role ? ENEMIES[role].hp : 85) * 6; e.alert = true; sim.actors.push(e); return e
})
const frames = [], paths = Object.fromEntries(sim.actors.map(a => [a.id, []]))
let switches = 0
const last = {}
for (let t = 0; t < 1800; t++) {
  const near = enemies.filter(e => e.hp > 0).sort((a, b) => Math.hypot(a.x - tank.x, a.z - tank.z) - Math.hypot(b.x - tank.x, b.z - tank.z))[0]
  const yaw = near ? Math.atan2(near.x - tank.x, near.z - tank.z) : 0
  const gap = near ? Math.hypot(near.x - tank.x, near.z - tank.z) : 0
  const commands = new Map([
    ['tank', { x: gap > 1.6 ? Math.sin(yaw) * .7 : 0, z: gap > 1.6 ? Math.cos(yaw) * .7 : 0, facingYaw: yaw, targetYaw: yaw, attack: t % 50 === 0 ? 'light' : undefined }],
    ['healer', { x: 0, z: 0 }],
  ])
  if (t % 45 === 0 && tank.hp < tank.maxHp) sim['releaseSupport'](healer, { kind: 'heal', reach: 8, power: 26 })
  sim.step(commands)
  for (const a of sim.actors) if (t % 6 === 0) paths[a.id]?.push([+a.x.toFixed(2), +a.z.toFixed(2)])
  for (const e of enemies) {
    const target = sim['focuses'].get(e.id)?.id
    if (last[e.id] && target && target !== last[e.id]) switches++
    if (target) last[e.id] = target
  }
  if (t % 60 === 0) frames.push({ tick: sim.tick, enemies: enemies.map(e => {
    const target = sim.actors.find(a => a.id === sim['focuses'].get(e.id)?.id)
    return { id: e.id, role: e.role ?? 'skeleton', action: e.action, target: target?.id ?? null,
      distance: target ? +Math.hypot(target.x - e.x, target.z - e.z).toFixed(2) : null,
      los: target ? clipSegment({ x: e.x, z: e.z, y: e.y + 1.45 }, { x: target.x, z: target.z, y: target.y + 1.45 }, sim.walls, 0) === 1 : null,
      threat: { tank: +sim.threat.value(e.id, 'tank').toFixed(1), healer: +sim.threat.value(e.id, 'healer').toFixed(1) } } }) })
}
const summary = {
  ticks: 1800, switches,
  rangedBand: frames.flatMap(f => f.enemies.filter(e => (e.role === 'archer' || e.role === 'mage') && e.distance !== null).map(e => e.distance)),
  meleeOnHealer: frames.flatMap(f => f.enemies.filter(e => e.role !== 'archer' && e.role !== 'mage' && e.target === 'healer')).length,
  meleeSamples: frames.flatMap(f => f.enemies.filter(e => e.role !== 'archer' && e.role !== 'mage' && e.target)).length,
}
await writeFile(new URL('../reports/alpha12-raw/ai-trace.json', import.meta.url), JSON.stringify({ summary, frames }, null, 1) + '\n')
// Top-down SVG: walls in grey, each actor's path coloured by side.
const xs = Object.values(paths).flat().map(p => p[0]), zs = Object.values(paths).flat().map(p => p[1])
const [minX, maxX, minZ, maxZ] = [Math.min(...xs) - 2, Math.max(...xs) + 2, Math.min(...zs) - 2, Math.max(...zs) + 2]
const S = 60, W = (maxX - minX) * S, H = (maxZ - minZ) * S, px = x => ((x - minX) * S).toFixed(1), pz = z => ((maxZ - z) * S).toFixed(1)
const colour = { tank: '#3d7bd9', healer: '#43b06b', 'bone-0': '#b5462f', 'bone-1': '#8c8c8c', 'bone-2': '#6f6f6f', 'bone-3': '#d79b2a', 'bone-4': '#8a4fc7' }
const walls = sim.walls.filter(w => w.x + w.w / 2 > minX && w.x - w.w / 2 < maxX && w.z + w.d / 2 > minZ && w.z - w.d / 2 < maxZ)
  .map(w => `<rect x="${px(w.x - w.w / 2)}" y="${pz(w.z + w.d / 2)}" width="${(w.w * S).toFixed(1)}" height="${(w.d * S).toFixed(1)}" fill="#3a3530"/>`).join('')
const lines = Object.entries(paths).map(([id, list]) => `<polyline fill="none" stroke="${colour[id] ?? '#fff'}" stroke-width="2.5" opacity=".85" points="${list.map(([x, z]) => px(x) + ',' + pz(z)).join(' ')}"/><circle cx="${px(list.at(-1)[0])}" cy="${pz(list.at(-1)[1])}" r="6" fill="${colour[id] ?? '#fff'}"/>`).join('')
const legend = Object.entries({ tank: 'Tank', healer: 'Şifacı', 'bone-0': 'Kaba (brute)', 'bone-1': 'İskelet', 'bone-2': 'İskelet', 'bone-3': 'Okçu', 'bone-4': 'Büyücü' })
  .map(([id, name], i) => `<text x="10" y="${20 + i * 18}" fill="${colour[id]}" font-family="sans-serif" font-size="14">${name}</text>`).join('')
await writeFile(new URL('../reports/screenshots-alpha12/ai/ai-trace.svg', import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="#17130f"/>${walls}${lines}${legend}</svg>\n`)
console.log(JSON.stringify({ ...summary, rangedBand: [Math.min(...summary.rangedBand), Math.max(...summary.rangedBand)] }))

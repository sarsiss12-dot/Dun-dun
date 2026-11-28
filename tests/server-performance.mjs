import { encodeDelta } from '../dist/server/shared/protocol/delta.js'
import { writeFile } from 'node:fs/promises'
import { cpuUsage, memoryUsage } from 'node:process'
import { createActor } from '../dist/server/shared/combat/simulation.js'
import { Room } from '../dist/server/server/sessions/room.js'
import { dungeonLab } from '../dist/server/shared/world/dungeon.js'
import { production } from './browser-support.mjs'
import { until, wire } from './coop-support.mjs'

const samples = [], impairments = []
const ticks = 1200
for (const world of ['lab', 'dungeon']) for (const playerCount of [1, 2, 4]) for (const enemyCount of [5, 10, 20, 40]) {
  const room = new Room(true, true, world === 'dungeon' ? dungeonLab(31) : undefined)
  const { actors, lab } = room.simulation
  actors.length = 0
  for (let i = 0; i < enemyCount; i++) actors.push(createActor('bench-' + i, 'skeleton', {
    x: lab.spawn.x - 2.8 + .75 * (i % 8), z: lab.spawn.z - (Math.floor(i / 8) + 1) * .78
  }))
  for (let p = 0; p < playerCount; p++) room.add('player-' + p, 'Gezgin ' + p, 'farmer')
  const measure = [], deltas = [], start = cpuUsage()
  let previous
  for (let tick = 0; tick < ticks; tick++) {
    if (tick % 75 === 1) for (let p = 0; p < playerCount; p++) {
      room.input('player-' + p, { type: 'input', sequence: tick, epoch: 0, x: .3, z: -.45, attack: 'light' })
    }
    const time = performance.now()
    room.step()
    measure.push(performance.now() - time)
    if (tick % 3 === 0) {
      const current = room.snapshot('BENCH')
      if (previous) deltas.push(Buffer.byteLength(JSON.stringify(tick % 60 === 0 ? current : encodeDelta(previous,current))))
      previous = current
    }
  }
  measure.sort((a, b) => a - b)
  const cpu = cpuUsage(start)
  samples.push({ world, players: playerCount, enemies: enemyCount, ticks, cpuMs: (cpu.user + cpu.system) / 1000,
    medianTickMs: measure[ticks / 2], p95TickMs: measure[Math.ceil(ticks * .95) - 1], heapBytes: memoryUsage().heapUsed,
    averageWireBytes: deltas.reduce((a,b)=>a+b,0)/deltas.length, p95WireBytes: deltas.sort((a,b)=>a-b)[Math.ceil(deltas.length*.95)-1],
    snapshotBytes: Buffer.byteLength(JSON.stringify(room.snapshot('BENCH'))) })
}
const app = await production()
try {
  for (const rtt of [50, 100, 200, 400]) {
    const feed = await wire(app.url, { mode: 'create' }, { rtt, jitter: 8 })
    try {
      await until(() => feed.latest?.members.length === 1, 'impairment lobby')
      feed.send({ type: 'ready', ready: true })
      await until(() => feed.latest?.members[0].ready, 'impairment ready')
      feed.send({ type: 'start' })
      await until(() => feed.latest?.stage === 'playing', 'impairment start')
      const start = performance.now(), nonce = 3
      feed.send({ type: 'ping', nonce })
      feed.command({ x: .5, dodge: true })
      const accepted = await until(() => feed.latest?.peers.find(a => a.id === feed.welcome.id && a.ack === 1), 'impaired input ACK')
      await until(() => feed.pong === nonce, 'impaired RTT')
      impairments.push({ targetRttMs: rtt, jitterMs: 8, pingElapsedMs: +(feed.pongAt - start).toFixed(1),
        dodgeStamina: accepted.stamina, snapshotBytesReceived: feed.bytes, snapshots: feed.received })
      if (accepted.stamina >= 100) throw new Error('Impaired dodge failed')
    } finally { feed.socket.terminate() }
  }
} finally { await app.stop() }
await writeFile(new URL('../reports/alpha4-server-performance.json', import.meta.url), JSON.stringify({ samples, impairments }, null, 2) + '\n')
console.log(samples.length + ' room scenarios and ' + impairments.length + ' application lag scenarios passed')

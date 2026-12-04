import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { writeFile } from 'node:fs/promises'

const baseline = process.env.ABYSS_BASELINE_DIR
if (!baseline) throw new Error('ABYSS_BASELINE_DIR must point to built Alpha.12')
const result = { ticksPerScenario: 1200, sampleHz: 20, actorHp: 50000, generator: 5, seed: 31, conditions: [] }
const quantile = (samples,q) => [...samples].sort((a,b)=>a-b)[Math.min(samples.length-1,Math.floor(q*samples.length))]
for (const [version,root] of [['alpha.12',baseline],['alpha.13',process.cwd()]]) {
  const load = path => import(pathToFileURL(resolve(root,'dist/server',path)))
  const { Room } = await load('server/sessions/room.js')
  const { dungeonLab } = await load('shared/world/dungeon.js')
  const { createActor } = await load('shared/combat/simulation.js')
  const encode = (await load('shared/protocol/delta.js')).encodeDelta
  for (const world of ['lab','dungeon']) for (const players of [1,2,4]) for (const enemies of [10,20,40,80]) {
    const room = new Room(true,true,world === 'dungeon' ? dungeonLab(result.seed,undefined,result.generator) : undefined)
    const { actors, lab } = room.simulation
    actors.length = 0
    for (let i=0;i<enemies;i++) actors.push(createActor('bench-'+i,'skeleton',{
      x:lab.spawn.x - 2.8 + .75 * (i%8), z:lab.spawn.z - (Math.floor(i/8)+1)*.78
    }))
    for (let p=0;p<players;p++) room.add('p-'+p,'Gezgin','farmer')
    actors.forEach(actor => actor.hp = actor.maxHp = 50000)
    const timings = [], compute = [], wires = []
    let prior, fullBytes = 0
    for (let i=0;i<result.ticksPerScenario;i++) {
      if (i%31===1) for (let p=0;p<players;p++) room.input('p-'+p,{ type:'input', sequence:i, epoch:0,x:.28,z:-.37,attack:'light' })
      const cpu=process.cpuUsage()
      const start=performance.now()
      room.step()
      timings.push(performance.now()-start)
      const used=process.cpuUsage(cpu)
      compute.push((used.user+used.system)/1000)
      if (i%3===0) {
        const packet=room.snapshot('BENCH')
        const wire=encode && prior && i%60!==0 ? encode(prior,packet) : packet
        wires.push(Buffer.byteLength(JSON.stringify(wire)))
        fullBytes=Buffer.byteLength(JSON.stringify(packet))
        prior=packet
      }
    }
    assert.equal(room.simulation.tick,result.ticksPerScenario)
    const row={version,world,players,enemies,median:quantile(timings,.5),p95:quantile(timings,.95),p99:quantile(timings,.99),
      cpuMs:{median:quantile(compute,.5),p95:quantile(compute,.95),p99:quantile(compute,.99)},
      meanWireBytes:wires.reduce((a,b)=>a+b,0)/wires.length,fullBytes}
    result.conditions.push(row)
    console.log(row)
  }
}
await writeFile(new URL('../reports/alpha13-raw/matched-server.json',import.meta.url),JSON.stringify(result,null,2)+'\n')

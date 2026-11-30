import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { production } from './browser-support.mjs'
import { wire, until } from './coop-support.mjs'
const app = await production()
const peers = []
try {
  const host = await wire(app.url,{mode:'create',world:'dungeon',seed:31,options:{floors:2,length:'normal',biome:'rot'}})
  peers.push(host)
  const room = host.welcome.room
  for (let i=1;i<4;i++) peers.push(await wire(app.url,{room,name:'Sınama '+i}))
  for (const p of peers) p.send({type:'ready',ready:true})
  await until(() => host.latest?.members.length === 4 && host.latest.members.every(m=>m.ready),'ready')
  host.send({type:'start'})
  await until(() => host.latest?.stage === 'playing','start')
  const start = performance.now()
  const seconds = Math.max(33, Math.min(1800, Number(process.env.ABYSS_SOAK_SECONDS) || 33))
  const reconnects = []
  const impairments = [undefined,{rtt:50,jitter:12},{rtt:100,jitter:25},{rtt:200,jitter:55},{rtt:400,jitter:80}]
  let previousEpoch = 0
  const rounds = new Set()
  for (let i=0; i<Math.ceil(seconds / .27); i++) {
    for (const [j,p] of peers.entries()) p.command({ x:Math.sin(i/9+j)*.27, z:Math.cos(i/9+j)*.28,
      dodge:i % 23 === 0, attack:i % 11===0?'light':undefined, interact:i % 17 === 0 })
    if (i % 300 === 42) {
      const index = 1 + (reconnects.length % 3)
      const prior = peers[index], id = prior.welcome.id, before=performance.now()
      prior.socket.terminate()
      await until(() => host.latest.members.some(m=>m.id===id&&!m.connected),'disconnect')
      const impairment = impairments[reconnects.length % impairments.length]
      peers[index] = await wire(app.url,{mode:'resume',room,token:prior.welcome.token},impairment)
      peers[index].seq = prior.seq
      await until(() => peers[index].latest?.stage === 'playing','resume full snapshot')
      assert.equal(peers[index].welcome.identity.sessionId,prior.welcome.identity.sessionId)
      assert.equal(peers[index].welcome.identity.characterId,prior.welcome.identity.characterId)
      reconnects.push({ms:performance.now()-before,rtt:impairment?.rtt ?? 0,jitter:impairment?.jitter ?? 0})
    }
    if (i % 270 === 240) {
      previousEpoch = host.latest.epoch
      host.send({type:'reset'})
      await until(() => host.latest.epoch > previousEpoch,'room reset')
      rounds.add(host.latest.epoch)
    }
    await delay(270)
  }
  const state = host.latest
  assert.equal(state.members.length,4)
  assert.equal(state.world.options.floors,2)
  assert.ok(state.tick>100 || rounds.size>0)
  assert.ok(state.members.every(m=>m.connected))
  assert.ok(peers.every(p=>p.latest.world.checksum===state.world.checksum && p.latest.sequence>400))
  const output={requestedSeconds:seconds, completedResets:rounds.size, snapshotImpairment:'application-level delta skips', seconds:(performance.now()-start)/1000,ticksInLastEpoch:state.tick,reconnects,world:state.world.checksum,clients:peers.map(p=>({ snapshots:p.received, bytes:p.bytes }))}
  const tagged = /^[a-z0-9-]{1,24}$/.test(process.env.ABYSS_SOAK_LABEL ?? '') ? '-' + process.env.ABYSS_SOAK_LABEL : ''
  await writeFile(process.env.ABYSS_TEST_OUTPUT ?? new URL('../reports/alpha8-soak' + tagged + '.json',import.meta.url),JSON.stringify(output,null,2)+'\n')
  console.log(output)
} finally {
  for (const p of peers) p.socket.terminate()
  await app.stop()
}

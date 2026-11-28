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
  let reconnectMs
  for (let i=0;i<120;i++) {
    for (const [j,p] of peers.entries()) p.command({ x:Math.sin(i/9+j)*.27, z:Math.cos(i/9+j)*.28,
      dodge:i % 23 === 0, attack:i % 11===0?'light':undefined, interact:i % 17 === 0 })
    if (i === 42) {
      const prior = peers[2], id = prior.welcome.id, before=performance.now()
      prior.socket.terminate()
      await until(() => host.latest.members.some(m=>m.id===id&&!m.connected),'disconnect')
      peers[2] = await wire(app.url,{mode:'resume',room,token:prior.welcome.token})
      peers[2].seq = prior.seq
      await until(() => peers[2].latest?.stage === 'playing','resume full snapshot')
      assert.equal(peers[2].welcome.identity.sessionId,prior.welcome.identity.sessionId)
      assert.equal(peers[2].welcome.identity.characterId,prior.welcome.identity.characterId)
      reconnectMs = performance.now()-before
    }
    await delay(270)
  }
  const state = host.latest
  assert.equal(state.members.length,4)
  assert.equal(state.world.options.floors,2)
  assert.ok(state.tick>=1550)
  assert.ok(state.members.every(m=>m.connected))
  assert.ok(peers.every(p=>p.latest.world.checksum===state.world.checksum && p.latest.sequence>400))
  const output={seconds:(performance.now()-start)/1000,ticks:state.tick,reconnectMs,world:state.world.checksum,clients:peers.map(p=>({ snapshots:p.received, bytes:p.bytes }))}
  await writeFile(new URL('../reports/alpha4-soak.json',import.meta.url),JSON.stringify(output,null,2)+'\n')
  console.log(output)
} finally {
  for (const p of peers) p.socket.terminate()
  await app.stop()
}

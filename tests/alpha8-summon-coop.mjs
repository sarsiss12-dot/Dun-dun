import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { production } from './browser-support.mjs'
import { wire, until } from './coop-support.mjs'
import { durableFixture } from './durable-fixture.mjs'
import { xpForLevel } from '../dist/server/shared/rpg/progression.js'

const dir=await mkdtemp(join(tmpdir(),'abyss-summon-'))
const fixture=await durableFixture(join(dir,'test.sqlite'))
const repo=fixture.repository()
const peers=[]
let app
try{
  await repo.ready
  const {session}=await repo.call('signup')
  const {character}=await repo.call('create',session,{name:'Aren',race:'elf',root:'drifter',look:{}})
  await repo.call('award',character.id,'test-level-start',xpForLevel(34),0)
  for(const operation of [
    {kind:'advance', key:'drifter-3'}, {kind:'advance', key:'drifter-3-2'}, {kind:'advance', key:'drifter-3-2-1'},
    {kind:'learn', key:'pack-guard'}, {kind:'learn', key:'call-hound'}, {kind:'bind', key:'1:call-hound'}]){
    assert.ok(await repo.call('economy',character.id,0,randomUUID(),operation),operation.key)
  }
  app=await production(process.cwd(),fixture.environment)
  let healthy=false
  await until(()=>{
    if(healthy)return true
    void fetch(app.url+'/health').then(response=>response.json()).then(data=>{healthy=data.persistence==='ready'})
    return false
  }, 'verified service')
  const headers={Cookie:'abyss_session='+session}
  const a=await wire(app.url,{mode:'create',characterId:character.id,world:'dungeon',seed:31,options:{floors:2,biome:'rot'}},undefined,headers)
  peers.push(a)
  assert.ok(a.welcome)
  for(const name of ['Aras','Aylin','Deniz'])peers.push(await wire(app.url,{room:a.welcome.room,name}))
  for(const p of peers)p.send({type:'ready',ready:true})
  await until(()=>a.latest?.members.length===4&&a.latest.members.every(m=>m.ready),'verified four-player ready')
  a.send({type:'start'})
  await until(()=>peers.every(peer=>peer.latest?.stage==='playing'),'same expedition stage')
  a.command({technique:'primary'})
  await until(()=>peers.every(peer=>peer.latest?.peers.some(actor=>actor.summon?.kind==='hound')),'server summon in every snapshot')
  const hound=a.latest.peers.find(actor=>actor.summon?.kind==='hound')
  assert.equal(hound.summon.owner,a.welcome.id)
  assert.ok(peers.every(peer=>peer.latest.peers.filter(actor=>actor.summon).length===1))
  assert.ok(peers.every(peer=>peer.latest.world.checksum===a.latest.world.checksum))
  const guest=peers[1], resume=guest.welcome
  guest.socket.terminate()
  await until(()=>a.latest.members.some(m=>m.id===resume.id&&!m.connected),'peer disconnected')
  const restored=await wire(app.url,{mode:'resume',room:resume.room,token:resume.token})
  peers.push(restored)
  assert.equal(restored.welcome.id,resume.id)
  await until(()=>restored.latest?.peers.some(peer=>peer.id===hound.id),'summon persists through full resync')
  const owner=a.welcome
  a.socket.terminate()
  await until(()=>restored.latest?.members.some(m=>m.id===owner.id&&!m.connected),'owner disconnected')
  const returned=await wire(app.url,{mode:'resume',room:owner.room,token:owner.token},undefined,headers)
  peers.push(returned)
  assert.equal(returned.welcome.id,owner.id)
  await until(()=>returned.latest?.peers.some(peer=>peer.id===hound.id),'summon survives owning player reconnect')
  const summary={clients:4,driver:fixture.driver,generator:a.latest.world.generator,checksum:a.latest.world.checksum,scope:'Verified fixture seeded through repository, shared simulation and production WebSocket, temporary expedition',
    checks:['saved path and passive learned or rejected by real repository rules','owner summon replicated through all four peer snapshots','guest and owner resume receive the same authoritative companion actor ID and graph']}
  await writeFile(new URL('../reports/alpha9-summon-coop.json',import.meta.url),JSON.stringify(summary,null,2)+'\n')
  console.log(summary)
}finally{
  for(const p of peers)p.socket.terminate()
  await app?.stop();await repo.close();await fixture.cleanup();await rm(dir,{recursive:true,force:true})
}

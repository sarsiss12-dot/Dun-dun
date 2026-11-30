import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { setTimeout as delay } from 'node:timers/promises'
import { production } from './browser-support.mjs'
import { durableFixture } from './durable-fixture.mjs'
import { wire, until } from './coop-support.mjs'
import { xpForLevel } from '../dist/server/shared/rpg/progression.js'

const dir=await mkdtemp(join(tmpdir(),'abyss-durable-soak-'))
const fixture=await durableFixture(join(dir,'journey.sqlite'))
const repository=fixture.repository()
const peers=[], report={driver:fixture.driver,version:fixture.version,checks:[],reconnects:[],restart:false}
const seconds=Math.max(25,Math.min(900,Number(process.env.ABYSS_DURABLE_SECONDS)||360))
let app
async function start(){
  app=await production(process.cwd(),fixture.environment)
  for(let i=0;i<100;i++){
    if((await (await fetch(app.url+'/health')).json()).persistence==='ready')return
    await delay(20)
  }
  throw Error('Health did not become ready')
}
const host=()=>peers[0]
const self=peer=>peer.latest.peers.find(actor=>actor.id===peer.welcome.id)
async function go(peer,x,z){
  for(let turn=0;turn<300;turn++){
    const p=self(peer), dx=x-p.x,dz=z-p.z,gap=Math.hypot(dx,dz)
    if(gap<.61){peer.command();return}
    peer.command({x:dx/gap,z:dz/gap,sprint:true})
    await delay(32)
  }
  throw Error('Cannot reach camp target')
}
async function open(account,options,impairment){
  return wire(app.url,{characterId:account.character.id,...options},impairment,{Cookie:'abyss_session='+account.session})
}
const zone={length:'normal',biome:'rot',difficulty:1,floors:2,traps:1,encounters:1,treasure:1,secrets:true}
try{
  await repository.ready
  const profiles=[]
  for(const [slot,name] of ['Aren','Ada','Aras','Deniz'].entries()){
    const {session}=await repository.call('signup')
    const {character}=await repository.call('create',session,{name,race:slot===3?'dwarf':'human',root:slot===2?'drifter':'student',look:{}})
    await repository.call('award',character.id,'fixture-ready',xpForLevel(34),600)
    profiles.push({session,character})
  }
  const {world}=await repository.call('createWorld',profiles[0].session,{name:'Dört Gezgin',seed:31,options:zone})
  const hunter=profiles[2].character
  for(const op of [
    {kind:'advance',key:'drifter-3'},{kind:'advance',key:'drifter-3-2'},{kind:'advance',key:'drifter-3-2-1'},
    {kind:'learn',key:'pack-guard'},{kind:'learn',key:'call-hound'},{kind:'bind',key:'1:call-hound'}]){
    assert.ok(await repository.call('economy',hunter.id,0,randomUUID(),op),op.key)
  }
  const aId=profiles[0].character.id,bId=profiles[1].character.id
  assert.ok(await repository.call('economy',aId,0,randomUUID(),{kind:'buy',item:'bandage',amount:3}))
  assert.ok(await repository.call('economy',bId,0,randomUUID(),{kind:'buy',item:'arrow',amount:19}))
  await start()
  peers.push(await open(profiles[0],{mode:'create',world:'camp',worldId:world.id}))
  const room=host().welcome.room
  for(const account of profiles.slice(1))peers.push(await open(account,{room}))
  await until(()=>host().latest?.members.length===4&&host().latest.stage==='camp','four verified accounts in camp')
  const merchant=peers[1]
  const request=randomUUID()
  const purchase={type:'economy',request,operation:{kind:'buy',item:'health',amount:2}}
  await go(merchant,-5.1,-.7)
  merchant.send({type:'inventory',service:'merchant'})
  await until(()=>merchant.inventory?.view,'merchant inventory');merchant.send(purchase)
  await until(()=>merchant.transaction?.request===request&&merchant.transaction.ok,'first verified receipt')
  const stableInventory=await repository.call('inventory',bId,0)
  assert.equal(stableInventory.character.bag.find(item=>item.template==='health')?.quantity,2)
  merchant.transaction=undefined
  merchant.send(purchase)
  await until(()=>merchant.transaction?.ok,'duplicate receipt retry')
  assert.equal((await repository.call('inventory',bId,0)).character.gold,stableInventory.character.gold)
  report.checks.push('four verified profiles in online Abyss and idempotent merchant receipt shared with database')

  await go(host(),0,-9.9)
  for(const peer of peers)peer.send({type:'ready',ready:true})
  await until(()=>host().latest.members.every(member=>member.ready&&member.connected),'portal ready')
  host().send({type:'start'})
  await until(()=>peers.every(peer=>peer.latest?.stage==='playing'&&peer.latest.durable),'durable four-player start',12_000)
  const checksum=host().latest.world.checksum, run=host().latest.runId, ids=peers.map(peer=>peer.welcome.id)
  peers[2].command({technique:'primary'})
  await until(()=>peers.every(peer=>peer.latest.peers.some(actor=>actor.summon?.kind==='hound')),'four players render companion')
  const pet=host().latest.peers.find(actor=>actor.summon?.kind==='hound').id
  const drops=host().latest.drops.length
  const gear=await repository.call('inventory',aId,0)
  const stack=gear.character.bag.find(item=>item.template==='bandage')
  host().send({type:'inventory',service:'expedition'})
  await until(()=>host().inventory?.service==='expedition'&&host().inventory.view.character.bag.some(item=>item.id===stack.id),'expedition bag is open')
  const take=randomUUID()
  host().send({type:'economy',request:take,operation:{kind:'drop',item:stack.id,amount:2}})
  await until(()=>host().transaction?.request===take,'journal returns counted drop receipt')
  assert.equal(host().transaction.ok,true,host().transaction.message)
  await until(()=>peers.every(peer=>peer.latest.drops.length===drops+1),'drop replicated')
  const staged=host().latest.drops.find(drop=>drop.instance?.template==='bandage')
  assert.equal(staged.instance.quantity,2)
  assert.deepEqual(await app.stop('SIGKILL'),[null,'SIGKILL'])
  for(const peer of peers)peer.socket.terminate()
  const [{until:expires}]=await fixture.query('SELECT until FROM expeditions WHERE id=?',[run])
  await delay(Math.max(10,Number(expires)-Date.now()+85))
  await start()
  peers.length=0
  for(const account of profiles)peers.push(await open(account,{room}))
  await until(()=>peers.every(peer=>peer.latest?.runId===run&&peer.latest.world.checksum===checksum),'four-member process recovery',12_000)
  assert.deepEqual(peers.map(peer=>peer.welcome.id),ids)
  assert.ok(peers.every(peer=>peer.latest.peers.some(actor=>actor.id===pet)))
  assert.ok(peers.every(peer=>peer.latest.drops.some(drop=>drop.instance?.id===staged.instance.id)))
  report.restart=true
  report.checks.push('SIGKILL and natural lease recovery keep four owners, companion, seed and ground stack')

  const began=performance.now(), sample=[]
  const impairments=[{rtt:50,jitter:12},{rtt:100,jitter:25},{rtt:200,jitter:55},{rtt:400,jitter:80}]
  let round=0
  const startAt=host().latest.tick
  while(performance.now()-began<seconds*1000){
    for(const peer of peers)peer.command({attack:round%7===0?'light':undefined,dodge:false})
    if(round%90===30){
      const index=1+(report.reconnects.length%3), prior=peers[index], joined=performance.now(), packet=prior.welcome
      prior.socket.terminate()
      await until(()=>host().latest.members.some(member=>member.id===packet.id&&!member.connected),'verified peer went offline')
      const network=impairments[report.reconnects.length%impairments.length]
      peers[index]=await open(profiles[index],{mode:'resume',room,token:packet.token},network)
      peers[index].seq=prior.seq
      await until(()=>peers[index].latest?.runId===run,'verified full resync')
      assert.equal(peers[index].welcome.id,packet.id)
      report.reconnects.push({...network,elapsed:Math.round(performance.now()-joined)})
    }
    if(round++%8===0)sample.push(host().latest.tickMs)
    await delay(330)
  }
  assert.ok(host().latest.tick>startAt+seconds*30)
  assert.ok(peers.every(peer=>peer.latest.runId===run&&peer.latest.world.checksum===checksum))
  report.seconds=(performance.now()-began)/1000
  report.checksum=checksum
  report.clients=4
  report.tickMedian=sample.slice().sort((a,b)=>a-b)[Math.floor(sample.length*.5)]
  report.tickP95=sample.slice().sort((a,b)=>a-b)[Math.floor(sample.length*.95)]
  report.checks.push('active durable journal stayed on the same run and checksum during network impairment')
  await writeFile(new URL('../reports/alpha8-durable-soak.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
  console.log(report)
}finally{
  for(const peer of peers)peer.socket.terminate()
  await app?.stop();await repository.close();await fixture.cleanup();await rm(dir,{recursive:true,force:true})
}

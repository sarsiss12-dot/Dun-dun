import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { setTimeout as delay } from 'node:timers/promises'
import { durableFixture } from './durable-fixture.mjs'
import { production } from './browser-support.mjs'
import { wire, until } from './coop-support.mjs'

const dir=await mkdtemp(join(tmpdir(),'abyss-alpha6-')),path=join(dir,'journal.db')
const fixture=await durableFixture(path)
const peers=[],checks=[]
const crash=process.env.ABYSS_TEST_CRASH==='1'
let app,worker,secondWorker
async function start(){
  app=await production(process.cwd(),fixture.environment)
  for(let attempt=0;attempt<100;attempt++){
    if((await (await fetch(app.url+'/health')).json()).persistence==='ready')return
    await delay(20)
  }
  throw Error(fixture.driver+' unavailable')
}
async function api(endpoint,method='GET',cookie,data){
  const response=await fetch(app.url+'/api/'+endpoint,{method,
    headers:{...(cookie?{Cookie:cookie}:{}),...(data?{'Content-Type':'application/json'}:{})},
    body:data&&JSON.stringify(data)})
  return {status:response.status,cookie:response.headers.get('set-cookie')?.split(';')[0],body:await response.json()}
}
async function profile(name,root='farmer'){
  const {cookie}=await api('profile','POST')
  const {body}=await api('characters','POST',cookie,{name,race:'human',root})
  return {cookie,id:body.character.id}
}
async function open(account,packet){
  const feed=await wire(app.url,{characterId:account?.id,...packet},undefined,account&&{Cookie:account.cookie})
  peers.push(feed)
  return feed
}
const self=feed=>feed.latest?.peers.find(actor=>actor.id===feed.welcome.id)
async function go(feed,x,z){
  for(let i=0;i<240;i++){
    const actor=await until(()=>self(feed),'authoritative self')
    const dx=x-actor.x,dz=z-actor.z,gap=Math.hypot(dx,dz)
    if(gap<.69){feed.command();return}
    feed.command({x:dx/gap,z:dz/gap,sprint:true})
    await delay(36)
  }
  assert.fail('Could not reach '+x+','+z+' from '+JSON.stringify(self(feed)))
}
async function inspect(feed,service){
  feed.inventory=undefined;feed.transaction=undefined
  feed.send({type:'inventory',service})
  await until(()=>feed.inventory||feed.transaction,'inventory or rejection')
  return feed.inventory?.view
}
async function operation(feed,operation,request=randomUUID()){
  feed.transaction=undefined
  feed.send({type:'economy',request,operation})
  return until(()=>feed.transaction?.request===request&&feed.transaction,'economy result')
}
async function offer(feed,items,gold,amounts){
  const previous=feed.trade.view.revision
  feed.send({type:'trade',action:{kind:'offer',id:feed.trade.view.id,offer:{items,gold,amounts}}})
  await until(()=>feed.trade?.view?.revision>previous,'updated bilateral offer')
}
async function confirm(feed){
  feed.send({type:'trade',action:{kind:'confirm',id:feed.trade.view.id,revision:feed.trade.view.revision}})
  await until(()=>feed.trade?.view?.ready||feed.trade?.message,'trade confirmation')
}
try{
  await start()
  const owner=await profile('Ayla'), companion=await profile('Bora','drifter'), outsider=await profile('Cem')
  const sibling=(await api('characters','POST',owner.cookie,{name:'Ada',race:'human',root:'student'})).body.character
  const world=(await api('worlds','POST',owner.cookie,{name:'Abyss Journal',seed:31})).body.world
  worker=fixture.repository()
  await worker.ready
  // The suite uses known starting XP and gold, credited through the actual internal repository.
  await worker.call('award',owner.id,'fixture:ready',1200,1200)
  await worker.call('award',companion.id,'fixture:ready',1200,100)
  const a=await open(owner,{mode:'create',world:'camp',worldId:world.id}), code=a.welcome.room
  const b=await open(companion,{room:code})
  assert.equal((await open(undefined,{room:code})).error,'selection')
  assert.equal(await inspect(a,'merchant'),undefined)
  await go(a,2.65,4.2)
  assert.ok(await inspect(a,'training'))
  assert.equal((await operation(a,{kind:'advance',key:'student-1'})).ok,false)
  assert.equal((await operation(a,{kind:'advance',key:'farmer-1'})).ok,true)
  assert.equal((await operation(a,{kind:'learn',key:'farm-labor'})).ok,true)
  assert.equal((await operation(a,{kind:'learn',key:'farm-labor'})).ok,false)
  assert.equal((await operation(a,{kind:'learn',key:'shield-bash'})).ok,false)
  assert.equal((await operation(a,{kind:'learn',key:'armor'})).ok,true)
  assert.equal((await operation(a,{kind:'learn',key:'shield-bash'})).ok,true)
  assert.ok((await worker.call('inventory',owner.id,0)).character.skills.includes('shield-bash'))
  checks.push('server confirms distance, path, level, SP and no duplicate training')
  await go(a,-5.1,-.7)
  assert.ok(await inspect(a,'merchant'))
  const purchase=randomUUID()
  assert.equal((await operation(a,{kind:'buy',item:'buckler'},purchase)).ok,true)
  assert.equal((await operation(a,{kind:'buy',item:'buckler'},purchase)).ok,true)
  assert.equal((await operation(a,{kind:'buy',item:'plate'},purchase)).ok,false)
  assert.equal(a.inventory.view.character.bag.filter(item=>item.template==='buckler').length,1)
  assert.equal((await operation(a,{kind:'buy',item:'bandage'})).ok,true)
  assert.equal((await operation(a,{kind:'buy',item:'pack10'})).ok,true)
  const ids=Object.fromEntries(a.inventory.view.character.bag.map(item=>[item.template,item.id]))
  await go(a,5.1,-.7)
  await inspect(a,'smith')
  assert.equal((await operation(a,{kind:'equip',item:ids.pack10})).ok,true)
  assert.equal((await operation(a,{kind:'upgrade',item:a.inventory.view.character.gear.right.id})).ok,true)
  await go(a,-2.65,4.2)
  await inspect(a,'stash')
  assert.equal((await operation(a,{kind:'deposit',item:ids.buckler})).ok,true)
  assert.ok((await worker.call('inventory',sibling.id,0)).stash.some(item=>item.id===ids.buckler))
  assert.equal((await operation(a,{kind:'withdraw',item:ids.buckler})).ok,true)
  checks.push('idempotent merchant purchase, bag capacity, smith upgrade, cross-character same-profile stash')

  await go(a,-5.1,-.7)
  await go(b,-4,-.7)
  await inspect(a,'merchant')
  a.send({type:'trade',action:{kind:'invite',peer:b.welcome.id}})
  await until(()=>b.trade?.view?.phase==='invite','invite')
  b.send({type:'trade',action:{kind:'accept',id:b.trade.view.id}})
  await until(()=>a.trade?.view?.phase==='open','accept')
  await offer(a,[ids.buckler],20)
  assert.equal((await operation(a,{kind:'sell',item:ids.buckler})).ok,false)
  await confirm(a)
  await offer(b,[],5)
  await until(()=>!a.trade.view.ready&&!b.trade.view.ready,'confirmation reset')
  b.send({type:'trade',action:{kind:'confirm',id:b.trade.view.id,revision:0}})
  await delay(100)
  assert.equal(b.trade.view.ready,false)
  const tradeId=a.trade.view.id
  await confirm(a);await confirm(b)
  await until(()=>a.trade?.message?.includes('tamamlandı') && b.trade?.message?.includes('tamamlandı'),'atomic trade')
  const borrowed=(await worker.call('inventory',companion.id,0)).character
  assert.ok(borrowed.bag.some(item=>item.id===ids.buckler))
  assert.equal(borrowed.gold,115)
  assert.ok(await worker.call('exchange',tradeId,owner.id,companion.id,{gold:20,items:[ids.buckler]},{gold:5,items:[]}))
  assert.equal((await worker.call('inventory',companion.id,0)).character.gold,115)
  const removeTrigger=await fixture.rejectCharacterUpdate(companion.id)
  const priorOwner=(await worker.call('inventory',owner.id,0)).character.gold
  const rolledBackRequest=randomUUID()
  const requestArgs=[rolledBackRequest,owner.id,companion.id,{gold:1,items:[]},{gold:2,items:[]}]
  try{
    await assert.rejects(worker.call('exchange',...requestArgs))
    assert.equal((await worker.call('inventory',companion.id,0)).character.gold,115)
    assert.equal((await worker.call('inventory',owner.id,0)).character.gold,priorOwner)
    assert.deepEqual(await fixture.query('SELECT id FROM economy_events WHERE id=?',[rolledBackRequest]),[])
  }finally{await removeTrigger()}
  checks.push('two-sided trade, offer revision, reservation, idempotent replay and injected SQL rollback')
  secondWorker=fixture.repository()
  await secondWorker.ready
  const raceRequest=randomUUID()
  const beforeRace=(await worker.call('inventory',owner.id,0)).character.gold
  const sameOffer=[raceRequest,owner.id,companion.id,{gold:1,items:[]},{gold:0,items:[]}]
  assert.deepEqual(await Promise.all([worker.call('exchange',...sameOffer),secondWorker.call('exchange',...sameOffer)]),[true,true])
  assert.equal((await worker.call('inventory',owner.id,0)).character.gold,beforeRace-1)
  assert.equal((await worker.call('inventory',companion.id,0)).character.gold,116)
  assert.deepEqual((await fixture.query('SELECT id FROM economy_events WHERE id=?',[raceRequest])).map(row=>row.id),[raceRequest])
  const duplicateLocations=await fixture.query('SELECT item FROM item_locations GROUP BY item HAVING COUNT(*)>1')
  assert.deepEqual(duplicateLocations,[])
  checks.push('two independent database workers replay one transaction with a single receipt and item location')

  await worker.call('award',companion.id,'fixture:ammunition',0,95)
  await go(b,2.65,4.2)
  await inspect(b,'training')
  assert.equal((await operation(b,{kind:'advance',key:'drifter-2'})).ok,true)
  await go(b,-5.1,-.7)
  await inspect(b,'merchant')
  assert.equal((await operation(b,{kind:'buy',item:'bow'})).ok,true)
  assert.equal((await operation(b,{kind:'buy',item:'arrow',amount:12})).ok,true)
  assert.equal(b.inventory.view.character.bag.find(item=>item.template==='arrow')?.quantity,12)
  assert.equal((await operation(b,{kind:'buy',item:'arrow',amount:25})).ok,true)
  assert.equal(b.inventory.view.character.bag.filter(item=>item.template==='arrow').length,2)
  assert.equal((await operation(b,{kind:'sell',item:b.inventory.view.character.bag.find(item=>item.template==='arrow').id,amount:2})).ok,true)
  assert.equal(b.inventory.view.character.bag.find(item=>item.template==='arrow')?.quantity,10)
  const ranged=b.inventory.view.character.bag.find(item=>item.template==='bow').id
  const arrow=b.inventory.view.character.bag.find(item=>item.template==='arrow').id
  b.send({type:'trade',action:{kind:'invite',peer:a.welcome.id}})
  await until(()=>a.trade?.view?.phase==='invite','ammunition share invite')
  a.send({type:'trade',action:{kind:'accept',id:a.trade.view.id}})
  await until(()=>a.trade?.view?.phase==='open','ammunition share accept')
  await offer(b,[arrow],0,{[arrow]:3})
  await confirm(b);await confirm(a)
  await until(()=>a.trade?.message?.includes('tamamlandı')&&!a.trade?.view,'ammunition share complete')
  assert.equal((await worker.call('inventory',owner.id,0)).character.bag.find(item=>item.template==='arrow')?.quantity,3)
  assert.equal((await worker.call('inventory',companion.id,0)).character.bag.find(item=>item.id===arrow)?.quantity,7)
  checks.push('purchase and sell with amount, partial stack trade and independent item ownership')
  await go(b,5.1,-.7)
  await inspect(b,'smith')
  assert.equal((await operation(b,{kind:'equip',item:ranged})).ok,true)

  await go(a,0,-9.9)
  a.send({type:'ready',ready:true});b.send({type:'ready',ready:true})
  await until(()=>a.latest.members.every(member=>member.ready),'ready')
  a.send({type:'start'})
  await until(()=>a.latest?.stage==='playing'&&a.latest.durable&&b.latest?.stage==='playing'&&
    b.latest.epoch===a.latest.epoch&&b.latest.runId===a.latest.runId,'durable start acknowledged by both clients')
  const run=a.latest.runId
  b.command({attack:'light',facingYaw:Math.PI})
  await until(()=>a.latest.projectiles?.some(projectile=>projectile.shot==='arrow'),'physical arrow broadcasts to a different client')
  assert.equal((await inspect(b,'expedition')).character.bag.find(item=>item.id===arrow)?.quantity,6)
  checks.push('verified ranged equipment and physical arrow share authoritative ammo and projectile data')
  assert.equal((await api('profile','GET',owner.cookie)).body.expeditions[0].id,run)
  await inspect(a,'expedition')
  assert.equal((await operation(a,{kind:'use',item:ids.bandage})).ok,true)
  await inspect(b,'expedition')
  assert.equal((await operation(b,{kind:'drop',item:ids.buckler})).ok,true)
  await until(()=>a.latest.drops.some(drop=>drop.instance?.id===ids.buckler),'world ground item')
  const oldA=a.welcome,oldB=b.welcome, checksum=a.latest.world.checksum
  if(crash){
    // The last accepted write has already returned to the peer. Do not wait for a soft shutdown checkpoint.
    assert.deepEqual(await app.stop('SIGKILL'),[null,'SIGKILL'])
    const [{until:expires}]=await fixture.query('SELECT until FROM expeditions WHERE id=?',[run])
    await delay(Math.max(0,Number(expires)-Date.now()+70))
  }else{
    await delay(2400)
    assert.deepEqual(await app.stop(),[0,null])
  }
  if(!crash) await fixture.query('UPDATE expeditions SET current=? WHERE id=?',['{}',run])
  await start()
  assert.equal((await open(outsider,{room:code})).error,'room')
  const restored=await open(owner,{room:code})
  const friend=await open(companion,{room:code})
  assert.equal(restored.welcome.id,oldA.id);assert.equal(friend.welcome.id,oldB.id)
  assert.equal(restored.latest.runId,run)
  assert.equal(restored.latest.world.checksum,checksum)
  assert.equal(restored.latest.members.length,2)
  assert.ok(restored.latest.drops.some(drop=>drop.instance?.id===ids.buckler))
  assert.ok(!(await inspect(restored,'expedition')).character.bag.some(item=>item.id===ids.bandage))
  const restoredPack=(await inspect(friend,'expedition')).character.bag
  assert.ok(!restoredPack.some(item=>item.id===ids.buckler))
  assert.equal(restoredPack.find(item=>item.id===arrow)?.quantity,6)
  assert.equal((await open(owner,{room:code})).error,'session')
  checks.push(crash?'SIGKILL immediately after accepted write, natural lease expiry and process restart':
    'SIGTERM/restart and previous checkpoint fallback')
  checks.push('same run and roster, no duplicate dropped item or spent supply')
  const dropped=restored.latest.drops.find(drop=>drop.instance?.id===ids.buckler)
  await go(restored,dropped.x-.28,dropped.z)
  await go(friend,dropped.x+.28,dropped.z)
  restored.command({interact:true});friend.command({interact:true})
  await until(()=>!restored.latest.drops.some(drop=>drop.instance?.id===ids.buckler),'concurrent pickup')
  const left=(await inspect(restored,'expedition')).character.bag.some(item=>item.id===ids.buckler)
  const right=(await inspect(friend,'expedition')).character.bag.some(item=>item.id===ids.buckler)
  assert.equal(Number(left)+Number(right),1)
  checks.push('only one of two restored clients can take the same item')
  await writeFile(process.env.ABYSS_TEST_OUTPUT ?? new URL('../reports/alpha9-economy-'+(crash?'sigkill':'sigterm')+'.json',import.meta.url),JSON.stringify({driver:fixture.driver,version:fixture.version,checks,runChecks:{members:2,checksum,restored:true}},null,2)+'\n')
  console.log(checks)
}finally{
  for(const peer of peers)peer.socket.terminate()
  await worker?.close()
  await secondWorker?.close()
  await app?.stop()
  await fixture.cleanup()
  await rm(dir,{recursive:true,force:true})
}

import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { production } from './browser-support.mjs'
import { until, wire } from './coop-support.mjs'
import { DEFAULT_LOOK } from '../dist/server/shared/rpg/races.js'

let app=await production(process.cwd(),{DATABASE_URL:'',ABYSS_DB_PATH:''})
const clients=[]
const avatar=(name,race,root)=>({name,race,root,look:{...DEFAULT_LOOK}})
async function open(request){const client=await wire(app.url,request);clients.push(client);return client}
const position=client=>client.latest?.peers.find(actor=>actor.id===client.welcome.id)
const roster=()=>host.latest?.members
let host
try{
  const first=avatar('Taş Kardeş','dwarf','farmer'), second=avatar('Kül Yoldaş','ashborn','drifter')
  host=await open({mode:'create',world:'camp',seed:32,guest:first,setup:{name:'Taş Odası',worldName:'Kül Yolu',capacity:4}})
  const code=host.welcome.room
  assert.equal((await open({room:code})).error,'selection')
  assert.equal((await open({room:code,guest:{...second,xp:100}})).error,'input')
  let companion=await open({room:code,guest:second})
  companion.send({type:'access',accepting:false})
  await until(()=>companion.error==='host','host-only invite access')
  host.send({type:'access',accepting:false})
  await until(()=>host.latest?.roomInfo?.accepting===false,'private state')
  assert.equal((await open({room:code,guest:avatar('Dış Gezgin','elf','student')})).error,'private')
  const original=companion.welcome
  companion.socket.terminate()
  await until(()=>roster()?.some(member=>member.id===original.id&&!member.connected),'disconnect')
  companion=await open({room:code,mode:'resume',token:original.token})
  assert.equal(companion.welcome.identity.sessionId,original.identity.sessionId)
  host.send({type:'access',accepting:true})
  await until(()=>host.latest?.roomInfo?.accepting===true,'reopened invites')
  const third=await open({room:code,guest:avatar('Pul Yolcu','reptile','student')})
  const fourth=await open({room:code,guest:avatar('Bozkır Gezgini','orc','farmer')})
  assert.equal((await open({room:code,guest:avatar('Dış Gezgin','human','student')})).error,'full')
  const team=[host,companion,third,fourth]
  for(const peer of team)peer.send({type:'ready',ready:true})
  await until(()=>roster()?.length===4&&roster().every(m=>m.ready),'lobby ready')
  host.send({type:'start'})
  await until(()=>team.every(peer=>peer.latest?.stage==='camp'),'shared starting Abyss')
  for(const peer of team)peer.send({type:'ready',ready:true})
  await until(()=>roster().every(m=>m.ready),'camp ready')
  assert.equal(host.latest.roomInfo.worldName,'Kül Yolu')
  await until(()=>position(host),'camp spawn')
  for(let i=0;i<350&&Math.hypot(position(host).x,position(host).z+9.9)>1.45;i++) {
    host.command({z:-1,sprint:true})
    await delay(45)
  }
  assert.ok(Math.hypot(position(host).x,position(host).z+9.9)<=1.45,JSON.stringify([position(host).x,position(host).z,position(host).ack]))
  host.command({z:0})
  host.send({type:'start'})
  await until(()=>team.every(peer=>peer.latest?.stage==='playing'),'portal open at real position')
  const checksum=host.latest.world.checksum
  assert.ok(checksum&&team.every(peer=>peer.latest.world.checksum===checksum))
  const hp=team.map(peer=>[position(peer).maxHp,position(peer).maxStamina,position(peer).maxMana])
  assert.ok(hp.every(row=>row.every(value=>value>0)))
  for(const peer of clients)peer.socket.terminate()
  await app.stop()
  app=await production(process.cwd(),{DATABASE_URL:'',ABYSS_DB_PATH:''})
  assert.equal((await open({room:code,guest:first})).error,'room')
  const result={checksum,hp,seed:32,players:4,checks:['explicit avatar, no progression import','host-only privacy, existing member resume','capacity','matching authoritative portal graph','temporary room ends after real restart']}
  await writeFile(new URL('../reports/alpha13-raw/temporary-network.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
  console.log(result)
}finally{for(const p of clients)p.socket.terminate();await app.stop()}

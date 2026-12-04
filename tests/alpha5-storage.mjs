import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { DatabaseSync } from 'node:sqlite'
import { Database } from '../dist/server/server/persistence/database.js'
import { production } from './browser-support.mjs'
import { wire, until } from './coop-support.mjs'

const folder = await mkdtemp(join(tmpdir(), 'abyss-alpha5-'))
const path = join(folder, 'characters.sqlite')
const checks = [], sockets = []
let server, repository
const start = async () => {
  server = await production(process.cwd(), { ABYSS_DB_PATH: path })
  await until(asyncHealth, 'database ready')
}
let waitingHealth = false, health
function asyncHealth() {
  if (!waitingHealth) {
    waitingHealth = true
    void fetch(server.url+'/health').then(r => r.json()).then(value => { health = value }).finally(() => { waitingHealth = false })
  }
  return health?.persistence === 'ready'
}
const request = (url, method = 'GET', cookie, data) => fetch(server.url+'/api/'+url, { method,
  headers: { ...(cookie ? { Cookie: cookie } : {}), ...(data ? { 'Content-Type':'application/json' } : {}) },
  body: data ? JSON.stringify(data) : undefined })
const auth = response => response.headers.get('set-cookie')?.split(';')[0]
const list = async cookie => (await (await request('profile','GET',cookie)).json()).characters
async function connect(payload, cookie) {
  const feed = await wire(server.url, payload, undefined, cookie && { Cookie: cookie })
  sockets.push(feed.socket)
  return feed
}
try {
  await start()
  assert.deepEqual(health, { status:'ok', version:'0.1.0-alpha.13', protocol:8, persistence:'ready' })
  const a = await request('profile','POST'), b = await request('profile','POST')
  assert.equal(a.status,201); assert.equal(b.status,201)
  assert.match(a.headers.get('set-cookie'),/HttpOnly; SameSite=Strict/)
  const cookieA = auth(a), cookieB = auth(b)
  const { recovery } = await a.json()
  const draft = { name:'Ayla', race:'elf', root:'farmer', gold:999_999, xp:100_000, gear:{ right:{template:'sword'} } }
  const made = await request('characters','POST',cookieA,draft)
  assert.equal(made.status,201)
  const { character } = await made.json()
  assert.equal(character.xp,0); assert.equal(character.gold,0); assert.equal(character.gear.right.template,'pitchfork')
  for (const name of ['Cem','Duru']) assert.equal((await request('characters','POST',cookieA,{ ...draft,name })).status,201)
  assert.equal((await request('characters','POST',cookieA,draft)).status,409)
  assert.deepEqual(await list(cookieB),[])
  const createdWorld = await request('worlds','POST',cookieA,{ name:'Alacakaranlık', seed:31, depth:8 })
  assert.equal(createdWorld.status,201)
  const { world } = await createdWorld.json()
  assert.equal(world.depth,0)
  assert.equal((await (await request('profile','GET',cookieB)).json()).worlds.length,0)
  const second = await (await request('characters','POST',cookieB,{ ...draft,name:'Bora' })).json()
  checks.push('three profile slots, protected character listing, import cannot submit offline economy')

  assert.equal((await connect({ mode:'create', characterId:character.id },cookieB)).error,'session')
  assert.equal((await connect({ mode:'create', characterId:character.id })).error,'session')
  assert.equal((await connect({ mode:'create',world:'camp',worldId:world.id },cookieB)).error,'session')
  const host = await connect({ mode:'create', characterId:character.id },cookieA)
  assert.equal(host.welcome.identity.characterId,character.id)
  assert.equal((await connect({ mode:'create', characterId:character.id },cookieA)).error,'session')
  const guest = await connect({ room:host.welcome.room,characterId:second.character.id },cookieB)
  assert.equal(guest.welcome.identity.characterId,second.character.id)
  host.send({ type:'ready',ready:true }); guest.send({ type:'ready',ready:true })
  await until(() => host.latest?.members.every(member => member.ready), 'paired ready')
  host.send({ type:'start' })
  await until(() => host.latest.stage === 'playing', 'profile co-op begins')
  assert.equal(host.latest.members.find(m => m.id === host.welcome.id).name,'Ayla')
  const savedSocket = guest.welcome
  guest.socket.close(4000)
  await until(() => host.latest.members.some(m => m.id === savedSocket.id && !m.connected),'disconnect')
  assert.equal((await connect({ mode:'resume', room:savedSocket.room, token:savedSocket.token },cookieA)).error,'session')
  const resumed = await connect({ mode:'resume', room:savedSocket.room, token:savedSocket.token },cookieB)
  assert.equal(resumed.welcome.id,savedSocket.id)
  checks.push('persistent solo host, verified friend joins, cross-profile reject, duplicate lease reject, credential-bound reconnect')

  // Force a database write to fail after the reward ledger insertion.
  repository = new Database(path)
  await repository.ready
  const control = new DatabaseSync(path)
  try {
    control.exec("CREATE TRIGGER reject_reward BEFORE UPDATE ON characters BEGIN SELECT RAISE(ABORT, 'test failure'); END;")
    await assert.rejects(repository.call('award',character.id,'example-run:kill',105,29))
    assert.equal((await list(cookieA))[0].character.gold,0)
    control.exec('DROP TRIGGER reject_reward')
    const awards = await Promise.all([repository.call('award',character.id,'example-run:kill',105,29),
      repository.call('award',character.id,'example-run:kill',105,29)])
    assert.deepEqual(awards,[true,false])
    assert.equal((await list(cookieA))[0].character.sp,2)
    assert.deepEqual(await Promise.all([repository.call('finishWorld',world.id,'world-run',0),
      repository.call('finishWorld',world.id,'world-run',0)]),[true,false])
  } finally { control.close() }
  await repository.close(); repository = undefined
  checks.push('SQLite rollback after ledger insert, same reward retried once, concurrent duplicate ignored, level SP credited')

  for (const socket of sockets) socket.close()
  assert.deepEqual(await server.stop(),[0,null])
  health = undefined
  await start()
  const returned = (await list(cookieA))[0]
  assert.equal(returned.character.gold,29)
  assert.equal(returned.character.xp,105)
  assert.equal(returned.revision,1)
  const rotated = await request('session','POST',cookieA,{ recovery })
  assert.equal(rotated.status,200)
  assert.equal((await request('profile','GET',cookieA)).status,401)
  const current = auth(rotated)
  const persistedWorld = (await (await request('profile','GET',current)).json()).worlds[0]
  assert.equal(persistedWorld.revision,1)
  assert.equal(persistedWorld.world.depth,1)
  const camp = await connect({ mode:'create',characterId:character.id,world:'camp',worldId:world.id,seed:99 },current)
  assert.equal(camp.welcome.identity.worldId,world.id)
  await until(() => camp.latest?.camp?.depth === 1,'stored world loads in camp')
  assert.equal(camp.latest.camp.options.length,3)
  camp.send({type:'leave'})
  await until(() => camp.socket.readyState === 3,'leave persisted world')
  const solo = await connect({ mode:'create',characterId:character.id },current)
  await until(() => solo.latest?.members[0]?.xp === 105,'persistent XP in solo lobby')
  solo.send({ type:'ready',ready:true })
  await until(() => solo.latest?.members[0]?.ready,'solo ready')
  solo.send({ type:'start' })
  await until(() => solo.latest.stage === 'playing','persistent solo starts')
  assert.equal((await request('session','DELETE',current)).status,200)
  assert.equal((await request('profile','GET',current)).status,401)
  await until(() => solo.socket.readyState === 3,'revoked socket closed')
  checks.push('real SIGTERM/restart with the same SQLite file, session rotation, live revocation and isolated world progress')
  const result = { successful:checks.length, checks }
  await writeFile(process.env.ABYSS_TEST_OUTPUT ?? new URL('../reports/alpha13-raw/storage.json',import.meta.url), JSON.stringify(result,null,2)+'\n')
  console.log(result)
} finally {
  for (const socket of sockets) socket.terminate()
  await repository?.close()
  await server?.stop()
  await rm(folder,{ recursive:true,force:true })
}

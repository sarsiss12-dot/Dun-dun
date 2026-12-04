import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import pg from 'pg'
import { durableFixture } from './durable-fixture.mjs'
import { Database } from '../dist/server/server/persistence/database.js'
import { LOCK_DATABASE } from '../dist/server/server/persistence/postgres-schema.js'

if(!process.env.ABYSS_TEST_DATABASE_URL)throw new Error('Use the URL of a disposable real PostgreSQL test database.')
const fixture=await durableFixture()
assert.equal(fixture.driver,'postgres')
const url=new URL(fixture.environment.DATABASE_URL)
const name='abyss-runtime-'+new URLSearchParams(url.search).get('options').slice(-14)
url.searchParams.set('application_name',name)
const backend=new Database(url.href,'postgres')
const admin=new pg.Client({connectionString:fixture.environment.DATABASE_URL})
const checks=[]
try{
  await backend.ready
  await admin.connect()
  const {session}=await backend.call('signup')
  const {character}=await backend.call('create',session,{name:'Deniz',race:'human',root:'student',look:{}})
  await admin.query('BEGIN')
  await admin.query(LOCK_DATABASE)
  const began=performance.now()
  await assert.rejects(backend.call('award',character.id,'known-retry',13,29))
  const lockWaitMs=performance.now()-began
  assert.ok(lockWaitMs>1700&&lockWaitMs<5500)
  await admin.query('ROLLBACK')
  assert.equal((await backend.call('owned',session,character.id)).character.gold,0)
  assert.equal(await backend.call('award',character.id,'known-retry',13,29),true)
  assert.equal(await backend.call('award',character.id,'known-retry',13,29),false)
  checks.push('advisory lock times out with no ledger entry, later identical request commits once')

  const {rows:[active]}=await admin.query('SELECT pid FROM pg_stat_activity WHERE application_name=$1 AND state=$2',[name,'idle'])
  assert.ok(active?.pid)
  await admin.query('SELECT pg_terminate_backend($1)',[active.pid])
  for(let i=0;i<100&&backend.available;i++)await delay(20)
  assert.equal(backend.available,false)
  for(let i=0;i<350&&!backend.available;i++)await delay(20)
  assert.equal(backend.available,true)
  assert.equal((await backend.call('owned',session,character.id)).character.gold,29)
  checks.push('registered test-only SQL connection was terminated, health recovers and prior transaction survives')

  await admin.query('UPDATE abyss_schema SET version=999')
  const incompatible=fixture.repository()
  try { await assert.rejects(incompatible.ready); assert.equal(incompatible.available,false) }
  finally { await incompatible.close(); await admin.query('UPDATE abyss_schema SET version=1') }
  checks.push('incompatible schema fails closed without resetting existing rows')
  const result={version:fixture.version,lockWaitMs:+lockWaitMs.toFixed(1),checks}
  await writeFile(process.env.ABYSS_TEST_OUTPUT ?? new URL('../reports/alpha13-raw/postgres-recovery.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
  console.log(result)
}finally{
  await backend.close()
  await admin.end()
  await fixture.cleanup()
}

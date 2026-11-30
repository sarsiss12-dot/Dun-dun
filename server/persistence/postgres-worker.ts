import { parentPort, workerData } from 'node:worker_threads'
import pg, { type PoolClient } from 'pg'
import { databaseOperations } from './database-operations.js'
import type { DatabaseRequest } from './database.js'
import { LOCK_DATABASE, migratePostgres } from './postgres-schema.js'
import type { SqlConnection } from './sql-connection.js'

const port = parentPort!
const pool = new pg.Pool({ connectionString: workerData, max: 2, connectionTimeoutMillis: 3000,
  idleTimeoutMillis: 15_000, query_timeout:5000, application_name: 'abyss' })
let unavailable=false
function health(available:boolean) {
  unavailable=!available
  port.postMessage({ available })
}
pool.on('error', () => health(false))

function sql(client: PoolClient): SqlConnection {
  // Repository statements use ? only for parameter slots. Input values are always sent separately.
  function placeholders(query: string) {
    let position = 0
    return query.replace(/\?/g, () => '$' + ++position)
  }
  return {
    worldOrder:'ordinal',
    async get(query, ...args) { return (await client.query(placeholders(query), args)).rows[0] },
    async all(query, ...args) { return (await client.query(placeholders(query), args)).rows },
    async run(query, ...args) { return { changes: (await client.query(placeholders(query), args)).rowCount ?? 0 } },
  }
}

async function transaction<T>(run: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect()
  let discard = false
  try {
    await client.query('BEGIN ISOLATION LEVEL READ COMMITTED')
    // Cross-profile trades and the shared stash serialize with run checkpoints. Lock wait and SQL are bounded.
    await client.query("SET LOCAL lock_timeout = '2500ms'; SET LOCAL statement_timeout = '4000ms'")
    await client.query(LOCK_DATABASE)
    const value = await run(client)
    await client.query('COMMIT')
    return value
  } catch (error) {
    try { await client.query('ROLLBACK') } catch { discard = true }
    throw error
  } finally { client.release(discard) }
}

try {
  await transaction(migratePostgres)
} catch {
  await pool.end()
  port.postMessage({ ready: false })
  port.close()
  process.exit(0)
}
let checking=false
const ping=setInterval(async()=>{
  if(!unavailable||checking)return
  checking=true
  try {
    await pool.query('SELECT 1')
    if(unavailable)health(true)
  }catch { /* Health remains unavailable until a database connection succeeds. */ }
  finally{checking=false}
},5000)
ping.unref()
let queue = Promise.resolve()
port.on('message', (request: DatabaseRequest | null) => {
  queue = queue.then(async () => {
    if (!request) { clearInterval(ping); await pool.end(); port.close(); return }
    const { id, op, args } = request
    try {
      const value = await transaction(client => {
        const run = databaseOperations(sql(client))[op] as (...args: unknown[]) => Promise<unknown>
        return run(...args)
      })
      unavailable=false
      port.postMessage({ id, value, available: true })
    } catch (error) {
      const code = (error as { code?: string })?.code
      const available = code && (/^08|^57P0|^(ECONN|ENET|EHOST|ETIMEDOUT)/.test(code)) ? false : undefined
      if(available===false)unavailable=true
      port.postMessage({ id, error: true, available })
    }
  })
})
port.postMessage({ ready: true })

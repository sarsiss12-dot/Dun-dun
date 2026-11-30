import { migrateExpeditions } from './schema6.js'
import { databaseOperations } from './database-operations.js'
import { DatabaseSync } from 'node:sqlite'
import { parentPort, workerData } from 'node:worker_threads'
import type { DatabaseRequest } from './database.js'
import type { SqlConnection } from './sql-connection.js'

const port = parentPort!
const db = new DatabaseSync(workerData)
const sql: SqlConnection = {
  worldOrder: 'rowid',
  async get(query, ...args) { return db.prepare(query).get(...args) },
  async all(query, ...args) { return db.prepare(query).all(...args) },
  async run(query, ...args) { return { changes: Number(db.prepare(query).run(...args).changes) } },
}

db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=3000;')
db.exec('BEGIN IMMEDIATE')
try {
  const version = db.prepare('PRAGMA user_version').get()?.user_version
  if (version !== 0 && version !== 1 && version !== 2 && version !== 3) throw new Error('Veritabanı şeması desteklenmiyor.')
  if (version === 0) db.exec(`
    CREATE TABLE profiles (
      id TEXT PRIMARY KEY, account TEXT NOT NULL UNIQUE, recovery TEXT NOT NULL UNIQUE
    ) STRICT;
    CREATE TABLE sessions (
      token TEXT PRIMARY KEY, profile TEXT NOT NULL REFERENCES profiles(id), expires INTEGER NOT NULL
    ) STRICT;
    CREATE TABLE characters (
      id TEXT PRIMARY KEY, profile TEXT NOT NULL REFERENCES profiles(id), slot INTEGER NOT NULL CHECK(slot BETWEEN 0 AND 2),
      revision INTEGER NOT NULL, body TEXT NOT NULL CHECK(json_valid(body)), UNIQUE(profile, slot)
    ) STRICT;
    CREATE TABLE rewards (
      character TEXT NOT NULL REFERENCES characters(id), event TEXT NOT NULL, xp INTEGER NOT NULL, gold INTEGER NOT NULL,
      PRIMARY KEY(character, event)
    ) STRICT;
    PRAGMA user_version=1;
  `)
  if (version === 0 || version === 1) db.exec(`
    CREATE TABLE worlds (
      id TEXT PRIMARY KEY, profile TEXT NOT NULL REFERENCES profiles(id), revision INTEGER NOT NULL,
      body TEXT NOT NULL CHECK(json_valid(body))
    ) STRICT;
    CREATE INDEX world_owner ON worlds(profile);
    CREATE TABLE cleared_runs (
      world TEXT NOT NULL REFERENCES worlds(id), run TEXT NOT NULL, depth INTEGER NOT NULL, PRIMARY KEY(world,run)
    ) STRICT;
    PRAGMA user_version=2;
  `)
  if (version !== 3) migrateExpeditions(db)
  db.exec('COMMIT')
} catch (error) {
  db.exec('ROLLBACK')
  throw error
}
const operations = databaseOperations(sql)
let queue = Promise.resolve()
port.on('message', (request: DatabaseRequest | null) => {
  queue = queue.then(async () => {
    if (!request) { db.close(); port.close(); return }
    const { id, op, args } = request
    try {
      db.exec('BEGIN IMMEDIATE')
      const run = operations[op] as (...args: unknown[]) => Promise<unknown>
      const value = await run(...args)
      db.exec('COMMIT')
      port.postMessage({ id, value })
    } catch {
      if (db.isTransaction) db.exec('ROLLBACK')
      port.postMessage({ id, error: true })
    }
  })
})
port.postMessage({ ready: true })

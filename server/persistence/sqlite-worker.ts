import { migrateExpeditions } from './schema6.js'
import { durableOperations } from './durable-operations.js'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { parentPort, workerData } from 'node:worker_threads'
import { levelForXp } from '../../shared/rpg/progression.js'
import { DUNGEON_VERSION } from '../../shared/world/dungeon.js'
import { newCharacter, validName, type Character, type World } from '../../shared/rpg/save.js'
import type { DatabaseOperations, DatabaseRequest, StoredCharacter, StoredWorld } from './database.js'

const port = parentPort!
const db = new DatabaseSync(workerData)
const key = () => randomBytes(32).toString('base64url')
const digest = (value: string) => createHash('sha256').update(value).digest('hex')
const lifetime = 30 * 24 * 3600 * 1000

function transaction<T>(run: () => T): T {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = run()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=3000;')
transaction(() => {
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
})
const profileFor = (session: string) => db.prepare('SELECT profile FROM sessions WHERE token=? AND expires>?')
  .get(digest(session), Date.now())?.profile as string | undefined
function addSession(profile: string) {
  const session = key()
  db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now())
  db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(session), profile, Date.now() + lifetime)
  return session
}
const stored = (row: Record<string, unknown>): StoredCharacter =>
  ({ character: JSON.parse(row.body as string) as Character, revision: row.revision as number })

const persistedWorld = (row: Record<string, unknown>): StoredWorld =>
  ({ world:JSON.parse(row.body as string) as World, revision:row.revision as number })

const durable = durableOperations(db,transaction,profileFor)
const operations: DatabaseOperations = {
  ...durable,
  signup: () => transaction(() => {
    const profile = randomUUID(), recovery = key()
    db.prepare('INSERT INTO profiles VALUES(?,?,?)').run(profile, randomUUID(), digest(recovery))
    return { session: addSession(profile), recovery }
  }),
  signIn: (recovery, previous) => transaction(() => {
    const profile = db.prepare('SELECT id FROM profiles WHERE recovery=?').get(digest(recovery))?.id
    if (typeof profile !== 'string') return
    if (previous) db.prepare('DELETE FROM sessions WHERE token=?').run(digest(previous))
    return addSession(profile)
  }),
  revoke: session => { db.prepare('DELETE FROM sessions WHERE token=?').run(digest(session)) },
  list: session => {
    const profile = profileFor(session)
    return profile ? db.prepare('SELECT body, revision FROM characters WHERE profile=? ORDER BY slot').all(profile).map(stored) : undefined
  },
  create: (session, draft) => transaction(() => {
    const profile = profileFor(session)
    if (!profile) return
    const occupied = db.prepare('SELECT slot FROM characters WHERE profile=?').all(profile)
    const slot = [0,1,2].find(candidate => !occupied.some(row => row.slot === candidate))
    if (slot === undefined) return
    const character = newCharacter(randomUUID(), profile, draft.name, draft.race, draft.root, draft.look)
    db.prepare('INSERT INTO characters VALUES(?,?,?,?,?)').run(character.id, profile, slot, 0, JSON.stringify(character))
    for (const item of Object.values(character.gear)) db.prepare('INSERT INTO item_locations VALUES(?,?,NULL)').run(item.id,character.id)
    return { character, revision: 0 }
  }),
  owned: (session, id) => {
    const profile = profileFor(session)
    if (!profile) return
    const row = db.prepare('SELECT body, revision FROM characters WHERE profile=? AND id=?').get(profile, id)
    return row && stored(row)
  },
  worlds: session => {
    const profile = profileFor(session)
    return profile ? db.prepare('SELECT body, revision FROM worlds WHERE profile=? ORDER BY rowid').all(profile).map(persistedWorld) : undefined
  },
  createWorld: (session,draft) => transaction(() => {
    const profile = profileFor(session)
    if (!profile || !validName(draft.name) || Number(db.prepare('SELECT count(*) AS count FROM worlds WHERE profile=?').get(profile)?.count) >= 20) return
    const world: World = { v:1,id:randomUUID(),name:draft.name.trim(),seed:draft.seed ?? randomBytes(4).readUInt32LE(),
      options:draft.options,generator:DUNGEON_VERSION,depth:0,wins:0 }
    db.prepare('INSERT INTO worlds VALUES(?,?,?,?)').run(world.id,profile,0,JSON.stringify(world))
    return {world,revision:0}
  }),
  ownedWorld: (session,id) => {
    const profile = profileFor(session)
    if (!profile) return
    const row = db.prepare('SELECT body, revision FROM worlds WHERE profile=? AND id=?').get(profile,id)
    return row && persistedWorld(row)
  },
  finishWorld: (id,run,depth) => transaction(() => {
    const row = db.prepare('SELECT body, revision FROM worlds WHERE id=?').get(id)
    if (!row) throw new Error('Dünya bulunamadı.')
    const { world, revision } = persistedWorld(row)
    if (world.depth !== depth || !db.prepare('INSERT INTO cleared_runs VALUES(?,?,?) ON CONFLICT DO NOTHING').run(id,run,depth).changes) return false
    world.depth++
    world.wins++
    if (!db.prepare('UPDATE worlds SET revision=revision+1, body=? WHERE id=? AND revision=?').run(JSON.stringify(world),id,revision).changes)
      throw new Error('Dünya değişti.')
    return true
  }),
  award: (id, event, xp, gold) => transaction(() => {
    if (!Number.isSafeInteger(xp) || !Number.isSafeInteger(gold) || xp < 0 || gold < 0) throw new Error('Geçersiz ödül.')
    const record = db.prepare('SELECT body, revision FROM characters WHERE id=?').get(id)
    if (!record) throw new Error('Karakter bulunamadı.')
    if (!db.prepare('INSERT INTO rewards VALUES(?,?,?,?) ON CONFLICT DO NOTHING').run(id, event, xp, gold).changes) return false
    const { character, revision } = stored(record)
    const level = levelForXp(character.xp)
    character.xp = Math.min(100_000_000, character.xp + xp)
    character.sp += (levelForXp(character.xp) - level) * 2
    character.gold = Math.min(100_000_000, character.gold + gold)
    character.updated = Date.now()
    if (!db.prepare('UPDATE characters SET body=?, revision=revision+1 WHERE id=? AND revision=?')
      .run(JSON.stringify(character), id, revision).changes) throw new Error('Kayıt değişti.')
    return true
  })
}
port.on('message', (request: DatabaseRequest | null) => {
  if (!request) { db.close(); port.close(); return }
  const { id, op, args } = request
  try {
    const run = operations[op] as (...args: unknown[]) => unknown
    port.postMessage({ id, value: run(...args) })
  } catch { port.postMessage({ id, error: true }) }
})
port.postMessage({ ready: true })

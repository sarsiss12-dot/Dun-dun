import { durableOperations } from './durable-operations.js'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { levelForXp } from '../../shared/rpg/progression.js'
import { DUNGEON_VERSION } from '../../shared/world/dungeon.js'
import { newCharacter, validName, type Character, type World } from '../../shared/rpg/save.js'
import type { DatabaseOperations, StoredCharacter, StoredWorld } from './database.js'
import type { SqlConnection } from './sql-connection.js'

const key = () => randomBytes(32).toString('base64url')
const digest = (value: string) => createHash('sha256').update(value).digest('hex')
const lifetime = 30 * 24 * 3600 * 1000

export function databaseOperations(db: SqlConnection): DatabaseOperations {
  const profileFor = async (session: string) => (await db.get('SELECT profile FROM sessions WHERE token=? AND expires>?', digest(session), Date.now()))?.profile as string | undefined
  async function addSession(profile: string) {
    const session = key()
    await db.run('DELETE FROM sessions WHERE expires<=?', Date.now())
    await db.run('INSERT INTO sessions VALUES(?,?,?)', digest(session), profile, Date.now() + lifetime)
    return session
  }
  const stored = (row: Record<string, unknown>): StoredCharacter =>
    ({ character: JSON.parse(row.body as string) as Character, revision: row.revision as number })

  const persistedWorld = (row: Record<string, unknown>): StoredWorld =>
    ({ world:JSON.parse(row.body as string) as World, revision:row.revision as number })

  const durable = durableOperations(db, profileFor)
  return {
    ...durable,
    signup: async () => {
      const profile = randomUUID(), recovery = key()
      await db.run('INSERT INTO profiles VALUES(?,?,?)', profile, randomUUID(), digest(recovery))
      return { session: await addSession(profile), recovery }
    },
    signIn: async (recovery, previous) => {
      const profile = (await db.get('SELECT id FROM profiles WHERE recovery=?', digest(recovery)))?.id
      if (typeof profile !== 'string') return
      if (previous) await db.run('DELETE FROM sessions WHERE token=?', digest(previous))
      return addSession(profile)
    },
    revoke: async session => { await db.run('DELETE FROM sessions WHERE token=?', digest(session)) },
    list: async session => {
      const profile = await profileFor(session)
      return profile ? (await db.all('SELECT body, revision FROM characters WHERE profile=? ORDER BY slot', profile)).map(stored) : undefined
    },
    create: async (session, draft) => {
      const profile = await profileFor(session)
      if (!profile) return
      const occupied = await db.all('SELECT slot FROM characters WHERE profile=?', profile)
      const slot = [0,1,2].find(candidate => !occupied.some(row => row.slot === candidate))
      if (slot === undefined) return
      const character = newCharacter(randomUUID(), profile, draft.name, draft.race, draft.root, draft.look)
      await db.run('INSERT INTO characters VALUES(?,?,?,?,?)', character.id, profile, slot, 0, JSON.stringify(character))
      for (const item of Object.values(character.gear)) await db.run('INSERT INTO item_locations VALUES(?,?,NULL)', item.id,character.id)
      return { character, revision: 0 }
    },
    owned: async (session, id) => {
      const profile = await profileFor(session)
      if (!profile) return
      const row = await db.get('SELECT body, revision FROM characters WHERE profile=? AND id=?', profile, id)
      return row && stored(row)
    },
    worlds: async session => {
      const profile = await profileFor(session)
      return profile ? (await db.all(`SELECT body, revision FROM worlds WHERE profile=? ORDER BY ${db.worldOrder}`, profile)).map(persistedWorld) : undefined
    },
    createWorld: async (session,draft) => {
      const profile = await profileFor(session)
      if (!profile || !validName(draft.name) || Number((await db.get('SELECT count(*) AS count FROM worlds WHERE profile=?', profile))?.count) >= 20) return
      const world: World = { v:1,id:randomUUID(),name:draft.name.trim(),seed:draft.seed ?? randomBytes(4).readUInt32LE(),
        options:draft.options,generator:DUNGEON_VERSION,depth:0,wins:0 }
      await db.run('INSERT INTO worlds(id,profile,revision,body) VALUES(?,?,?,?)', world.id,profile,0,JSON.stringify(world))
      return {world,revision:0}
    },
    ownedWorld: async (session,id) => {
      const profile = await profileFor(session)
      if (!profile) return
      const row = await db.get('SELECT body, revision FROM worlds WHERE profile=? AND id=?', profile,id)
      return row && persistedWorld(row)
    },
    finishWorld: async (id,run,depth) => {
      const row = await db.get('SELECT body, revision FROM worlds WHERE id=?', id)
      if (!row) throw new Error('Dünya bulunamadı.')
      const { world, revision } = persistedWorld(row)
      if (world.depth !== depth || !(await db.run('INSERT INTO cleared_runs VALUES(?,?,?) ON CONFLICT DO NOTHING', id,run,depth)).changes) return false
      world.depth++
      world.wins++
      if (!(await db.run('UPDATE worlds SET revision=revision+1, body=? WHERE id=? AND revision=?', JSON.stringify(world),id,revision)).changes)
        throw new Error('Dünya değişti.')
      return true
    },
    award: async (id, event, xp, gold) => {
      if (!Number.isSafeInteger(xp) || !Number.isSafeInteger(gold) || xp < 0 || gold < 0) throw new Error('Geçersiz ödül.')
      const record = await db.get('SELECT body, revision FROM characters WHERE id=?', id)
      if (!record) throw new Error('Karakter bulunamadı.')
      if (!(await db.run('INSERT INTO rewards VALUES(?,?,?,?) ON CONFLICT DO NOTHING', id, event, xp, gold)).changes) return false
      const { character, revision } = stored(record)
      const level = levelForXp(character.xp)
      character.xp = Math.min(100_000_000, character.xp + xp)
      character.sp += (levelForXp(character.xp) - level) * 2
      character.gold = Math.min(100_000_000, character.gold + gold)
      character.updated = Date.now()
      if (!(await db.run('UPDATE characters SET body=?, revision=revision+1 WHERE id=? AND revision=?', JSON.stringify(character), id, revision)).changes) throw new Error('Kayıt değişti.')
      return true
    }
  }
}

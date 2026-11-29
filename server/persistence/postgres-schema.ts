import type { PoolClient } from 'pg'

const SCHEMA = 1

// The worker takes the same database-scoped transaction lock before migration and gameplay operations.
export const LOCK_DATABASE = 'SELECT pg_advisory_xact_lock(1765779279, 942044161)'

export async function migratePostgres(client: PoolClient) {
  await client.query(`CREATE TABLE IF NOT EXISTS abyss_schema (
    singleton boolean PRIMARY KEY CHECK (singleton), version integer NOT NULL
  )`)
  const { rows } = await client.query<{ version: number }>('SELECT version FROM abyss_schema')
  if (rows[0]?.version === SCHEMA) return
  if (rows.length) throw new Error('PostgreSQL şeması desteklenmiyor.')
  await client.query(`
    CREATE TABLE profiles (id text PRIMARY KEY, account text NOT NULL UNIQUE, recovery text NOT NULL UNIQUE);
    CREATE TABLE sessions (token text PRIMARY KEY, profile text NOT NULL REFERENCES profiles(id), expires bigint NOT NULL);
    CREATE INDEX session_expiry ON sessions(expires);
    CREATE TABLE characters (
      id text PRIMARY KEY, profile text NOT NULL REFERENCES profiles(id), slot integer NOT NULL CHECK (slot BETWEEN 0 AND 2),
      revision integer NOT NULL CHECK (revision >= 0), body text NOT NULL CHECK (jsonb_typeof(body::jsonb) = 'object'), UNIQUE(profile, slot)
    );
    CREATE TABLE rewards (
      character text NOT NULL REFERENCES characters(id), event text NOT NULL, xp integer NOT NULL CHECK (xp >= 0),
      gold integer NOT NULL CHECK (gold >= 0), PRIMARY KEY(character, event)
    );
    CREATE TABLE worlds (
      id text PRIMARY KEY, profile text NOT NULL REFERENCES profiles(id), revision integer NOT NULL CHECK (revision >= 0),
      body text NOT NULL CHECK (jsonb_typeof(body::jsonb) = 'object'), ordinal bigint GENERATED ALWAYS AS IDENTITY
    );
    CREATE INDEX world_owner ON worlds(profile, ordinal);
    CREATE TABLE cleared_runs (
      world text NOT NULL REFERENCES worlds(id), run text NOT NULL, depth integer NOT NULL CHECK (depth >= 0), PRIMARY KEY(world, run)
    );
    CREATE TABLE expeditions (
      id text PRIMARY KEY, room text NOT NULL, world text NOT NULL REFERENCES worlds(id), revision integer NOT NULL CHECK (revision > 0),
      owner text NOT NULL, until bigint NOT NULL, active integer NOT NULL CHECK(active IN(0,1)),
      current text NOT NULL CHECK (jsonb_typeof(current::jsonb) = 'object'), previous text CHECK (jsonb_typeof(previous::jsonb) = 'object')
    );
    CREATE UNIQUE INDEX active_expedition_room ON expeditions(room) WHERE active=1;
    CREATE UNIQUE INDEX active_expedition_world ON expeditions(world) WHERE active=1;
    CREATE TABLE expedition_players (
      character text PRIMARY KEY REFERENCES characters(id), expedition text NOT NULL REFERENCES expeditions(id)
    );
    CREATE INDEX expedition_roster ON expedition_players(expedition);
    CREATE TABLE stashes (profile text PRIMARY KEY REFERENCES profiles(id), body text NOT NULL CHECK(jsonb_typeof(body::jsonb) = 'array'));
    CREATE TABLE item_locations (
      item text PRIMARY KEY, character text REFERENCES characters(id), profile text REFERENCES profiles(id),
      CHECK ((character IS NULL) <> (profile IS NULL))
    );
    CREATE INDEX item_character ON item_locations(character);
    CREATE INDEX item_stash ON item_locations(profile);
    CREATE TABLE economy_events (id text PRIMARY KEY, actor text NOT NULL REFERENCES characters(id), fingerprint text NOT NULL);
  `)
  await client.query('INSERT INTO abyss_schema VALUES(true,$1)', [SCHEMA])
}

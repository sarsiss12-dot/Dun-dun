import type { DatabaseSync } from 'node:sqlite'
import type { Character } from '../../shared/rpg/save.js'

export function migrateExpeditions(db:DatabaseSync) {
  db.exec(`
    CREATE TABLE expeditions (
      id TEXT PRIMARY KEY, room TEXT NOT NULL, world TEXT NOT NULL REFERENCES worlds(id), revision INTEGER NOT NULL,
      owner TEXT NOT NULL, until INTEGER NOT NULL, active INTEGER NOT NULL CHECK(active IN(0,1)),
      current TEXT NOT NULL CHECK(json_valid(current)), previous TEXT CHECK(previous IS NULL OR json_valid(previous))
    ) STRICT;
    CREATE UNIQUE INDEX active_expedition_room ON expeditions(room) WHERE active=1;
    CREATE UNIQUE INDEX active_expedition_world ON expeditions(world) WHERE active=1;
    CREATE TABLE expedition_players (
      character TEXT PRIMARY KEY REFERENCES characters(id), expedition TEXT NOT NULL REFERENCES expeditions(id)
    ) STRICT;
    CREATE INDEX expedition_roster ON expedition_players(expedition);
    CREATE TABLE stashes (
      profile TEXT PRIMARY KEY REFERENCES profiles(id), body TEXT NOT NULL CHECK(json_valid(body))
    ) STRICT;
    CREATE TABLE item_locations (
      item TEXT PRIMARY KEY, character TEXT REFERENCES characters(id), profile TEXT REFERENCES profiles(id),
      CHECK((character IS NULL) != (profile IS NULL))
    ) STRICT;
    CREATE INDEX item_character ON item_locations(character);
    CREATE INDEX item_stash ON item_locations(profile);
    CREATE TABLE economy_events (id TEXT PRIMARY KEY, actor TEXT NOT NULL REFERENCES characters(id), fingerprint TEXT NOT NULL) STRICT;
    PRAGMA user_version=3;
  `)
  const insert=db.prepare('INSERT INTO item_locations VALUES(?,?,NULL)')
  for(const entry of db.prepare('SELECT body FROM characters').all()){
    const character=JSON.parse(entry.body as string) as Character
    for(const item of [...Object.values(character.gear),...character.bag]) insert.run(item.id,character.id)
  }
}

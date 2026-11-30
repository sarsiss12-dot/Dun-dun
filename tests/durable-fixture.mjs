import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import pg from 'pg'
import { Database } from '../dist/server/server/persistence/database.js'

export async function durableFixture(path) {
  if (!process.env.ABYSS_TEST_DATABASE_URL) return {
    driver: 'sqlite', environment: { ABYSS_DB_PATH: path, DATABASE_URL: undefined },
    repository: () => new Database(path), version: 'sqlite', cleanup: async () => {},
    async query(sql, values = []) {
      const control = new DatabaseSync(path)
      try { return values.length ? control.prepare(sql).all(...values) : (control.exec(sql), []) }
      finally { control.close() }
    },
    async rejectCharacterUpdate(id) {
      const trigger = id ? `WHEN OLD.id='${id}'` : ''
      await this.query(`CREATE TRIGGER fixture_reject BEFORE UPDATE ON characters ${trigger}
        BEGIN SELECT RAISE(ABORT, 'fixture rollback'); END;`)
      return () => this.query('DROP TRIGGER fixture_reject')
    }
  }
  const schema = 'abyss_test_' + randomUUID().replaceAll('-', '')
  const control = new pg.Pool({ connectionString: process.env.ABYSS_TEST_DATABASE_URL, max:1, connectionTimeoutMillis:3000 })
  let version
  try {
    await control.query('CREATE SCHEMA ' + schema)
    const result = await control.query('SHOW server_version')
    version = result.rows[0].server_version
  } catch (error) { await control.end(); throw error }
  const url = new URL(process.env.ABYSS_TEST_DATABASE_URL)
  const options = url.searchParams.get('options')
  url.searchParams.set('options', (options ? options + ' ' : '') + '-csearch_path=' + schema)
  const scoped = new pg.Pool({ connectionString:url.href, max:1, connectionTimeoutMillis:3000 })
  return {
    driver:'postgres', version, environment:{ DATABASE_URL:url.href, ABYSS_DB_PATH:undefined },
    repository: () => new Database(url.href, 'postgres'),
    async query(sql, values = []) {
      let i = 0
      return (await scoped.query(sql.replace(/\?/g, () => '$' + ++i), values)).rows
    },
    async rejectCharacterUpdate(id) {
      await this.query(`CREATE FUNCTION fixture_reject() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
        ${id ? `IF OLD.id <> '${id}' THEN RETURN NEW; END IF;` : ''}
        RAISE EXCEPTION 'fixture rollback'; END; $$;
        CREATE TRIGGER fixture_reject BEFORE UPDATE ON characters FOR EACH ROW EXECUTE FUNCTION fixture_reject();`)
      return () => this.query('DROP TRIGGER fixture_reject ON characters; DROP FUNCTION fixture_reject();')
    },
    async cleanup() {
      await scoped.end()
      try { await control.query('DROP SCHEMA ' + schema + ' CASCADE') }
      finally { await control.end() }
    }
  }
}

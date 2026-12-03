import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { production } from './browser-support.mjs'
import { verifyCoop } from './coop-support.mjs'
const server = await production()
try {
  const health = await (await fetch(server.url + '/health')).json()
  assert.deepEqual(health, { status: 'ok', version: '0.1.0-alpha.11', protocol: 7, persistence: 'temporary' })
  const result = await verifyCoop(server.url)
  console.log(JSON.stringify(result, null, 2))
  await writeFile(new URL('../reports/alpha9-coop-tests.json', import.meta.url), JSON.stringify(result, null, 2) + '\n')
} finally { assert.deepEqual(await server.stop(), [0, null]) }

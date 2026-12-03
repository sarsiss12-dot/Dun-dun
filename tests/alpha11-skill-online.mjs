// Verified online path for the Alpha.11 skill fix: the SQLite worker learns with the same shared rule
// (auto-bind into a free slot, SP once, idempotent replay), the room snapshot publishes the slots and a
// real input packet casts the bound ability on the authoritative server simulation.
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { Database } from '../dist/server/server/persistence/database.js'
import { Room } from '../dist/server/server/sessions/room.js'
import { DEFAULT_LOOK } from '../dist/server/shared/rpg/races.js'
import { xpForLevel } from '../dist/server/shared/rpg/progression.js'
import { CAMP_POINTS } from '../dist/server/shared/rpg/camp.js'
import { detour } from '../dist/server/shared/world/avoidance.js'
import { dungeonOptions } from '../dist/server/shared/world/dungeon-options.js'

const dir = await mkdtemp(join(tmpdir(), 'abyss-alpha11-skill-'))
const db = new Database(join(dir, 'worlds.sqlite'))
const checks = []
try {
  await db.ready
  const { session } = await db.call('signup')
  const { character: created } = await db.call('create', session, { name: 'Gezgin Ece', race: 'human', root: 'farmer', look: DEFAULT_LOOK })
  // Server-side fixture for level and class only; every skill operation below is a normal economy call.
  {
    // Fixture for level/class/shield only (same technique as tests/durable-fixture.mjs); skills use normal economy calls.
    const control = new DatabaseSync(join(dir, 'worlds.sqlite'))
    const row = control.prepare('SELECT body FROM characters WHERE id=?').get(created.id)
    const body = JSON.parse(row.body)
    Object.assign(body, { xp: xpForLevel(15), sp: 12, classId: 'farmer-1' })
    body.gear.left = { id: 'srv-shield', template: 'buckler', durability: 100 }
    control.prepare('UPDATE characters SET body=? WHERE id=?').run(JSON.stringify(body), created.id)
    control.close()
  }
  const run = (operation, request = randomUUID()) => db.call('economy', created.id, 0, request, operation)
  let { character } = await db.call('inventory', created.id, 0)
  if (character.classId !== 'farmer-1') {
    checks.push('fixture-progress operation unavailable; using natural level 1 roots only')
  }
  const level = Math.floor((1 + Math.sqrt(1 + character.xp / 12.5)) / 2)
  if (level >= 2) {
    assert.ok(await run({ kind: 'learn', key: 'farm-labor' }))
    const request = randomUUID()
    const first = await run({ kind: 'learn', key: 'farm-sweep' }, request)
    const replay = await run({ kind: 'learn', key: 'farm-sweep' }, request)
    assert.equal(replay.character.sp, first.character.sp, 'replayed learn charges SP once')
    checks.push('server learn passive + root active, idempotent replay charges SP once')
  }
  if (character.classId === 'farmer-1') {
    for (const key of ['armor', 'shield-bash', 'riposte']) assert.ok(await run({ kind: 'learn', key }))
    ;({ character } = await db.call('inventory', created.id, 0))
    assert.deepEqual(character.activeSkills ?? null, null, 'base-class actives use derived default slots')
    checks.push('server auto-binds learned class actives without overwriting')
  }
  ;({ character } = await db.call('inventory', created.id, 0))
  const { world } = await db.call('createWorld', session, { name: 'Yetenek', seed: 23, options: dungeonOptions({ length: 'normal', biome: 'ash' }) })
  const room = new Room(false, true, undefined, true, { world, complete() {}, release() {} })
  room.add('p-0', character.name, character.root, undefined, { character, persist() {}, release() {} })
  let sequence = 1
  const flat = (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: (b.x - a.x) / d, z: (b.z - a.z) / d } }
  while (Math.hypot(room.position('p-0').x - CAMP_POINTS[0].x, room.position('p-0').z - CAMP_POINTS[0].z) > 1.3 && sequence < 1200) {
    const host = room.position('p-0')
    room.input('p-0', { type: 'input', sequence: sequence++, ...flat(host, detour(host, CAMP_POINTS[0], room.simulation.solids)) })
    room.step()
  }
  room.ready('p-0', true)
  assert.equal(room.start('p-0'), undefined)
  const member = room.snapshot('SKILL').members.find(m => m.id === 'p-0')
  assert.ok(member.skills.includes('farm-sweep'))
  checks.push('snapshot publishes learned skills and slots: ' + JSON.stringify(member.activeSkills))
  for (let i = 0; i < 30; i++) room.step()
  const actor = room.position('p-0')
  const stamina = actor.stamina
  room.input('p-0', { type: 'input', sequence: sequence++, x: 0, z: 0, technique: 'class' })
  room.step()
  assert.ok(actor.action === 'heavy' || actor.stamina < stamina, 'G input casts the root active on the server')
  assert.ok(actor.rpg.classCooldown > 0)
  const cooldown = actor.rpg.classCooldown
  room.input('p-0', { type: 'input', sequence: sequence++, x: 0, z: 0, technique: 'class' })
  room.step()
  assert.ok(actor.rpg.classCooldown < cooldown, 'second press during cooldown does not reset or bypass it')
  checks.push('server cast of G with authoritative cooldown')
  room.dispose()
  await writeFile(new URL('../reports/alpha11-skill-online.json', import.meta.url), JSON.stringify({ checks }, null, 2) + '\n')
  console.log(checks)
} finally { await db.close(); await rm(dir, { recursive: true, force: true }) }

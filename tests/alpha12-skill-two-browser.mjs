// Alpha.12 P0 skill/HUD regression, real two-browser host/guest path on the verified (SQLite) server:
// learn at the Abyss teacher → auto-bind → full-slot choice with a confirming tap → portal → touch tap →
// authoritative effect and cooldown (server skillTimers) → socket drop → resume → slots and cast restored.
// Then 740/844/915 landscape, fullscreen + standalone (PWA) display-mode emulation, and three fingers
// (hybrid joystick + camera drag + skill) on the guest.
//   npm run build && CHROMIUM_PATH=/opt/pw-browsers/chromium node tests/alpha12-skill-two-browser.mjs
// Fixture: level 15, 12 SP, class Savaşçı (farmer-1) and a buckler written to SQLite before the room, the
// same technique as tests/alpha11-skill-online.mjs. Learning, binding, room, portal and casts use the UI.
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { browser, production } from './browser-support.mjs'
import { until } from './coop-support.mjs'
import { xpForLevel } from '../dist/server/shared/rpg/progression.js'

const temp = await mkdtemp(join(tmpdir(), 'abyss-a12-skill-'))
const dbPath = join(temp, 'worlds.db')
const app = await production(process.cwd(), { ABYSS_DB_PATH: dbPath })
const chromium = await browser()
const out = new URL(process.env.ABYSS_SKILL_SHOTS ?? '../reports/screenshots-alpha12/skill-two-browser/', import.meta.url)
await mkdir(out, { recursive: true })
const result = { build: process.cwd(), fixture: 'Verified SQLite characters, level 15, 12 SP, class farmer-1, buckler. Everything else through the production UI.', steps: [], failures: [], issues: [], viewports: {} }
const step = (name, ok, detail) => { result.steps.push({ name, ok: Boolean(ok), ...(detail ? { detail } : {}) }); if (!ok) result.failures.push(name + (detail ? ': ' + detail : '')) }

async function open(name) {
  const page = await chromium.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
  page.on('pageerror', error => result.issues.push(name + ': ' + error.message))
  // Records sockets so the test can drop the live connection the way a network loss does.
  await page.addInitScript(() => {
    const Native = window.WebSocket
    window.__sockets = []
    window.WebSocket = class extends Native { constructor(...args) { super(...args); window.__sockets.push(this) } }
  })
  await page.goto(app.url + '/?capture', { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => Boolean(window.abyss))
  const id = await page.evaluate(async name => {
    const post = (path, body) => fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
    if (!(await post('/api/profile')).ok) throw new Error('profile')
    const created = await (await post('/api/characters', { name, race: 'human', root: 'farmer' })).json()
    return created.character.id
  }, name)
  const control = new DatabaseSync(dbPath)
  try {
    const body = JSON.parse(control.prepare('SELECT body FROM characters WHERE id=?').get(id).body)
    Object.assign(body, { xp: xpForLevel(15), sp: 12, classId: 'farmer-1' })
    body.gear.left = { id: 'fixture-buckler-' + name, template: 'buckler', durability: 100 }
    control.prepare('UPDATE characters SET body=? WHERE id=?').run(JSON.stringify(body), id)
  } finally { control.close() }
  return { page, id, name, shot: file => page.screenshot({ path: new URL(name + '-' + file + '.png', out).pathname }) }
}
const record = id => {
  const control = new DatabaseSync(dbPath)
  try { return JSON.parse(control.prepare('SELECT body FROM characters WHERE id=?').get(id).body) } finally { control.close() }
}
async function walkTo(page, x, z, radius = 1.1) {
  const prior = new Set()
  const deadline = performance.now() + 30_000
  try {
    while (performance.now() < deadline) {
      const { player, yaw } = await page.evaluate(() => window.abyss.state())
      const dx = x - player.x, dz = z - player.z
      if (Math.hypot(dx, dz) < radius) return
      const horizontal = -dx * Math.cos(yaw) + dz * Math.sin(yaw), vertical = dx * Math.sin(yaw) + dz * Math.cos(yaw)
      const next = new Set([Math.abs(vertical) > .28 && (vertical > 0 ? 'KeyW' : 'KeyS'), Math.abs(horizontal) > .28 && (horizontal > 0 ? 'KeyD' : 'KeyA')].filter(Boolean))
      for (const key of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) if (prior.has(key) !== next.has(key)) await (next.has(key) ? page.keyboard.down(key) : page.keyboard.up(key))
      prior.clear(); for (const key of next) prior.add(key)
      await new Promise(resolve => setTimeout(resolve, 110))
    }
    throw new Error('walk timeout ' + [x, z] + ' at ' + JSON.stringify((await page.evaluate(() => window.abyss.state())).player))
  } finally { for (const key of prior) await page.keyboard.up(key) }
}
async function visible(page, selector) {
  return page.evaluate(selector => {
    const node = document.querySelector(selector)
    if (!node || node.closest('[hidden]') || node.hidden) return { visible: false, reason: node ? 'hidden' : 'missing' }
    const box = node.getBoundingClientRect()
    if (box.width < 24 || box.height < 24) return { visible: false, reason: 'too small ' + box.width + 'x' + box.height }
    const inside = box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight
    const x = box.left + box.width / 2, y = box.top + box.height / 2, hit = document.elementFromPoint(x, y)
    const ok = inside && Boolean(hit && (hit === node || node.contains(hit)))
    return { visible: ok, reason: ok ? '' : !inside ? 'off-screen' : 'covered by ' + (hit?.className?.baseVal ?? hit?.className ?? hit?.tagName), box: { x, y, w: box.width, h: box.height } }
  }, selector)
}
const teacherRow = (page, id) => page.locator('dialog.online-economy[open] [data-skill="' + id + '"]')
async function learnOnline(page, id) {
  const row = teacherRow(page, id)
  await row.getByRole('button', { name: 'Öğren', exact: true }).click()
  await page.waitForFunction(id => {
    const dialog = document.querySelector('dialog.online-economy[open]')
    const row = dialog?.querySelector('[data-skill="' + id + '"]')
    return row && dialog.dataset.pending !== 'true' && ![...row.querySelectorAll('button')].some(button => button.textContent === 'Öğren')
  }, id, { timeout: 15_000 })
  return { kind: await row.getAttribute('data-kind'), slot: await row.getAttribute('data-slot') }
}
const bar = key => '.skill-bar [data-technique=' + key + ']'
async function tapAndCooldown(page, key, label) {
  const target = await visible(page, bar(key))
  step(label + ': ' + key + ' button hit-testable', target.visible, target.reason)
  if (!target.box) return false
  const before = await page.evaluate(() => window.abyss.state().player.stamina)
  await page.touchscreen.tap(target.box.x, target.box.y)
  const cast = await page.waitForFunction(stamina => { const p = window.abyss.state().player; return p.action === 'cast' || p.action === 'heavy' || p.stamina < stamina - 4 }, before, { timeout: 5000 }).then(() => true, () => false)
  // data-timer comes from the server snapshot (skillTimers) in online mode: authoritative cooldown.
  const timer = await page.waitForFunction(selector => /sn/.test(document.querySelector(selector)?.dataset.timer ?? ''), bar(key), { timeout: 5000 }).then(() => true, () => false)
  const label2 = await page.locator(bar(key)).getAttribute('data-timer')
  step(label + ': tap casts on the server', cast)
  step(label + ': authoritative cooldown on the button', timer, 'timer=' + label2)
  return cast && timer
}

let host, guest
try {
  let health = false
  await until(() => { if (!health) void fetch(app.url + '/health').then(r => r.json()).then(p => { health = p.persistence === 'ready' }); return health }, 'SQLite ready')
  host = await open('Ece'); guest = await open('Mert')
  // Host: verified character + own world → shared Abyss camp room.
  await host.page.locator('.menu [data-page=multiplayer]').first().click()
  await host.page.locator('.online-profile details summary').click()
  await host.page.locator('[name=online-character]').selectOption(host.id)
  await host.page.locator('[name=online-world-name]').fill('Kül Yolu')
  await host.page.locator('[data-profile=world]').click()
  await host.page.waitForFunction(() => document.querySelector('[name=online-world]')?.value.length === 36)
  await host.page.locator('[name=online-character]').selectOption(host.id)
  await host.page.locator('[data-action=create-room]').evaluate(el => el.click())
  await host.page.waitForFunction(() => window.abyss.state().room && window.abyss.state().members?.length === 1, undefined, { timeout: 30_000 })
  const code = (await host.page.evaluate(() => window.abyss.state())).room
  step('host opens a verified shared-camp room', await host.page.locator('.room-lobby').evaluate(el => el.classList.contains('shared-camp')))
  // Guest joins with their own verified character.
  await guest.page.locator('.menu [data-page=multiplayer]').first().click()
  await guest.page.locator('.online-profile details summary').click()
  await guest.page.locator('[name=online-character]').selectOption(guest.id)
  await guest.page.locator('dialog.information[open] input[name=room]').fill(code)
  await guest.page.locator('[data-action=connect]').evaluate(el => el.click())
  await host.page.waitForFunction(() => window.abyss.state().members?.length === 2, undefined, { timeout: 30_000 })
  step('guest joins the host room with a verified character', true)

  // Teacher: learn passive + root active + class actives; actives auto-bind to free Z/X.
  for (const player of [host, guest]) {
    await walkTo(player.page, 5.2, 5.5)
    await player.page.keyboard.press('e')
    await player.page.locator('dialog.online-economy[open]').getByRole('heading', { name: 'Büyü öğretmeni', exact: true }).waitFor({ timeout: 15_000 })
    const learned = {}
    for (const id of ['farm-labor', 'farm-sweep', 'armor', 'shield-bash', 'riposte']) learned[id] = await learnOnline(player.page, id)
    result[player.name + 'Learned'] = learned
    step(player.name + ': passive labelled, root on G, actives auto-bound to Z then X',
      learned['farm-labor'].kind === 'passive' && learned['farm-sweep'].slot === 'G' && learned['shield-bash'].slot === 'Z' && learned['riposte'].slot === 'X', JSON.stringify(learned))
    const saved = record(player.id)
    step(player.name + ': server charged SP once per learn and stored the skills', saved.sp === 12 - 7 && ['shield-bash', 'riposte'].every(id => saved.skills.includes(id)), 'sp=' + saved.sp)
    await player.shot('01-teacher')
  }
  // Full-slot choice on the guest: Z and X are full; putting the root technique on X needs a confirming tap.
  {
    const row = teacherRow(guest.page, 'farm-sweep')
    const replace = row.getByRole('button', { name: /^X · Değiştir/ })
    step('full X slot offers an explicit replace naming the current skill', await replace.textContent().then(t => /Karşı Saldırı/.test(t)))
    await replace.click()
    await guest.page.waitForTimeout(400)
    step('first tap does not overwrite (confirmation pending)', record(guest.id).activeSkills?.[1] !== 'farm-sweep' && await teacherRow(guest.page, 'riposte').getAttribute('data-slot') === 'X')
    await row.getByRole('button', { name: /Değiştirmeyi onayla/ }).click()
    await guest.page.waitForFunction(() => document.querySelector('dialog.online-economy[open] [data-skill="riposte"]')?.dataset.slot === '', undefined, { timeout: 15_000 })
    const stored = record(guest.id).activeSkills
    step('confirming tap binds X on the server, Z kept', stored?.[0] === 'shield-bash' && stored?.[1] === 'farm-sweep', JSON.stringify(stored))
    await guest.shot('02-replace-confirmed')
  }
  for (const player of [host, guest]) await player.page.locator('dialog.online-economy[open]').getByRole('button', { name: 'Kapat', exact: true }).click()

  // Portal: host walks to the portal, both ready, host starts.
  for (const [x, z] of [[5.2, 2], [2.6, -3], [.8, -6.5]]) await walkTo(host.page, x, z, .9)
  await walkTo(host.page, 0, -9.9, 1.2)
  for (const player of [host, guest]) {
    await player.page.locator('[data-action=ready]').first().evaluate(el => el.click())
    await player.page.waitForFunction(() => document.querySelector('[data-action=ready]').textContent === 'Hazır değilim', undefined, { timeout: 15_000 })
  }
  await host.page.waitForFunction(() => !document.querySelector('[data-action=start]').disabled, undefined, { timeout: 15_000 })
  await host.page.locator('[data-action=start]').first().evaluate(el => el.click())
  for (const player of [host, guest]) await player.page.waitForFunction(() => window.abyss.state().mode === 'online' && document.querySelector('.room-lobby')?.classList.contains('shared-camp') === false && !document.querySelector('.skill-bar').hidden, undefined, { timeout: 30_000 })
  step('portal start puts both players in the dungeon with the skill bar shown', true)
  await host.page.waitForTimeout(1200)
  const assigned = async page => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.skill-bar [data-technique]')].map(b => [b.dataset.technique, b.hidden ? null : b.dataset.skill])))
  const hostBar = await assigned(host.page), guestBar = await assigned(guest.page)
  result.bars = { host: hostBar, guest: guestBar }
  step('host bar shows the auto-bound skills', hostBar.class === 'farm-sweep' && hostBar.primary === 'shield-bash' && hostBar.secondary === 'riposte', JSON.stringify(hostBar))
  step('guest bar shows the chosen replacement', guestBar.primary === 'shield-bash' && guestBar.secondary === 'farm-sweep', JSON.stringify(guestBar))
  await host.shot('03-dungeon'); await guest.shot('03-dungeon')

  // Touch taps: host Z (Kalkan Darbesi), guest X (root technique placed on X).
  await tapAndCooldown(host.page, 'primary', 'host Z')
  await tapAndCooldown(guest.page, 'secondary', 'guest X (root on X)')
  const guestG = await guest.page.locator(bar('class')).getAttribute('data-timer')
  step('root technique on X shares the G cooldown', /sn/.test(guestG ?? ''), 'G timer=' + guestG)
  await guest.shot('04-after-cast')

  // Reconnect: drop the guest socket (as a network loss does), the client resumes with its token.
  const before = await guest.page.evaluate(() => window.__sockets.length)
  await guest.page.evaluate(() => window.__sockets.at(-1).close(4000, 'test drop'))
  await guest.page.waitForFunction(count => window.__sockets.length > count && window.__sockets.at(-1).readyState === 1, before, { timeout: 15_000 })
  await guest.page.waitForTimeout(1500)
  const restored = await assigned(guest.page)
  step('after resume the guest keeps the same slots', restored.primary === 'shield-bash' && restored.secondary === 'farm-sweep' && restored.class === 'farm-sweep', JSON.stringify(restored))
  await guest.page.waitForFunction(selector => !(document.querySelector(selector)?.dataset.timer), bar('primary'), { timeout: 10_000 }).catch(() => {})
  await tapAndCooldown(guest.page, 'primary', 'guest Z after resume')

  // Layouts: 740/844/915 landscape with fullscreen and standalone display-mode emulation.
  const cdp = await guest.page.context().newCDPSession(guest.page)
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'display-mode', value: 'standalone' }] }).then(() => { result.pwa = 'display-mode: standalone emulated' }, error => { result.pwa = 'not emulated: ' + error.message })
  result.pwaMatches = await guest.page.evaluate(() => matchMedia('(display-mode: standalone)').matches)
  await guest.page.locator('.hud [data-page=settings]').click()
  await guest.page.locator('.settings [data-action=fullscreen]').click()
  const fullscreen = await guest.page.waitForFunction(() => Boolean(document.fullscreenElement), undefined, { timeout: 8000 }).then(() => true, () => false)
  await guest.page.locator('.settings [data-close]').click()
  step('fullscreen entered from the settings button', fullscreen)
  for (const [width, height] of [[740, 360], [844, 390], [915, 412]]) {
    await guest.page.setViewportSize({ width, height })
    await guest.page.waitForTimeout(400)
    const keys = ['class', 'primary', 'secondary', 'race']
    const all = await Promise.all(keys.map(key => visible(guest.page, bar(key))))
    const toggle = await visible(guest.page, '.skill-bar [data-skill-toggle]')
    result.viewports[width + 'x' + height] = Object.fromEntries([...keys, 'toggle'].map((key, i) => [key, [...all, toggle][i]]))
    step(width + 'x' + height + ' fullscreen: G/Z/X/B and toggle visible and hit-testable', [...all, toggle].every(v => v.visible), [...all, toggle].map(v => v.reason).filter(Boolean).join('; '))
    await guest.shot('05-' + width + 'x' + height)
  }

  // Three fingers on the guest (844×390): hybrid joystick + camera drag + skill tap at the same time.
  await guest.page.setViewportSize({ width: 844, height: 390 })
  await guest.page.waitForTimeout(400)
  step('new profile uses the hybrid joystick', (await guest.page.evaluate(() => window.abyss.state().prefs.hud.joystickMode)) === 'hybrid')
  await guest.page.waitForFunction(selector => !(document.querySelector(selector)?.dataset.timer), bar('primary'), { timeout: 10_000 }).catch(() => {})
  const point = (id, x, y) => ({ id, x: Math.round(x), y: Math.round(y), radiusX: 5, radiusY: 5 })
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const stick = await guest.page.locator('.hud .joystick').boundingBox()
  const z = (await visible(guest.page, bar('primary'))).box
  const still = await guest.page.evaluate(() => window.abyss.state())
  const first = point(1, stick.x + stick.width / 2 + 50, stick.y + stick.height / 2 - 12), look = point(2, 520, 210)
  await touch('touchStart', first)
  await touch('touchStart', first, look)
  const moved = point(1, first.x + 14, first.y - 38), rotated = point(2, look.x + 60, look.y + 10)
  await touch('touchMove', moved, rotated)
  const movedOk = await guest.page.waitForFunction(prior => { const now = window.abyss.state(); return Math.hypot(now.player.x - prior.player.x, now.player.z - prior.player.z) > .06 && now.yaw !== prior.yaw }, still, { timeout: 8000 }).then(() => true, () => false)
  const beforeSkill = await guest.page.evaluate(() => window.abyss.state().player.stamina)
  const skill = point(3, z.x, z.y)
  await touch('touchStart', moved, rotated, skill)
  await touch('touchMove', point(1, moved.x + 4, moved.y - 3), point(2, rotated.x + 18, rotated.y), skill)
  const castOk = await guest.page.waitForFunction(({ stamina, selector }) => /sn/.test(document.querySelector(selector)?.dataset.timer ?? '') || window.abyss.state().player.stamina < stamina - 4, { stamina: beforeSkill, selector: bar('primary') }, { timeout: 6000 }).then(() => true, () => false)
  const stickHeld = await guest.page.locator('.hud .joystick').evaluate(node => node.classList.contains('stick-dragging'))
  await guest.shot('06-three-fingers')
  await touch('touchCancel')
  step('three fingers: joystick moves and camera turns together', movedOk)
  step('three fingers: skill tap casts with server cooldown while both other fingers stay down', castOk)
  step('three fingers: the joystick finger is not stolen by the skill tap', stickHeld)
} catch (error) {
  result.failures.push('exception: ' + (error?.stack ?? error))
} finally {
  await writeFile(new URL('result.json', out), JSON.stringify(result, null, 2) + '\n')
  await host?.page.close().catch(() => {}); await guest?.page.close().catch(() => {})
  await chromium.close(); await app.stop(); await rm(temp, { recursive: true, force: true })
}
console.log(JSON.stringify({ steps: result.steps.length, failures: result.failures, issues: result.issues }, null, 1))
if (result.failures.length || result.issues.length) process.exitCode = 1

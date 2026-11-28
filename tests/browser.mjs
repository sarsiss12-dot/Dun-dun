import assert from 'node:assert/strict'
import { access, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { devices } from 'playwright-core'
import { WebSocket } from 'ws'
import { browser, production, screenshots } from './browser-support.mjs'

const server = await production()
let engine
const errors = []
const result = { browser: '', renderer: '', test: [], desktop: {}, mobile: {}, endurance: {} }
const path = name => fileURLToPath(new URL(name + '.png', screenshots))
function observe(page) {
  page.on('request', request => {
    if (request.url().startsWith('http') && !request.url().startsWith(server.url + '/')) errors.push('External asset request: ' + request.url())
  })
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
}
const state = page => page.evaluate(() => window.abyss.state())
const paint = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
async function check(page, fn, input) {
  try { await page.waitForFunction(fn, input, { timeout: 35_000 }) }
  catch (error) { console.error(fn.toString(), await state(page).catch(() => null)); throw error }
}
const button = (page, name) => page.getByRole('button', { name, exact: true })
async function shot(page, name) {
  await paint(page)
  if (process.env.ABYSS_REUSE_CAPTURES === '1' && name !== '12-android-yatay') {
    const existing = await access(path(name)).then(() => true, () => false)
    if (existing) return
  }
  await page.screenshot({ path: path(name), timeout: 30_000, scale: 'css' })
}
async function boot(page) {
  observe(page)
  await page.goto(server.url + '/?capture', { waitUntil: 'networkidle' })
  await check(page, () => Boolean(window.abyss))
}
function next(ws, predicate) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => { ws.off('message', receive); reject(new Error('Snapshot timeout')) }, 5000)
    function receive(raw) {
      const packet = JSON.parse(String(raw))
      if (!predicate(packet)) return
      clearTimeout(timeout); ws.off('message', receive); resolve(packet)
    }
    ws.on('message', receive)
  })
}
async function join(room, version = 1) {
  const ws = new WebSocket(server.url.replace('http:', 'ws:') + '/ws')
  const reply = next(ws, packet => ['welcome', 'error'].includes(packet.type))
  ws.once('open', () => ws.send(JSON.stringify({ type: 'join', v: version, room })))
  return { ws, packet: await reply }
}
async function smoke() {
  const response = await fetch(server.url + '/health')
  assert.equal(response.status, 200)
  assert.equal((await response.json()).version, '0.1.0-alpha.1')
  const index = await fetch(server.url)
  assert.match(await index.text(), /Dun &amp; Dun/)
  const first = await join('QA-42'), second = await join('QA-42')
  const bad = await join('QA-42', 2)
  try {
    assert.equal(bad.packet.code, 'protocol')
    const snapshot = await next(second.ws, p => p.type === 'snapshot' && p.peers.length === 2)
    const original = snapshot.peers.find(p => p.id === first.packet.id)
    const moving = next(second.ws, p => p.type === 'snapshot' && p.peers.some(peer => peer.id === original.id && peer.ack === 2 && peer.z < original.z - .15))
    first.ws.send(JSON.stringify({ type: 'move', sequence: 2, x: 0, z: -1 }))
    first.ws.send(JSON.stringify({ type: 'move', sequence: 1, x: 0, z: 1 }))
    await moving
    const left = next(second.ws, p => p.type === 'snapshot' && p.peers.length === 1)
    first.ws.close()
    await left
    result.test.push('Node static + health', 'WebSocket same-room motion, ack ordering, peer removal and protocol rejection')
  } finally { for (const { ws } of [first, second, bad]) ws.close() }
}
async function choose(page, key, value) {
  await page.locator('[data-setting="' + key + '"]').selectOption(value)
}
async function desktop() {
  const page = await engine.newPage({ viewport: { width: 1280, height: 720 } })
  const critical = process.env.ABYSS_CRITICAL_ONLY === '1'
  await boot(page)
  result.renderer = await page.locator('canvas').evaluate(c => {
    const gl = c.getContext('webgl2')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
  })
  if (!critical) await shot(page, '01-ana-menu')
  await button(page, 'Grafik Laboratuvarı').click()
  if (!critical) {
    await page.evaluate(() => window.abyss.compare(true))
    const styles = ['Stylized Medieval', 'Painted Fantasy', 'Arcane Fantasy']
    for (const [i, style] of styles.entries()) {
      await button(page, 'Yeniden başlat').click()
      await button(page, style).click()
      const snapshot = await state(page)
      assert.equal(snapshot.prefs.style, 'ABC'[i])
      assert.deepEqual([snapshot.player.x, snapshot.player.z], [0, 7.4])
      await shot(page, ['02-stil-a', '03-stil-b', '04-stil-c'][i])
    }
    for (const [view, name] of [['hero-front', '05-insan-yuz'], ['hero-back', '06-insan-arka'], ['enemy', '07-iskelet'], ['hall', '08-mahzen-detay']]) {
      await page.evaluate(v => window.abyss.view(v), view)
      await shot(page, name)
    }
    await page.evaluate(() => window.abyss.view())
    await button(page, 'Ayarlar').click()
    for (const profile of ['low', 'high', 'ultra', 'medium']) {
      await choose(page, 'profile', profile)
      assert.equal((await state(page)).prefs.profile, profile)
      await paint(page)
    }
    await choose(page, 'blood', '0')
    assert.equal((await state(page)).prefs.quality.blood, 0)
    await choose(page, 'blood', '0.7')
    await shot(page, '13-grafik-ayarlari')
    await button(page, 'Kapat').click()
    await page.evaluate(() => window.abyss.compare(false))
    await page.mouse.move(640, 325)
    await page.mouse.move(685, 325, { steps: 4 })
    assert.notEqual((await state(page)).yaw, Math.PI)
    await page.keyboard.press('q')
    await check(page, () => window.abyss.state().lock === 'bone-0')
    await page.keyboard.press('q')
    await check(page, () => window.abyss.state().lock === 'bone-1')
    await page.keyboard.press('q')
    await check(page, () => !window.abyss.state().lock)

    await button(page, 'Yeniden başlat').click()
    await page.keyboard.down('s')
    await check(page, () => window.abyss.state().player.z > 11.38)
    await page.keyboard.up('s')
    await paint(page)
    const wall = await state(page)
    assert.ok(wall.camera[2] < 12 && wall.player.z < 12, JSON.stringify(wall))
    await page.keyboard.down('w')
    await check(page, () => window.abyss.state().player.z < 8.2)
    await page.keyboard.up('w')
    await paint(page)
    const clear = await state(page)
    assert.ok(clear.camera[2] - clear.player.z > 1.2, JSON.stringify(clear))
    result.test.push('Mouse look, lock cycle, shoulder wall compression and extension')
  }

  await button(page, 'Yeniden başlat').click()
  await page.keyboard.press('q')
  await check(page, () => window.abyss.state().lock === 'bone-0')
  await check(page, () => {
    const { player, actors } = window.abyss.state()
    return Math.hypot(actors[0].x - player.x, actors[0].z - player.z) < 2.6
  })
  await page.evaluate(() => window.abyss.freeze('fight'))
  await page.keyboard.press('f')
  await check(page, () => window.abyss.state().frozen)
  await shot(page, '09-savas')
  await page.evaluate(() => window.abyss.freeze())
  await check(page, () => window.abyss.state().actors[0].hp < 85 || window.abyss.state().player.hp < 116)
  await check(page, () => window.abyss.state().player.action === 'idle')
  await page.evaluate(() => window.abyss.freeze('dodge'))
  await page.keyboard.press('Space')
  await check(page, () => window.abyss.state().frozen)
  await shot(page, '10-dodge')
  await page.evaluate(() => window.abyss.freeze())

  await button(page, 'Yeniden başlat').click()
  // One diagonal step puts the first urn directly on the forward sword arc.
  await page.keyboard.down('a')
  await check(page, () => window.abyss.state().player.x < -.7)
  await page.keyboard.up('a')
  await page.evaluate(() => window.abyss.freeze('break'))
  await page.keyboard.press('f')
  await check(page, () => window.abyss.state().frozen && window.abyss.state().broken.includes(0))
  await shot(page, '11-kirilan-nesne')
  await page.evaluate(() => window.abyss.freeze())
  const broke = await state(page)
  assert.equal(broke.drops, 1)
  await page.keyboard.down('w')
  await check(page, () => window.abyss.state().player.z < 7)
  await page.keyboard.up('w')
  await page.keyboard.press('e')
  await check(page, () => window.abyss.state().player.gold > 0 && window.abyss.state().drops === 0)
  result.test.push('Attack, dodge, urn fragmentation and gold pickup')

  await button(page, 'Yeniden başlat').click()
  await button(page, 'Performans').click()
  await check(page, () => document.querySelector('.perf').textContent.includes('FPS'))
  await shot(page, '14-performans')
  const metrics = () => page.locator('#app').getAttribute('data-metrics').then(JSON.parse)
  result.desktop = await metrics()
  const initial = await state(page)
  const samples = []
  const wallStart = Date.now()
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(Number(process.env.ABYSS_SAMPLE_MS ?? 10000))
    const before = await state(page)
    samples.push({ tick: before.tick, ...await metrics(), renderer: before.memory })
    await button(page, 'Yeniden başlat').click()
  }
  const final = await state(page)
  result.endurance = { seconds: (Date.now() - wallStart) / 1000, initial: initial.memory, final: final.memory, samples }
  assert.deepEqual(initial.memory, final.memory)
  assert.ok(samples.every(sample => sample.renderer.geometries === initial.memory.geometries && sample.renderer.textures === initial.memory.textures))
  await button(page, 'Ana menü').click()
  await check(page, () => window.abyss.state().mode === 'menu')
  await button(page, 'Oyuna Gir').click()
  await check(page, () => window.abyss.state().mode === 'game')
  await paint(page)
  const disposed = await page.evaluate(() => window.abyss.teardown())
  assert.deepEqual(disposed, { geometries: 0, textures: 0, canvas: false })
  result.endurance.disposed = disposed
  await page.close()
  result.test.push('Menu transitions, repeated restarts and bounded WebGL object count')
  if (!critical) result.test.push('A/B/C, four quality profiles, blood toggle and real scene captures')
}
async function mobile() {
  const page = await engine.newPage({ ...devices['Pixel 7'], viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 })
  await boot(page)
  await button(page, 'Grafik Laboratuvarı').click()
  await shot(page, '12-android-yatay')
  assert.deepEqual(await page.evaluate(() => [innerWidth, innerHeight, visualViewport.scale]), [844, 390, 1])
  const stick = await page.locator('.joystick').boundingBox()
  const attack = await button(page, 'Hafif saldırı').boundingBox()
  const start = await state(page)
  const client = await page.context().newCDPSession(page)
  const finger = (id, x, y) => ({ id, x, y, radiusX: 5, radiusY: 5 })
  const a = finger(1, stick.x + stick.width / 2, stick.y + stick.height / 2)
  const b = finger(2, 611, 209)
  const c = finger(3, attack.x + attack.width / 2, attack.y + attack.height / 2)
  const touch = (type, touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
  await touch('touchStart', [a])
  await touch('touchStart', [a, b])
  const aMoved = { ...a, y: a.y - 36 }, bMoved = { ...b, x: b.x + 60 }
  await touch('touchMove', [aMoved, bMoved])
  await check(page, ({ z, yaw }) => Math.abs(window.abyss.state().player.z - z) > .12 && window.abyss.state().yaw !== yaw,
    { z: start.player.z, yaw: start.yaw })
  await touch('touchStart', [aMoved, bMoved, c])
  await check(page, () => window.abyss.state().player.action === 'light')
  await touch('touchEnd', [])
  await check(page, () => window.abyss.state().player.action === 'idle' || window.abyss.state().player.action === 'hit')
  const released = (await state(page)).player
  await page.waitForTimeout(450)
  const stable = (await state(page)).player
  assert.ok(Math.hypot(stable.x - released.x, stable.z - released.z) < .14, JSON.stringify({ released, stable }))
  result.mobile = JSON.parse(await page.locator('#app').getAttribute('data-metrics'))
  await page.close()
  result.test.push('Android landscape CSS viewport and three concurrent touch contacts including clean release')
}

try {
  await smoke()
  engine = await browser()
  result.browser = engine.version()
  await desktop()
  await mobile()
  assert.deepEqual(errors, [])
  result.test.push('No browser errors or external HTTP asset requests')
  await engine.close()
  engine = undefined
  const [code, signal] = await server.stop()
  assert.deepEqual([code, signal], [0, null])
  result.test.push('Graceful SIGTERM shutdown')
  await writeFile(new URL('../reports/measurements.json', import.meta.url), JSON.stringify(result, null, 2) + '\n')
  console.log(JSON.stringify(result, null, 2))
} finally {
  if (engine) await engine.close()
  if (!result.test.includes('Graceful SIGTERM shutdown')) await server.stop()
}

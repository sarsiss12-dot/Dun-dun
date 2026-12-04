import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { browser, production } from './browser-support.mjs'
import { until, wire } from './coop-support.mjs'
import { generateDungeon } from '../dist/server/shared/world/dungeon.js'

const app = await production()
const engine = await browser()
const evidence = new URL('../reports/screenshots-alpha13/dungeon/', import.meta.url)
const page = await engine.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 })
const errors = [], geometry = [], network = []
const state = () => page.evaluate(() => window.abyss.state())
const wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 35000 })
const click = selector => page.locator(selector).filter({ visible: true }).first().evaluate(el => el.click())
const shot = name => page.screenshot({ path: new URL(name + '.png', evidence).pathname })
async function enter(seed) {
  await click('[data-page=worlds]')
  await page.locator('input[name=seed]').fill(String(seed))
  await click('[data-action=explore]')
  await wait(() => window.abyss.state().mode === 'dungeon' && !document.querySelector('.dungeon-map').hidden)
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const snapshot = await state()
  assert.equal(snapshot.world.seed, seed)
  assert.equal(snapshot.world.checksum, generateDungeon(seed).checksum)
  assert.ok(snapshot.memory.geometries > 0)
  return snapshot
}
try {
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(app.url + '/?capture')
  await wait(() => Boolean(window.abyss))
  await click('.menu [data-page=settings]')
  await page.locator('select[data-setting=profile]').selectOption('low')
  await click('.settings [data-close]')
  for (const seed of [31, 1985, 0, 1, 17, 44, 83, 341, 1731, 4294967295]) {
    const scene = await enter(seed)
    geometry.push({ seed, active: scene.memory })
    if (seed === 31 || seed === 1985) await shot('seed-' + seed + '-harita')
    if (seed === 31) {
      await page.keyboard.down('w')
      await wait(z => window.abyss.state().player.z < z - .2, scene.player.z)
      await page.keyboard.up('w')
      await page.evaluate(() => window.abyss.dungeonLocation('corridor'))
      await page.keyboard.press('v')
      await wait(() => window.abyss.state().cameraBlend >= .99)
      await shot('10-fps-dar-koridor')
      await page.keyboard.press('v')
      await wait(() => window.abyss.state().cameraBlend <= .01)
      await page.evaluate(() => window.abyss.dungeonLocation('treasure'))
      await shot('11-hazine-odasi')
      await page.evaluate(() => window.abyss.dungeonLocation('trap'))
      await wait(() => window.abyss.state().tick % 150 >= 78 && window.abyss.state().tick % 150 < 108)
      await shot('12-diken-uyarisi')
    }
    await click('.hud [data-action=menu]')
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    geometry.at(-1).after = (await state()).memory
  }
  assert.ok(geometry.at(-1).after.geometries <= geometry[1].after.geometries + 8, 'returning to hall releases procedural resources')
  const one = await wire(app.url, { mode: 'create', world: 'dungeon', seed: 514 })
  const two = await wire(app.url, { room: one.welcome.room })
  try {
    for (const feed of [one, two]) feed.send({ type: 'ready', ready: true })
    await until(() => one.latest?.members.length === 2 && one.latest.members.every(m => m.ready), 'dungeon roster')
    one.send({ type: 'start' })
    for (const feed of [one, two]) {
      await until(() => feed.latest?.stage === 'playing', 'dungeon start')
      const descriptor = feed.latest.world
      assert.deepEqual(descriptor, { kind: 'dungeon', seed: 514, generator: generateDungeon(514).version, checksum: generateDungeon(514).checksum, options: generateDungeon(514).options })
      network.push({ world: descriptor, peers: feed.latest.peers.length })
    }
  } finally { one.socket.terminate(); two.socket.terminate() }
  assert.deepEqual(errors, [])
  const result = { renderer: 'ANGLE SwiftShader', geometry, network, checks: ['10 production scenes', 'player walking', 'FPS corridor', 'map', 'resources after menu', '2 clients share generator version and checksum'] }
  await writeFile(new URL('../reports/alpha13-raw/dungeon.json', import.meta.url), JSON.stringify(result, null, 2) + '\n')
  console.log(result.checks.join(', '))
} finally { await engine.close(); await app.stop() }

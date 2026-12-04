import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { production, browser } from './browser-support.mjs'
const app = await production(), chrome = await browser()
const evidence = new URL('../reports/screenshots-alpha13/camera/', import.meta.url)
await mkdir(evidence, { recursive: true })
const tests = []
try {
  const page = await chrome.newPage({viewport: {width: 960,height: 540}})
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(app.url + '/?capture')
  const wait = fn => page.waitForFunction(fn, null, {timeout: 30000})
  const click = q => page.locator(q).first().evaluate(e => e.click())
  const shot = name => page.screenshot({path: fileURLToPath(new URL(name + '.png', evidence))})
  // The lab is live: idle, its enemies defeat the player after ~559 simulation ticks in every balance profile.
  // On slow software rendering a section can outlast that, so each timed section starts from a fresh lab.
  // No immunity and no longer timeouts: the restart is the lab toolbar's own button.
  const restartLab = async () => {
    await click('.lab-tools [data-action=restart]')
    await wait(() => { const s = window.abyss.state(); return s.tick < 240 && s.player.hp > 0 && s.player.action === 'idle' })
  }
  await wait(() => Boolean(window.abyss))
  assert.equal((await (await fetch(app.url + '/manifest.webmanifest')).json()).orientation, 'landscape')
  assert.equal((await fetch(app.url + '/sw.js')).status, 200)
  await shot('01-menu')
  await page.locator('[data-action=fullscreen]').first().click()
  await wait(() => Boolean(document.fullscreenElement))
  await page.locator('[data-action=fullscreen]').first().click()
  await wait(() => !document.fullscreenElement)
  await click('[data-action=install]')
  await wait(() => !document.querySelector('.platform-status').hidden)
  await shot('02-kurulum')
  tests.push('Manifest, worker response, fullscreen enter/exit and install fallback')
  await click('[data-enter=lab]')
  await shot('03-tps')
  await page.keyboard.press('v')
  await wait(() => window.abyss.state().cameraBlend >= .99)
  await shot('04-fps')
  await click('.hud [data-page=settings]')
  await page.locator('.settings [data-setting=cameraMode]').scrollIntoViewIfNeeded()
  await shot('13-kamera-ayarlari')
  await click('.settings [data-close]')
  let fps = await page.evaluate(() => window.abyss.state())
  assert.equal(fps.fov, 70)
  assert.ok(fps.camera[1] > 1.5 && fps.camera[1] < 1.8)
  await page.keyboard.down('w')
  await page.keyboard.press('v')
  await page.keyboard.press('v')
  await page.keyboard.press('v')
  await page.waitForFunction(start=>window.abyss.state().player.z<start-.14,fps.player.z,{timeout:30_000})
  await page.keyboard.up('w')
  await wait(() => window.abyss.state().cameraBlend <= .01)
  const moved = await page.evaluate(() => window.abyss.state())
  assert.ok(moved.player.z < fps.player.z - .1)
  await restartLab()
  const armed = await page.evaluate(() => window.abyss.state())
  await page.keyboard.press('v')
  await page.keyboard.press('f')
  try { await wait(() => window.abyss.state().player.action === 'heavy') }
  catch (error) {
    const current=await page.evaluate(()=>({state:window.abyss.state(),focus:document.activeElement?.outerHTML?.slice(0,190),
      modal:[...document.querySelectorAll('dialog[open]')].map(dialog=>dialog.className)}))
    console.error('Before committed strike',armed.player,'After',current.state.player,current.focus,current.modal)
    throw error
  }
  await page.keyboard.press('v')
  const action = await page.evaluate(() => window.abyss.state())
  assert.equal(action.player.attackYaw, armed.yaw)
  tests.push('TPS/FPS FOV, eyes, movement, rapid reversal and committed attack')
  await wait(() => window.abyss.state().player.action === 'idle')
  await restartLab()
  await page.keyboard.press('q')
  try { await wait(() => Boolean(window.abyss.state().lock)) }
  catch (error) {
    // Diagnostic only: what the player and nearby enemies looked like when no lock was acquired.
    console.error('No lock', JSON.stringify(await page.evaluate(() => { const s = window.abyss.state(); return { player: s.player, tick: s.tick, mode: s.mode, actors: s.actors ?? s.enemies } })).slice(0, 2000))
    throw error
  }
  const locked = await page.evaluate(() => window.abyss.state().lock)
  await page.keyboard.press('Space')
  await wait(() => window.abyss.state().player.action === 'dodge')
  await page.keyboard.press('v')
  await wait(() => window.abyss.state().cameraBlend >= .99)
  assert.equal(await page.evaluate(() => window.abyss.state().lock), locked)
  tests.push('Dodge and lock-on remain available while the camera transitions')
  assert.deepEqual(errors, [])
  await writeFile(new URL('../reports/alpha13-raw/camera.json', import.meta.url), JSON.stringify({tests, chromium: chrome.version()}, null, 2) + '\n')
} finally { await chrome.close(); await app.stop() }

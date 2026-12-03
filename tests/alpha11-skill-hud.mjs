// Alpha.11 P0 field bug: "I learned a skill but could not find a button to use it."
// Real production UI: Abyss teacher → learn passive → learn actives → enter a dungeon → the
// assigned skills are visible, hit-testable touch buttons → a real tap/key casts in the simulation.
//   npm run build && node tests/alpha11-skill-hud.mjs   (ABYSS_SKILL_SHOTS=dir for screenshots, ABYSS_SKILL_VIDEO=1 for a WebM via CDP screencast and FFmpeg)
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { browser, production } from './browser-support.mjs'
import { archiveFixture, putArchive, readArchive } from './alpha9-browser-fixtures.mjs'

const chromium = await browser()
const out = new URL(process.env.ABYSS_SKILL_SHOTS ?? '../reports/screenshots-alpha11/skill-hud/', import.meta.url)
await mkdir(out, { recursive: true })
const result = { build: process.cwd(), fixture: 'Local IndexedDB dwarf Farmer, level 15, 12 SP, class Savaşçı (farmer-1), no skills. Learning, binding and casting use the normal production UI.', steps: [], visibility: {}, failures: [], issues: [] }
const app = await production(process.cwd())
const page = await chromium.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
page.on('pageerror', error => result.issues.push(error.message))
// Optional WebM of the whole flow (DOM HUD included) via CDP screencast + system FFmpeg.
const frames = []
const cdp = process.env.ABYSS_SKILL_VIDEO ? await page.context().newCDPSession(page) : undefined
if (cdp) {
  cdp.on('Page.screencastFrame', entry => { if (frames.length < 900) frames.push(Buffer.from(entry.data, 'base64')); void cdp.send('Page.screencastFrameAck', { sessionId: entry.sessionId }).catch(() => {}) })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 70, everyNthFrame: 1 })
}
const modal = page.locator('dialog.rpg-dialog:modal')
const shot = name => page.screenshot({ path: new URL(name + '.png', out).pathname })
const step = (name, ok, detail) => { result.steps.push({ name, ok, detail }); if (!ok) result.failures.push(name + (detail ? ': ' + detail : '')) }
async function visible(selector) {
  return page.evaluate(selector => {
    const node = document.querySelector(selector)
    if (!node || node.closest('[hidden]')) return { visible: false, reason: node ? 'hidden' : 'missing' }
    const box = node.getBoundingClientRect()
    if (box.width < 24 || box.height < 24) return { visible: false, reason: 'too small ' + box.width + 'x' + box.height }
    const x = box.left + box.width / 2, y = box.top + box.height / 2
    const hit = document.elementFromPoint(x, y)
    return { visible: Boolean(hit && (hit === node || node.contains(hit))), reason: hit === node || node.contains(hit) ? '' : 'covered by ' + (hit?.className || hit?.tagName), box: { x, y, w: box.width, h: box.height } }
  }, selector)
}
async function learn(id, expect) {
  const button = modal.locator('[data-rpg=learn][data-id="' + id + '"]')
  await button.click()
  await page.waitForFunction(id => !document.querySelector('[data-rpg=learn][data-id="' + id + '"]'), id)
  const text = await modal.textContent()
  step('learn ' + id + ' feedback', expect.test(text), expect.source)
}
try {
  await page.goto(app.url + '/?capture&persist', { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => Boolean(window.abyss))
  const { archive, character } = archiveFixture()
  Object.assign(character, { classId: 'farmer-1', skills: [], sp: 12 })
  character.gear.right = { id: 'fixture-sword', template: 'sword', durability: 100 }
  await putArchive(page, archive)
  await page.locator('.menu [data-page=characters]').first().click()
  await page.locator('.rpg-dialog [data-rpg=camp]').first().click({ timeout: 25_000 })
  await page.waitForFunction(() => window.abyss.state().mode === 'abyss')
  await page.evaluate(() => window.abyss.campLocation('teacher'))
  await page.keyboard.press('e')
  await modal.locator('[data-rpg=learn]').first().waitFor()
  await shot('01-teacher-before')
  // The first skill any root can learn is its passive: it must say it works on its own.
  await learn('farm-labor', /otomatik çalışır/i)
  await learn('farm-sweep', /G|Teknik/)
  await learn('armor', /otomatik çalışır/i)
  await learn('shield-bash', /Z yuvasına atandı/)
  await learn('riposte', /X yuvasına atandı/)
  await shot('02-teacher-after')
  const saved = (await readArchive(page)).slots[0]
  step('SP spent once per learn', saved.sp === 12 - 1 - 1 - 1 - 2 - 2, 'sp=' + saved.sp)
  const slots = await modal.evaluate(node => Object.fromEntries([...node.querySelectorAll('.skill-note[data-skill]')].map(line => [line.dataset.skill, line.dataset.kind + ':' + line.dataset.slot])))
  result.teacherSlots = slots
  step('teacher shows passive/active and the bound key', slots['farm-labor'] === 'passive:' && slots['farm-sweep'] === 'active:G' && slots['shield-bash'] === 'active:Z' && slots['riposte'] === 'active:X', JSON.stringify(slots))
  const listing = await modal.textContent()
  step('passive and active are labelled', /Pasif/.test(listing) && /Aktif/.test(listing))
  await modal.locator('[data-rpg=close]').first().click()
  await page.locator('[data-action=menu]').first().click()
  await page.locator('[data-enter=game]').click()
  await page.locator('[data-rpg=load][data-id="' + archive.worlds[0].id + '"]').click()
  await page.waitForFunction(() => window.abyss.state().mode === 'dungeon')
  await page.waitForTimeout(800)
  await shot('03-dungeon-hud')
  for (const [key, selector] of [['G', '.skill-bar [data-technique=class]'], ['Z', '.skill-bar [data-technique=primary]'], ['X', '.skill-bar [data-technique=secondary]'], ['B', '.skill-bar [data-technique=race]'], ['palette', '.skill-bar [data-skill-toggle]']]) {
    result.visibility[key] = await visible(selector)
    step(key + ' button visible without opening anything', result.visibility[key].visible, result.visibility[key].reason)
  }
  // A real touch tap on the Z button must start the ability in the simulation.
  const z = result.visibility.Z.box
  if (z) {
    const before = await page.evaluate(() => window.abyss.state().player)
    await page.touchscreen.tap(z.x, z.y)
    const cast = await page.waitForFunction(stamina => {
      const p = window.abyss.state().player
      return p.action === 'cast' || p.stamina < stamina - 5
    }, before.stamina, { timeout: 4000 }).then(() => true, () => false)
    step('tap on Z casts Kalkan Darbesi', cast)
    await page.waitForTimeout(400)
    const label = await page.locator('.skill-bar [data-technique=primary]').getAttribute('data-timer')
    step('cooldown shown on the button after cast', Boolean(label && /sn/.test(label)), 'timer=' + label)
    step('palette stays open after a cast', (await visible('.skill-bar [data-technique=primary]')).visible)
    await shot('04-after-cast')
  }
  await page.waitForTimeout(600)
  const beforeG = await page.evaluate(() => window.abyss.state().player.stamina)
  await page.keyboard.press('g')
  const heavy = await page.waitForFunction(stamina => window.abyss.state().player.action === 'heavy' || window.abyss.state().player.stamina < stamina - 5, beforeG, { timeout: 4000 }).then(() => true, () => false)
  step('keyboard G casts Güçlü Savuruş', heavy)
  for (const [width, height] of [[740, 360], [915, 412], [1280, 720]]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(300)
    const all = await Promise.all(['.skill-bar [data-technique=class]', '.skill-bar [data-technique=primary]', '.skill-bar [data-technique=secondary]', '.skill-bar [data-skill-toggle]'].map(visible))
    result.visibility[width + 'x' + height] = all
    step(width + 'x' + height + ' skill buttons visible', all.every(v => v.visible), all.map(v => v.reason).filter(Boolean).join('; '))
    if (width === 740) await shot('05-740x360')
  }
} catch (error) {
  result.failures.push('exception: ' + error.message)
} finally {
  if (cdp && frames.length) {
    await cdp.send('Page.stopScreencast').catch(() => {})
    const tmp = await mkdtemp(join(tmpdir(), 'abyss-skill-'))
    try {
      for (const [i, frame] of frames.entries()) await writeFile(join(tmp, String(i).padStart(4, '0') + '.jpg'), frame)
      await promisify(execFile)('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', '6', '-i', join(tmp, '%04d.jpg'), '-c:v', 'libvpx-vp9', '-crf', '36',
        '-b:v', '0', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-pix_fmt', 'yuv420p', new URL('skill-hud.webm', out).pathname])
      result.video = { frames: frames.length, file: 'skill-hud.webm' }
    } finally { await rm(tmp, { recursive: true, force: true }) }
  }
  await writeFile(new URL('result.json', out), JSON.stringify(result, null, 2) + '\n')
  await page.close()
  await app.stop(); await chromium.close()
}
console.log(JSON.stringify({ failures: result.failures, issues: result.issues }, null, 1))
if (result.failures.length || result.issues.length) process.exitCode = 1

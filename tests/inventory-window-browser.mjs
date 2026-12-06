// INVENTORY-WINDOW0 acceptance: movable/resizable inventory panel on the production build with real UI paths.
// ABYSS_BASELINE_DIR=<built Alpha.13 checkout> also measures the base default rectangles and "before" screenshots.
// Touch is Chromium touch emulation through CDP Input.dispatchTouchEvent; this is not physical Android evidence.
import assert from 'node:assert/strict'
import { mkdir, writeFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { devices } from 'playwright-core'
import { browser, production } from './browser-support.mjs'
import { archiveFixture, putArchive, readArchive } from './alpha9-browser-fixtures.mjs'

const KEY = 'dun-abyss:panel-layout:inventory:1'
const TOL = 2
const out = new URL('../reports/screenshots-inventory-window0/', import.meta.url)
await mkdir(out, { recursive: true })
const engine = await browser()
const result = { base: process.env.ABYSS_BASELINE_DIR ? 'measured' : 'not measured', driver: 'Chromium + ANGLE SwiftShader (emulated touch via CDP, no physical Android/WAN)',
  baseline: {}, defaults: {}, evidence: [], checks: [], leaks: {}, network: {}, issues: [] }
const check = text => { result.checks.push(text); console.log('ok', text) }

function instrument(key) {
  const pending = new Set(), raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window)
  window.requestAnimationFrame = callback => { const id = raf(time => { pending.delete(id); callback(time) }); pending.add(id); return id }
  window.cancelAnimationFrame = id => { pending.delete(id); caf(id) }
  const sent = {}, received = {}, send = WebSocket.prototype.send
  WebSocket.prototype.send = function (data) { try { const type = JSON.parse(data).type; sent[type] = (sent[type] ?? 0) + 1 } catch { sent.other = (sent.other ?? 0) + 1 } return send.call(this, data) }
  const Native = WebSocket
  window.WebSocket = class extends Native { constructor(...args) { super(...args); this.addEventListener('message', event => { try { const type = JSON.parse(event.data).type; received[type] = (received[type] ?? 0) + 1 } catch { } }) } }
  let writes = 0
  const set = Storage.prototype.setItem
  Storage.prototype.setItem = function (name, value) { if (name === key) writes++; return set.call(this, name, value) }
  addEventListener('pointerdown', event => { window.__lastPointer = event.pointerId }, true)
  window.__inv = { pending: () => pending.size, sent: () => ({ ...sent }), received: () => ({ ...received }), writes: () => writes }
}
async function open(viewport, touch) {
  const context = await engine.newContext(touch ? { ...devices['Pixel 7'], viewport, deviceScaleFactor: 1 } : { viewport, deviceScaleFactor: 1 })
  await context.addInitScript(instrument, KEY)
  const page = await context.newPage()
  page.on('pageerror', error => result.issues.push(error.message))
  page.touch = touch
  return page
}
const cdps = new WeakMap()
async function cdp(page) { if (!cdps.has(page)) cdps.set(page, await page.context().newCDPSession(page)); return cdps.get(page) }
async function touch(page, type, points) { await (await cdp(page)).send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) }) }
const frames = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
/** A real pointer drag. end: 'up' | 'cancel' | 'hold' (caller finishes). */
async function drag(page, from, to, { steps = 8, end = 'up', input } = {}) {
  const kind = input ?? (page.touch ? 'touch' : 'mouse')
  if (kind === 'mouse') {
    await page.mouse.move(...from); await page.mouse.down()
    for (let i = 1; i <= steps; i++) await page.mouse.move(...lerp(from, to, i / steps))
    if (end === 'up') await page.mouse.up()
  } else {
    await touch(page, 'touchStart', [from])
    for (let i = 1; i <= steps; i++) await touch(page, 'touchMove', [lerp(from, to, i / steps)])
    if (end === 'up') await touch(page, 'touchEnd', [])
    if (end === 'cancel') await touch(page, 'touchCancel', [])
  }
  await frames(page)
}
const area = view => ({ x: 8, y: 8, w: view.w - 16, h: view.h - 16 })
const clampN = (v, a, b) => Math.min(Math.max(v, a), Math.max(a, b))
const expectMove = (r, dx, dy, A) => ({ x: clampN(r.x + dx, A.x, A.x + A.w - r.w), y: clampN(r.y + dy, A.y, A.y + A.h - r.h), w: r.w, h: r.h })
const expectResize = (r, dx, dy, A) => ({ x: r.x, y: r.y, w: clampN(r.w + dx, Math.min(320, A.w), A.x + A.w - r.x), h: clampN(r.h + dy, Math.min(220, A.h), A.y + A.h - r.y) })
function near(actual, expected, label) {
  for (const key of ['x', 'y', 'w', 'h']) assert.ok(Math.abs(actual[key] - expected[key]) <= TOL, label + ' ' + key + ' ' + JSON.stringify({ actual, expected }))
}
/** Geometry and hit-test probes of the open modal dialog. */
function probe(page) {
  return page.evaluate(() => {
    const d = document.querySelector('dialog:modal'), box = e => e?.getBoundingClientRect()
    if (!d) return undefined
    const r = box(d), head = d.querySelector(':scope > .dialog-head'), h2 = head?.querySelector('h2')
    const reset = head?.querySelector('.panel-reset'), grip = head?.querySelector('.panel-grip'), resize = d.querySelector(':scope > .panel-resize')
    const close = head && [...head.querySelectorAll(':scope > button')].filter(b => !b.dataset.panelLayoutControl).at(-1)
    const center = e => { const b = box(e); return [b.left + b.width / 2, b.top + b.height / 2] }
    const hb = box(head), h2b = box(h2), rb = box(reset ?? close)
    // The title text is non-interactive drag surface; gaps beside buttons are avoided because touch adjustment snaps to nearby buttons.
    const empty = head ? [h2b.left + Math.min(h2b.width / 2, 90), h2b.top + h2b.height / 2] : undefined
    const hit = (point, element) => { if (!point || !element) return false; const at = document.elementFromPoint(...point); return at === element || element.contains(at) }
    const emptyAt = empty && document.elementFromPoint(...empty)
    const view = { w: visualViewport.width, h: visualViewport.height }
    return {
      rect: { x: r.left, y: r.top, w: r.width, h: r.height }, view, title: h2?.textContent, classes: d.className, custom: d.dataset.panelRect === 'custom',
      handles: { grip: d.querySelectorAll('.panel-grip').length, reset: d.querySelectorAll('.panel-reset').length, resize: d.querySelectorAll('.panel-resize').length },
      resetDisabled: reset?.disabled, empty, emptyTarget: emptyAt && (emptyAt === head || emptyAt === h2) && !emptyAt.closest('button'),
      resize: resize && center(resize), grip: grip && center(grip), reset: reset && center(reset), close: close && center(close),
      hits: { resize: hit(resize && center(resize), resize), close: hit(close && center(close), close), grip: hit(grip && center(grip), grip) },
      content: [r.left + r.width / 2, Math.min(r.bottom - 60, r.top + hb.height + 70)], scroll: d.scrollTop, scrollHeight: d.scrollHeight, clientHeight: d.clientHeight,
      inline: d.getAttribute('style') ?? ''
    }
  })
}
const stored = page => page.evaluate(key => localStorage.getItem(key), KEY)
const writes = page => page.evaluate(() => window.__inv.writes())
async function gameState(page, online) {
  return page.evaluate(online => {
    const s = window.abyss.state(), p = s.player
    // Camera position drifts with menu/idle presentation over time, so compare the shoulder yaw, mode and lock; the capture API exposes no pitch.
    return { mode: s.mode, tick: online ? undefined : s.tick, yaw: s.yaw, cameraMode: s.cameraMode, lock: s.lock ?? null, player: { x: p.x, z: p.z, facing: p.facing, action: p.action, hp: p.hp, gold: p.gold }, run: s.run, drops: s.drops }
  }, online)
}
const prefsCurrent = page => page.evaluate(() => new Promise(resolve => {
  const request = indexedDB.open('dun-abyss')
  request.onsuccess = () => {
    const db = request.result
    if (!db.objectStoreNames.contains('preferences')) { db.close(); resolve(null); return }
    const get = db.transaction('preferences').objectStore('preferences').get('current')
    get.onsuccess = () => { resolve(get.result ?? null); db.close() }
  }
  request.onerror = () => resolve('error')
}))
const commands = sent => Object.fromEntries(Object.entries(sent).filter(([type]) => type !== 'ping' && type !== 'input'))
async function listeners(page) {
  const session = await cdp(page)
  let total = 0
  for (const expression of ['window', 'document', 'document.querySelector("dialog:modal")']) {
    const { result: object } = await session.send('Runtime.evaluate', { expression })
    if (!object.objectId) continue
    total += (await session.send('DOMDebugger.getEventListeners', { objectId: object.objectId })).listeners.length
  }
  return total
}
const shot = (page, name) => page.screenshot({ path: new URL(name + '.png', out).pathname, scale: 'css' })

/**
 * Full gesture suite on an open inventory panel. reopen() must open the same logical inventory again through real UI.
 * Returns the committed rectangle so callers can verify cross-path sharing.
 */
async function suite(page, label, reopen, { online = false, persist = true, reload, full = true } = {}) {
  const input = page.touch ? 'touch' : 'mouse'
  let p = await probe(page)
  assert.ok(p, label + ' panel open')
  assert.deepEqual(p.handles, { grip: 1, reset: 1, resize: 1 }, label + ' one set of handles')
  assert.ok(p.hits.resize && p.hits.close && p.hits.grip && p.emptyTarget, label + ' hit-test ' + JSON.stringify(p.hits))
  const A = area(p.view)
  const before = { state: await gameState(page, online), sent: commands(await page.evaluate(() => window.__inv.sent())), prefs: persist && !online ? await prefsCurrent(page) : undefined,
    archive: persist && !online ? JSON.stringify(await readArchive(page)) : undefined }
  const w0 = await writes(page)
  // Below the 6 px threshold nothing moves and nothing is written.
  const start = p.rect
  await drag(page, p.empty, [p.empty[0] + 3, p.empty[1] + 2], { steps: 3 })
  near((await probe(page)).rect, start, label + ' sub-threshold')
  assert.equal(await writes(page), w0)
  // Header drag.
  p = await probe(page)
  let expected = expectMove(p.rect, -46, -24, A)
  await drag(page, p.empty, [p.empty[0] - 46, p.empty[1] - 24])
  p = await probe(page)
  near(p.rect, expected, label + ' header drag')
  assert.ok(p.custom && (persist ? await writes(page) === w0 + 1 : await writes(page) === w0), label + ' one write per gesture')
  // Grip drag (visible move handle).
  expected = expectMove(p.rect, 30, 16, A)
  await drag(page, p.grip, [p.grip[0] + 30, p.grip[1] + 16])
  p = await probe(page)
  near(p.rect, expected, label + ' grip drag')
  // Resize from the corner, anchored top-left.
  expected = expectResize(p.rect, -90, -50, A)
  await drag(page, p.resize, [p.resize[0] - 90, p.resize[1] - 50])
  p = await probe(page)
  near(p.rect, expected, label + ' resize')
  // Edges and min/max.
  for (const [dx, dy] of [[5000, 5000], [-5000, -5000]]) {
    expected = expectMove(p.rect, dx, dy, A)
    await drag(page, p.empty, [p.empty[0] + Math.sign(dx) * 2000, p.empty[1] + Math.sign(dy) * 2000], { steps: 6 })
    p = await probe(page)
    near(p.rect, expected, label + ' edge ' + dx)
  }
  await drag(page, p.resize, [p.resize[0] - 2000, p.resize[1] - 2000], { steps: 6 })
  p = await probe(page)
  near(p.rect, { x: A.x, y: A.y, w: Math.min(320, A.w), h: Math.min(220, A.h) }, label + ' minimum')
  // Normal content scroll at minimum size moves content, never the panel.
  if (p.scrollHeight > p.clientHeight + 4) {
    const rect = p.rect, w1 = await writes(page)
    if (input === 'mouse') { await page.mouse.move(...p.content); await page.mouse.wheel(0, 240); await page.waitForTimeout(150) }
    else await drag(page, p.content, [p.content[0], p.content[1] - 90], { steps: 6 })
    await page.waitForTimeout(250)
    const q = await probe(page)
    assert.ok(q.scroll > 0, label + ' content scrolled')
    near(q.rect, rect, label + ' scroll keeps rect')
    assert.equal(await writes(page), w1)
    await page.evaluate(() => { document.querySelector('dialog:modal').scrollTop = 0 })
    check(label + ': content scrolls at minimum size without moving the panel (' + input + ')')
  }
  p = await probe(page)
  await drag(page, p.resize, [p.resize[0] + 2000, p.resize[1] + 2000], { steps: 6 })
  p = await probe(page)
  near(p.rect, A, label + ' maximum')
  expected = expectResize(p.rect, -260, -110, A)
  await drag(page, p.resize, [p.resize[0] - 260, p.resize[1] - 110])
  p = await probe(page)
  near(p.rect, expected, label + ' resize back')
  expected = expectMove(p.rect, 40, 20, A)
  await drag(page, p.empty, [p.empty[0] + 40, p.empty[1] + 20])
  p = await probe(page)
  near(p.rect, expected, label + ' settle')
  const saved = p.rect, savedKey = await stored(page)
  if (persist) assert.deepEqual(Object.keys(JSON.parse(savedKey)), ['v', 'x', 'y', 'w', 'h'])
  else assert.equal(savedKey, null, label + ' capture mode keeps storage untouched')
  check(label + ': sub-threshold tap, header and grip drag, corner resize, four edges, min ' + Math.min(320, A.w) + '×' + Math.min(220, A.h) + ' and max ' + A.w + '×' + A.h + ' within ±' + TOL + ' px (' + input + ')')
  if (full) {
    // Interrupted gestures revert and do not write.
    const w2 = await writes(page)
    if (input === 'touch') {
      await drag(page, p.empty, [p.empty[0] - 70, p.empty[1] + 10], { end: 'cancel' })
      near((await probe(page)).rect, saved, label + ' pointercancel')
      // Second finger: only the primary pointer drives the panel.
      p = await probe(page)
      const second = [p.rect.x + p.rect.w - 30, p.rect.y + p.rect.h - 70]
      await touch(page, 'touchStart', [p.empty])
      await touch(page, 'touchStart', [p.empty, second])
      for (let i = 1; i <= 6; i++) await touch(page, 'touchMove', [[p.empty[0] - 6 * i, p.empty[1]], [second[0] + 9 * i, second[1] - 9 * i]])
      await touch(page, 'touchEnd', [])
      await frames(page)
      expected = expectMove(saved, -36, 0, A)
      near((await probe(page)).rect, expected, label + ' primary finger only')
      p = await probe(page)
      const moved = p.rect
      await touch(page, 'touchStart', [p.content])
      await touch(page, 'touchStart', [p.content, p.empty])
      for (let i = 1; i <= 6; i++) await touch(page, 'touchMove', [p.content, [p.empty[0] + 10 * i, p.empty[1] + 5 * i]])
      await touch(page, 'touchEnd', [])
      await frames(page)
      near((await probe(page)).rect, moved, label + ' non-primary finger ignored')
      await drag(page, p.empty, [p.empty[0] + 36, p.empty[1]])
      near((await probe(page)).rect, saved, label + ' back to saved')
      assert.equal(await writes(page), w2 + (persist ? 2 : 0))
      check(label + ': pointercancel reverts without saving; second finger never drives the panel')
    } else {
      await drag(page, p.empty, [p.empty[0] - 70, p.empty[1] + 10], { end: 'hold' })
      await page.evaluate(() => { const d = document.querySelector('dialog:modal'); if (d.hasPointerCapture(window.__lastPointer)) d.releasePointerCapture(window.__lastPointer) })
      // Chromium delivers lostpointercapture with the next pointer event, so move once more like a real pointer would.
      await page.mouse.move(p.empty[0] - 72, p.empty[1] + 12)
      await frames(page)
      near((await probe(page)).rect, saved, label + ' lostpointercapture')
      await page.mouse.up()
      near((await probe(page)).rect, saved, label + ' after lost capture release')
      assert.equal(await writes(page), w2)
      check(label + ': lostpointercapture reverts without saving')
    }
    p = await probe(page)
    await drag(page, p.empty, [p.empty[0] - 70, p.empty[1] + 10], { end: 'hold' })
    await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    await frames(page)
    near((await probe(page)).rect, saved, label + ' blur')
    if (input === 'touch') await touch(page, 'touchEnd', []); else await page.mouse.up()
    await frames(page)
    near((await probe(page)).rect, saved, label + ' blur release')
    check(label + ': window blur during a gesture cancels it')
    // Viewport shrink/grow and portrait→landscape re-clamp without overwriting the saved preference.
    const w3 = await writes(page), view = p.view
    for (const size of [{ width: 600, height: 300 }, { width: Math.round(view.h), height: Math.round(view.w) }, { width: 360, height: 240 }]) {
      await page.setViewportSize(size); await frames(page); await page.waitForTimeout(120)
      const q = await probe(page), small = area(q.view)
      assert.ok(q.rect.x >= small.x - TOL && q.rect.y >= small.y - TOL && q.rect.x + q.rect.w <= small.x + small.w + TOL && q.rect.y + q.rect.h <= small.y + small.h + TOL, label + ' re-clamp ' + JSON.stringify([size, q.rect]))
      assert.ok(q.rect.w >= 0 && q.rect.h >= 0 && Number.isFinite(q.rect.x))
      assert.ok(q.hits.close, label + ' close reachable at ' + size.width + '×' + size.height)
    }
    await page.setViewportSize({ width: Math.round(view.w), height: Math.round(view.h) }); await frames(page); await page.waitForTimeout(150)
    near((await probe(page)).rect, saved, label + ' landscape restore')
    assert.equal(await writes(page), w3)
    assert.equal(await stored(page), savedKey)
    check(label + ': 600×300, portrait and 360×240 re-clamp keep Kapat reachable; returning restores the saved rect with no write')
    // Rapid gestures.
    const w4 = await writes(page)
    for (let i = 0; i < 12; i++) {
      p = await probe(page)
      const dx = i % 2 ? 25 : -25
      await drag(page, p.empty, [p.empty[0] + dx, p.empty[1]], { steps: 3 })
    }
    near((await probe(page)).rect, saved, label + ' rapid gestures')
    assert.equal(await writes(page), w4 + (persist ? 12 : 0))
    check(label + ': 12 rapid gestures settle exactly, one write each')
  }
  // No game command, input, item, XP or gold change from layout gestures.
  const after = { state: await gameState(page, online), sent: commands(await page.evaluate(() => window.__inv.sent())), prefs: persist && !online ? await prefsCurrent(page) : undefined,
    archive: persist && !online ? JSON.stringify(await readArchive(page)) : undefined }
  assert.deepEqual(after.state, before.state, label + ' game state unchanged')
  if (online) assert.deepEqual(after.sent, before.sent, label + ' no WS command from gestures')
  assert.deepEqual(after.prefs, before.prefs, label + ' prefs/current preserved')
  assert.equal(after.archive, before.archive, label + ' archive unchanged')
  check(label + ': gestures leave player xz/facing/action/hp/gold, shoulder yaw/camera mode/lock' + (online ? ' unchanged; no WS command type besides ping/input changed' : ', tick, run loot/drops, archive (bag/XP/gold/gear) and prefs/current unchanged'))
  // Escape and reopen keep the rect; handles are not duplicated.
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.querySelector('dialog:modal'))
  await reopen()
  p = await probe(page)
  near(p.rect, saved, label + ' reopen')
  assert.deepEqual(p.handles, { grip: 1, reset: 1, resize: 1 })
  check(label + ': Escape closes; reopen restores the saved rect')
  if (reload && persist) {
    await reload()
    p = await probe(page)
    near(p.rect, saved, label + ' reload')
    check(label + ': reload restores the saved rect from ' + KEY)
  }
  return saved
}
async function leakCheck(page, label, reopen) {
  await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('dialog:modal'))
  await reopen()
  // The live HUD adds/removes its own nodes while online, so the asserted DOM figure is the panel subtree plus every layout-owned element; the document total is recorded.
  const sample = async () => ({ listeners: await listeners(page), nodes: await page.evaluate(() => document.querySelector('dialog:modal').getElementsByTagName('*').length + document.querySelectorAll('.panel-grip,.panel-reset,.panel-resize,.panel-layout-probe').length),
    documentNodes: await page.evaluate(() => document.getElementsByTagName('*').length),
    census: await page.evaluate(() => { const count = {}; for (const e of document.getElementsByTagName('*')) { const key = (e.parentElement?.className || e.parentElement?.tagName || '') + ' > ' + e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className : ''); count[key] = (count[key] ?? 0) + 1 } return count }),
    handles: await page.evaluate(() => document.querySelectorAll('.panel-resize').length), probes: await page.evaluate(() => document.querySelectorAll('.panel-layout-probe').length),
    raf: await page.evaluate(() => window.__inv.pending()) })
  const first = await sample()
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('dialog:modal'))
    await reopen()
  }
  await frames(page)
  const last = await sample()
  const documentDiff = Object.fromEntries([...new Set([...Object.keys(first.census), ...Object.keys(last.census)])].map(key => [key, (last.census[key] ?? 0) - (first.census[key] ?? 0)]).filter(([, delta]) => delta))
  delete first.census; delete last.census
  result.leaks[label] = { first, last, documentDiff }
  assert.ok(last.listeners <= first.listeners && last.nodes <= first.nodes && last.handles <= first.handles && last.probes === 1 && last.raf <= first.raf, label + ' leaks ' + JSON.stringify({ first, last }))
  check(label + ': 20 open/close cycles keep listeners ' + last.listeners + ', panel+layout DOM nodes ' + last.nodes + ' (document ' + first.documentNodes + '→' + last.documentNodes + '), one probe and rAF backlog ' + last.raf)
}
async function resetCheck(page, label, defaultRect) {
  let p = await probe(page)
  const w = await writes(page)
  if (page.touch) await page.touchscreen.tap(...p.reset); else await page.mouse.click(...p.reset)
  await frames(page)
  p = await probe(page)
  if (defaultRect) near(p.rect, defaultRect, label + ' reset to default')
  assert.ok(!p.custom && p.resetDisabled && p.inline.indexOf('left') < 0, label + ' reset clears inline rect')
  assert.equal(await stored(page), null)
  assert.equal(await writes(page), w)
  check(label + ': Varsayılana dön removes only ' + KEY + ' and returns to the CSS default' + (defaultRect ? ' rect ±' + TOL + ' px' : ''))
}
async function otherView(page, label, baseRect) {
  const p = await probe(page)
  assert.deepEqual(p.handles, { grip: 0, reset: 0, resize: 0 }, label + ' no handles')
  assert.ok(!p.classes.includes('panel-layout') && !p.custom && !/left|top|width|height/.test(p.inline), label + ' no inline rect ' + p.inline)
  if (baseRect) near(p.rect, baseRect, label + ' matches Alpha.13 rect')
  check(label + ': other view keeps the old rect without handles' + (baseRect ? ' (equal to base ±' + TOL + ' px)' : ''))
  return p.rect
}

// ---------- local paths ----------
async function localSession(directory, viewport, touchInput, { baseline = false, full = true } = {}) {
  const app = await production(directory)
  const page = await open(viewport, touchInput)
  const tag = viewport.width + 'x' + viewport.height
  const rects = {}
  try {
    await page.goto(app.url + '/?capture&persist')
    await page.waitForFunction(() => Boolean(window.abyss))
    await putArchive(page, archiveFixture().archive)
    const gear = async () => {
      await page.locator('.menu [data-page=characters]').click()
      await page.locator('.rpg-dialog [data-rpg=gear]').click()
      await page.locator('dialog:modal .gear-journal').waitFor()
    }
    await gear()
    rects.gear = (await probe(page)).rect
    if (tag === '844x390' || tag === '1280x720') await shot(page, (baseline ? 'before-' : 'after-default-') + 'local-gear-' + tag)
    await page.locator('dialog:modal [data-rpg=slots]').click()
    await page.locator('dialog:modal [data-rpg=classes]').waitFor()
    rects.slots = (await probe(page)).rect
    if (baseline) {
      await page.locator('dialog:modal [data-rpg=worlds]').click()
      await page.locator('dialog:modal [data-rpg=load]').first().click()
      await page.waitForFunction(() => window.abyss.state().mode === 'dungeon' && window.abyss.state().tick > 3)
      await page.keyboard.press('h')
      await page.locator('dialog.run-bag:modal').waitFor()
      rects.bag = (await probe(page)).rect
      if (tag === '844x390' || tag === '1280x720') await shot(page, 'before-local-bag-' + tag)
      return rects
    }
    const base = result.baseline['local-' + tag]
    if (base) {
      near(rects.gear, base.gear, tag + ' gear default equals Alpha.13'); near(rects.slots, base.slots, tag + ' slots equals Alpha.13')
      check(tag + ': default local gear and slots rects equal Alpha.13 within ±' + TOL + ' px')
    }
    result.defaults['local-gear-' + tag] = rects.gear
    await page.locator('dialog:modal [data-rpg=gear]').click()
    await page.locator('dialog:modal .gear-journal').waitFor()
    const saved = await suite(page, 'local gear ' + tag, gear, { full, reload: full ? async () => { await page.reload(); await page.waitForFunction(() => Boolean(window.abyss)); await gear() } : undefined })
    if (tag === '844x390' || tag === '1280x720') await shot(page, 'after-moved-local-gear-' + tag)
    // Other views of the same dialog return to their own rect without handles.
    await page.locator('dialog:modal [data-rpg=slots]').click()
    await page.locator('dialog:modal [data-rpg=classes]').waitFor()
    await otherView(page, 'local slots ' + tag, base?.slots)
    await page.locator('dialog:modal [data-rpg=classes]').click()
    await page.locator('dialog:modal .tree-roots').waitFor()
    await otherView(page, 'local class tree ' + tag)
    await page.locator('dialog:modal [data-rpg=slots]').click()
    await page.locator('dialog:modal [data-rpg=gear]').click()
    await page.locator('dialog:modal .gear-journal').waitFor()
    near((await probe(page)).rect, saved, tag + ' gear after other views')
    if (!full) { await resetCheck(page, 'local gear ' + tag, rects.gear); return rects }
    // Real rerender during an active gesture: equip through the normal UI while a pointer still drags.
    const p = await probe(page), A = area(p.view)
    const equip = page.locator('dialog:modal [aria-label=Çanta] [data-item-template=sword]').getByRole('button', { name: 'Kuşan', exact: true })
    await drag(page, p.empty, [p.empty[0] - 30, p.empty[1] + 12], { end: 'hold' })
    if (page.touch) await equip.evaluate(button => button.click()); else await equip.dispatchEvent('click')
    await page.waitForFunction(() => document.querySelector('dialog:modal [aria-label=Ekipman] [data-item-template=sword]'))
    const mid = await probe(page)
    assert.deepEqual(mid.handles, { grip: 1, reset: 1, resize: 1 })
    near(mid.rect, expectMove(saved, -30, 12, A), tag + ' rect survives rerender mid-gesture')
    if (page.touch) { await touch(page, 'touchMove', [[p.empty[0] - 50, p.empty[1] + 12]]); await touch(page, 'touchEnd', []) }
    else { await page.mouse.move(p.empty[0] - 50, p.empty[1] + 12); await page.mouse.up() }
    await frames(page)
    near((await probe(page)).rect, expectMove(saved, -50, 12, A), tag + ' gesture completes after rerender')
    assert.equal((await readArchive(page)).slots[0].gear.right.template, 'sword')
    check(tag + ': equip through the real gear UI rerenders mid-gesture; the active rect and handles survive and the equip commits')
    const shared = (await probe(page)).rect
    // Local expedition bag uses the same logical layout.
    await page.locator('dialog:modal [data-rpg=slots]').click()
    await page.locator('dialog:modal [data-rpg=worlds]').click()
    await page.locator('dialog:modal [data-rpg=load]').first().click()
    await page.waitForFunction(() => window.abyss.state().mode === 'dungeon' && window.abyss.state().tick > 3)
    const bag = async () => { await page.keyboard.press('h'); await page.locator('dialog.run-bag:modal').waitFor() }
    await bag()
    near((await probe(page)).rect, shared, tag + ' bag shares the gear layout')
    check(tag + ': local expedition bag opens with the layout saved from the gear view')
    const resume = async () => {
      await page.reload(); await page.waitForFunction(() => Boolean(window.abyss))
      await page.locator('[data-enter=game]').click()
      await page.locator('.rpg-dialog [data-rpg=load]').first().click()
      await page.waitForFunction(() => window.abyss.state().mode === 'dungeon' && window.abyss.state().tick > 3)
      await bag()
    }
    await suite(page, 'local bag ' + tag, bag, { reload: resume })
    await shot(page, 'after-moved-local-bag-' + tag)
    await leakCheck(page, 'local bag ' + tag, bag)
    // Fullscreen: open in fullscreen, then exit fullscreen during a live gesture.
    await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('dialog:modal'))
    await page.locator('.hud [data-page=settings]').click()
    await page.locator('.settings [data-action=fullscreen]').click()
    await page.waitForFunction(() => Boolean(document.fullscreenElement))
    await page.locator('.settings [data-close]').click()
    await bag()
    let q = await probe(page)
    const inFullscreen = q.rect
    assert.ok(q.hits.resize && q.hits.close, 'handles hit-test above the fullscreen root')
    await drag(page, q.empty, [q.empty[0] - 40, q.empty[1]], { end: 'hold' })
    await page.evaluate(() => document.exitFullscreen())
    await page.waitForFunction(() => !document.fullscreenElement)
    // fullscreenchange is dispatched with the next rendering update, after fullscreenElement already reads null.
    await frames(page)
    if (page.touch) await touch(page, 'touchEnd', []); else await page.mouse.up()
    await frames(page)
    q = await probe(page)
    near(q.rect, inFullscreen, tag + ' fullscreen exit cancels gesture')
    check(tag + ': panel opens above the fullscreen root; leaving fullscreen mid-gesture cancels and re-clamps')
    // Normal drop flow after gestures.
    const drops = (await gameState(page)).drops
    await page.locator('dialog.run-bag:modal [data-bag=drop][data-id=bag-ammo-1]').click()
    await page.locator('dialog.run-bag:modal [data-bag=drop][data-id=bag-ammo-1]').click()
    await page.waitForFunction(count => window.abyss.state().drops === count + 1, drops)
    check(tag + ': real confirm-drop flow still works after layout gestures')
    // Joystick (touch) or W (keyboard) held while opening the bag leaves no stuck input.
    if (page.touch) {
      const stick = await page.locator('.joystick').boundingBox()
      const c = [stick.x + stick.width / 2, stick.y + stick.height / 2]
      await touch(page, 'touchStart', [c]); await touch(page, 'touchMove', [[c[0], c[1] - 40]])
      await page.waitForTimeout(250)
      await page.keyboard.press('h')
      await page.locator('dialog.run-bag:modal').waitFor()
      await touch(page, 'touchEnd', [])
    } else {
      await page.keyboard.down('w'); await page.waitForTimeout(250)
      await page.keyboard.press('h')
      await page.locator('dialog.run-bag:modal').waitFor()
      await page.keyboard.up('w')
    }
    await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('dialog:modal'))
    await page.waitForTimeout(400)
    const still = await gameState(page)
    await page.waitForTimeout(600)
    const later = await gameState(page)
    assert.ok(Math.hypot(later.player.x - still.player.x, later.player.z - still.player.z) < .02, 'no stuck movement ' + JSON.stringify([still.player, later.player]))
    check(tag + ': ' + (page.touch ? 'joystick' : 'W key') + ' held while opening the bag leaves no stuck input after closing')
    await bag()
    await resetCheck(page, 'local bag ' + tag, result.baseline['local-' + tag]?.bag)
    if (result.baseline['local-' + tag]?.bag) check(tag + ': local bag default equals Alpha.13 after reset')
    await shot(page, 'after-reset-local-bag-' + tag)
    return rects
  } finally { await page.context().close(); await app.stop() }
}

// ---------- online paths ----------
async function walkTo(page, x, z) {
  const keys = ['KeyW', 'KeyA', 'KeyS', 'KeyD'], prior = new Set(), deadline = performance.now() + 45_000
  try {
    while (performance.now() < deadline) {
      const { player, yaw } = await page.evaluate(() => window.abyss.state())
      const dx = x - player.x, dz = z - player.z
      if (Math.hypot(dx, dz) < 1.1) return
      const horizontal = -dx * Math.cos(yaw) + dz * Math.sin(yaw), vertical = dx * Math.sin(yaw) + dz * Math.cos(yaw)
      const next = new Set([Math.abs(vertical) > .28 && (vertical > 0 ? 'KeyW' : 'KeyS'), Math.abs(horizontal) > .28 && (horizontal > 0 ? 'KeyD' : 'KeyA')].filter(Boolean))
      for (const key of keys) if (prior.has(key) !== next.has(key)) { if (next.has(key)) await page.keyboard.down(key); else await page.keyboard.up(key) }
      prior.clear(); for (const key of next) prior.add(key)
      await new Promise(resolve => setTimeout(resolve, 120))
    }
    const diagnostic = await page.evaluate(() => ({ player: window.abyss.state().player, mode: window.abyss.state().mode, modal: document.querySelector('dialog:modal')?.className ?? null,
      stage: document.querySelector('.room-lobby')?.className, message: document.querySelector('.hud .message, .toast')?.textContent }))
    assert.fail('camp navigation timeout ' + [x, z] + ' ' + JSON.stringify(diagnostic))
  } finally { for (const key of prior) await page.keyboard.up(key) }
}
async function createCharacter(page, name) {
  const creator = page.locator('dialog.online-creator')
  await creator.locator('[name=name]').fill(name)
  await creator.locator('[data-rpg=create]').click()
  await creator.waitFor({ state: 'hidden' })
}
async function onlineSession(directory, viewport, touchInput, verified, { baseline = false } = {}) {
  const temp = verified ? await mkdtemp(join(tmpdir(), 'abyss-inventory-')) : undefined
  const app = await production(directory, { DATABASE_URL: '', ABYSS_DB_PATH: temp ? join(temp, 'rpg.sqlite') : '' })
  const page = await open(viewport, touchInput)
  const tag = (verified ? 'verified-' : 'temporary-') + viewport.width + 'x' + viewport.height
  const rects = {}, persist = verified
  try {
    // The SQLite worker can still be starting when the HTTP port opens.
    let health
    for (const deadline = Date.now() + 15_000; ;) {
      health = await (await fetch(app.url + '/health')).json()
      if (health.persistence === (verified ? 'ready' : 'temporary') || Date.now() > deadline) break
      await new Promise(resolve => setTimeout(resolve, 250))
    }
    assert.equal(health.persistence, verified ? 'ready' : 'temporary')
    assert.equal(health.version, '0.1.0-alpha.13')
    await page.goto(app.url + (persist ? '/?capture&persist' : '/?capture'))
    await page.waitForFunction(() => Boolean(window.abyss))
    await page.locator('.menu [data-page=multiplayer]').click()
    await page.locator('[data-mp=create]').click()
    if (verified) {
      await page.waitForFunction(() => !document.querySelector('[value=verified]').disabled)
      await page.locator('[name=account-mode]').selectOption('verified')
      await page.waitForFunction(() => document.querySelector('.online-profile details').open)
      await page.locator('[data-profile=signup]').click()
      await page.locator('[data-profile=character]').click()
      await createCharacter(page, 'Pano Gezgin')
      await page.waitForFunction(() => Boolean(document.querySelector('[name=online-character]')?.value))
      await page.locator('[name=online-world-name]').fill('Pano Yolu')
      await page.locator('[data-profile=world]').click()
      await page.waitForFunction(() => Boolean(document.querySelector('[name=online-world]')?.value))
    } else {
      await page.locator('[data-mp=creator]').click()
      await createCharacter(page, 'Pano Gezgin')
      await page.locator('[name=world-name]').fill('Pano Yolu')
      await page.locator('[name=seed]').fill('31')
      await page.locator('[name=length]').selectOption('short')
    }
    await page.locator('[name=room-name]').fill('Pano')
    await page.locator('[name=capacity]').selectOption('1')
    await page.locator('[data-action=create-room]').click()
    await page.waitForFunction(() => window.abyss.state().mode === 'lobby')
    await page.locator('.room-lobby [data-action=ready]').click()
    await page.locator('.room-lobby [data-action=start]').click()
    await page.locator('.room-lobby.shared-camp').waitFor()
    // Station views (smith; also the verified trade list) on the same dialog.
    await walkTo(page, 5.1, -.7)
    await page.keyboard.press('e')
    const dialog = page.locator('dialog.online-economy:modal')
    await dialog.getByRole('heading', { name: 'Demirci', exact: true }).waitFor()
    rects.smith = (await probe(page)).rect
    const base = result.baseline[tag]
    if (!baseline) await otherView(page, tag + ' smith station', base?.smith)
    // Unequip the starting torso through the real smith UI so the expedition bag holds one real item.
    await dialog.locator('[data-item-template=rags]').getByRole('button', { name: 'Çıkar', exact: true }).click()
    await page.waitForFunction(() => /1\/\d+ yuva/.test(document.querySelector('dialog.online-economy')?.textContent ?? ''))
    await dialog.getByRole('button', { name: 'Kapat', exact: true }).click()
    if (verified && !baseline) {
      await page.locator('[data-action=trade-nearby]').click()
      await dialog.getByRole('heading', { name: 'Takas', exact: true }).waitFor()
      await otherView(page, tag + ' trade list')
      await dialog.getByRole('button', { name: 'Kapat', exact: true }).click()
    }
    // Through the camp centre: the direct line from the smith counter to the portal can snag on set pieces.
    await walkTo(page, 1.5, -3.5)
    await walkTo(page, 0, -9.9)
    await page.locator('.room-lobby [data-action=ready]').click()
    await page.waitForFunction(() => !document.querySelector('.room-lobby [data-action=start]')?.disabled)
    await page.locator('.room-lobby [data-action=start]').click()
    await page.waitForFunction(() => Boolean(window.abyss.state().world?.checksum) && window.abyss.state().mode === 'online')
    const bag = async () => { await page.keyboard.press('h'); await dialog.getByRole('heading', { name: 'Sefer çantası', exact: true }).waitFor() }
    await bag()
    rects.expedition = (await probe(page)).rect
    if (baseline) { await shot(page, 'before-online-expedition-' + tag); return rects }
    if (base?.expedition) { near(rects.expedition, base.expedition, tag + ' expedition default equals Alpha.13'); check(tag + ': default online expedition rect equals Alpha.13 within ±' + TOL + ' px') }
    result.defaults['online-expedition-' + tag] = rects.expedition
    await shot(page, 'after-default-online-expedition-' + tag)
    const saved = await suite(page, 'online expedition ' + tag, bag, { online: true, persist })
    await shot(page, 'after-moved-online-expedition-' + tag)
    // Real server rerender (drop confirm → economy-result + inventory snapshot) while the layout is customized and, on touch, mid-gesture.
    const p = await probe(page), A = area(p.view), received = await page.evaluate(() => window.__inv.received().inventory ?? 0)
    const drop = dialog.getByRole('button', { name: 'Yere bırak', exact: true })
    if (page.touch) await drag(page, p.empty, [p.empty[0] - 30, p.empty[1] + 10], { end: 'hold' })
    const confirm = dialog.getByRole('button', { name: 'Bırakmayı onayla', exact: true })
    if (page.touch) { await drop.evaluate(button => button.click()); await confirm.evaluate(button => button.click()) }
    else { await drop.click(); await confirm.click() }
    await page.waitForFunction(count => (window.__inv.received().inventory ?? 0) > count && /0\/\d+ yuva/.test(document.querySelector('dialog.online-economy')?.textContent ?? ''), received)
    const mid = await probe(page)
    assert.deepEqual(mid.handles, { grip: 1, reset: 1, resize: 1 })
    if (page.touch) {
      near(mid.rect, expectMove(saved, -30, 10, A), tag + ' snapshot keeps live rect')
      await touch(page, 'touchMove', [[p.empty[0] - 45, p.empty[1] + 10]]); await touch(page, 'touchEnd', [])
      await frames(page)
      near((await probe(page)).rect, expectMove(saved, -45, 10, A), tag + ' gesture completes after snapshot')
    } else near(mid.rect, saved, tag + ' snapshot keeps saved rect')
    check(tag + ': real server inventory snapshot after confirm-drop rerenders without resetting the ' + (page.touch ? 'active gesture rect' : 'saved rect') + ' or duplicating handles')
    await leakCheck(page, 'online expedition ' + tag, bag)
    // Content changed after the drop, so the auto-height default is checked as CSS default (no inline rect), not against the first rect.
    await resetCheck(page, 'online expedition ' + tag)
    result.network[tag] = { sent: await page.evaluate(() => window.__inv.sent()), received: await page.evaluate(() => window.__inv.received()) }
    return rects
  } finally { await page.context().close(); await app.stop(); if (temp) await rm(temp, { recursive: true, force: true }) }
}

try {
  const matrix = [
    [{ width: 844, height: 390 }, true, true], [{ width: 1280, height: 720 }, false, true],
    [{ width: 740, height: 360 }, true, false], [{ width: 915, height: 412 }, true, false], [{ width: 960, height: 540 }, false, false]
  ]
  // ABYSS_INVENTORY_ONLY=local-844x390,temporary,verified narrows a debugging run; the default runs everything.
  const only = process.env.ABYSS_INVENTORY_ONLY?.split(',')
  const wanted = name => !only || only.includes(name)
  if (process.env.ABYSS_BASELINE_DIR) {
    for (const [viewport, touchInput] of matrix) if (wanted('local-' + viewport.width + 'x' + viewport.height)) result.baseline['local-' + viewport.width + 'x' + viewport.height] = await localSession(process.env.ABYSS_BASELINE_DIR, viewport, touchInput, { baseline: true })
    if (wanted('temporary')) result.baseline['temporary-844x390'] = await onlineSession(process.env.ABYSS_BASELINE_DIR, { width: 844, height: 390 }, true, false, { baseline: true })
    if (wanted('verified')) result.baseline['verified-1280x720'] = await onlineSession(process.env.ABYSS_BASELINE_DIR, { width: 1280, height: 720 }, false, true, { baseline: true })
  }
  for (const [viewport, touchInput, full] of matrix) if (wanted('local-' + viewport.width + 'x' + viewport.height)) await localSession(process.cwd(), viewport, touchInput, { full })
  if (wanted('temporary')) await onlineSession(process.cwd(), { width: 844, height: 390 }, true, false)
  if (wanted('verified')) await onlineSession(process.cwd(), { width: 1280, height: 720 }, false, true)
  if (only) result.partial = only
  assert.deepEqual(result.issues, [])
  await writeFile(new URL('../reports/inventory-window0-browser.json', import.meta.url), JSON.stringify(result, null, 2) + '\n')
  console.log(JSON.stringify({ checks: result.checks.length, leaks: result.leaks, issues: result.issues }, null, 2))
} finally { await engine.close() }

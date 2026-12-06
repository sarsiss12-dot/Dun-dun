import assert from 'node:assert/strict'
import test from 'node:test'
import { availableArea, clampRect, denormalizeRect, layoutStore, minimumSize, moveRect, normalizeRect, parseLayout, PANEL_MIN, resizeRect, type Rect } from '../client/ui/panel-layout.js'

const none = { top: 0, right: 0, bottom: 0, left: 0 }
const area = (w: number, h: number, insets = none) => availableArea({ x: 0, y: 0, w, h }, insets)
const inside = (rect: Rect, a: Rect) => rect.x >= a.x - 1e-9 && rect.y >= a.y - 1e-9 && rect.x + rect.w <= a.x + a.w + 1e-9 && rect.y + rect.h <= a.y + a.h + 1e-9
const finite = (rect: Rect) => Object.values(rect).every(Number.isFinite)

test('available area removes safe-area insets and an 8 px margin and never goes negative', () => {
  assert.deepEqual(area(740, 360), { x: 8, y: 8, w: 724, h: 344 })
  assert.deepEqual(area(844, 390, { top: 0, right: 34, bottom: 21, left: 47 }), { x: 55, y: 8, w: 747, h: 353 })
  assert.deepEqual(availableArea({ x: 0, y: 0, w: 10, h: 12 }, none), { x: 8, y: 8, w: 0, h: 0 })
  assert.deepEqual(availableArea({ x: NaN, y: 0, w: Infinity, h: -5 }, { top: NaN, right: -3, bottom: 0, left: 0 }), { x: 8, y: 8, w: 0, h: 0 })
})

test('min/max clamp keeps the panel on screen at every size including tiny viewports', () => {
  const desktop = area(1280, 720)
  assert.deepEqual(clampRect({ x: -500, y: 9999, w: 100, h: 50 }, desktop), { x: 8, y: 704 - 220 + 8, w: PANEL_MIN.w, h: PANEL_MIN.h })
  assert.deepEqual(clampRect({ x: 0, y: 0, w: 5000, h: 5000 }, desktop), desktop)
  const tiny = area(300, 200)
  assert.deepEqual(minimumSize(tiny), { w: 284, h: 184 })
  const rect = clampRect({ x: 40, y: 40, w: 600, h: 600 }, tiny)
  assert.deepEqual(rect, tiny)
  for (const [w, h] of [[740, 360], [844, 390], [915, 412], [1280, 720], [520, 700], [1, 1], [0, 0]]) {
    const a = area(w, h)
    for (const candidate of [{ x: -1e6, y: -1e6, w: -10, h: NaN }, { x: 1e6, y: 1e6, w: 1e6, h: 1e6 }, { x: NaN, y: Infinity, w: 300, h: 300 }]) {
      const result = clampRect(candidate, a)
      assert.ok(finite(result) && result.w >= 0 && result.h >= 0 && inside(result, a), JSON.stringify({ w, h, result }))
    }
  }
})

test('move and bottom-right resize keep the anchor and respect bounds', () => {
  const a = area(844, 390), start = { x: 100, y: 50, w: 400, h: 260 }
  assert.deepEqual(moveRect(start, 30, -20, a), { x: 130, y: 30, w: 400, h: 260 })
  assert.deepEqual(moveRect(start, 5000, 5000, a), { x: 8 + 828 - 400, y: 8 + 374 - 260, w: 400, h: 260 })
  assert.deepEqual(resizeRect(start, 50, 40, a), { x: 100, y: 50, w: 450, h: 300 })
  assert.deepEqual(resizeRect(start, -5000, -5000, a), { x: 100, y: 50, w: PANEL_MIN.w, h: PANEL_MIN.h })
  assert.deepEqual(resizeRect(start, 5000, 5000, a), { x: 100, y: 50, w: 8 + 828 - 100, h: 8 + 374 - 50 })
})

test('normalized layout round-trips on the same viewport and re-fits other viewports without losing edges', () => {
  const desktop = area(1280, 720), phone = area(740, 360)
  const rect = { x: 300, y: 120, w: 640, h: 400 }
  const normal = normalizeRect(rect, desktop)
  const back = denormalizeRect(normal, desktop)
  for (const key of ['x', 'y', 'w', 'h'] as const) assert.ok(Math.abs(back[key] - rect[key]) < 1e-6)
  const right = normalizeRect({ x: 8 + 1264 - 500, y: 8, w: 500, h: 300 }, desktop)
  const moved = denormalizeRect(right, phone)
  assert.ok(Math.abs(moved.x + moved.w - (phone.x + phone.w)) < 1e-6, 'right-docked stays right-docked')
  assert.ok(inside(moved, phone) && moved.w >= PANEL_MIN.w && moved.h >= PANEL_MIN.h)
  assert.ok(inside(denormalizeRect(normalizeRect(rect, desktop), area(320, 240)), area(320, 240)))
})

test('invalid persisted layouts fall back to the default', () => {
  const valid = { v: 1, x: .2, y: .4, w: .5, h: .6 }
  assert.deepEqual(parseLayout(JSON.stringify(valid)), valid)
  for (const bad of ['', '{', 'null', '[]', '1', JSON.stringify({ ...valid, v: 0 }), JSON.stringify({ ...valid, v: 2 }), JSON.stringify({ x: .2, y: .4, w: .5 }),
    JSON.stringify({ ...valid, x: -0.1 }), JSON.stringify({ ...valid, y: 1.2 }), JSON.stringify({ ...valid, w: 0 }), JSON.stringify({ ...valid, h: 3 }),
    JSON.stringify({ ...valid, w: '0.5' }), '{"v":1,"x":0.2,"y":0.4,"w":1e999,"h":0.6}', undefined, null, { ...valid, h: NaN }])
    assert.equal(parseLayout(bad), undefined, String(bad))
})

class MemoryStorage {
  data = new Map<string, string>(); writes = 0; fail = false
  getItem(key: string) { if (this.fail) throw new Error('SecurityError'); return this.data.get(key) ?? null }
  setItem(key: string, value: string) { if (this.fail) throw new Error('QuotaExceededError'); this.writes++; this.data.set(key, value) }
  removeItem(key: string) { if (this.fail) throw new Error('SecurityError'); this.data.delete(key) }
}
const KEY = 'dun-abyss:panel-layout:inventory:1'

test('layout store saves, resets only its own key and falls back to memory on storage errors', () => {
  const disk = new MemoryStorage()
  disk.data.set('other', 'keep')
  const store = layoutStore(KEY, true, () => disk as unknown as Storage)
  assert.equal(store.load(), undefined)
  store.save({ v: 1, x: .1, y: .2, w: .3, h: .4 })
  assert.equal(disk.writes, 1)
  assert.deepEqual(layoutStore(KEY, true, () => disk as unknown as Storage).load(), { v: 1, x: .1, y: .2, w: .3, h: .4 })
  store.clear()
  assert.deepEqual([...disk.data.keys()], ['other'])
  disk.data.set(KEY, '{"v":1,"x":NaN}')
  assert.equal(store.load(), undefined)

  const broken = new MemoryStorage(); broken.fail = true
  const fallback = layoutStore(KEY, true, () => broken as unknown as Storage)
  assert.equal(fallback.load(), undefined)
  assert.equal(fallback.mode, 'memory')
  fallback.save({ v: 1, x: .5, y: .5, w: .5, h: .5 })
  assert.deepEqual(fallback.load(), { v: 1, x: .5, y: .5, w: .5, h: .5 })
  const throwing = layoutStore(KEY, true, () => { throw new Error('denied') })
  throwing.save({ v: 1, x: 0, y: 0, w: 1, h: 1 })
  assert.equal(throwing.mode, 'memory')
})

test('capture mode without persist never touches the disk', () => {
  const disk = new MemoryStorage()
  disk.data.set(KEY, JSON.stringify({ v: 1, x: .1, y: .1, w: .5, h: .5 }))
  const store = layoutStore(KEY, false, () => disk as unknown as Storage)
  assert.equal(store.load(), undefined)
  store.save({ v: 1, x: .2, y: .2, w: .6, h: .6 })
  store.clear()
  assert.equal(disk.writes, 0)
  assert.ok(disk.data.has(KEY))
})

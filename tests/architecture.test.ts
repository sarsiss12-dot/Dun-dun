import assert from 'node:assert/strict'
import { test } from 'node:test'
import { slab } from '../client/assets/geometry.js'
import { seededRandom } from '../shared/world/random.js'

test('interior floor stone keeps visible face normals and reduces triangle count', () => {
  const full = slab(.93, .93, .12, .045, seededRandom(109))
  const inside = slab(.93, .93, .12, .045, seededRandom(109), { axis: 2, direction: 1 })
  const draw = inside.getIndex()!
  const normals = inside.getAttribute('normal')
  assert.ok(draw.count < full.getAttribute('position').count)
  assert.ok(draw.count > 0)
  assert.ok(Array.from(draw.array).every(index => normals.getZ(index) >= -.46))
  full.dispose(); inside.dispose()
})

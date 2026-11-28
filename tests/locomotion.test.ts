import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cameraRelative } from '../client/input/direction.js'
import { footPlant, GAITS } from '../shared/combat/locomotion.js'
import { Simulation } from '../shared/combat/simulation.js'

test('camera influences movement axes with no facing or aim field', () => {
  assert.deepEqual(cameraRelative({ x: 0, z: 1 }, Math.PI / 2), { x: 1, z: Math.cos(Math.PI / 2) })
})

test('walk, run and sprint progress the stride by actual distance; the grounded foot cancels body travel', () => {
  for (const gait of ['walk', 'run', 'sprint'] as const) {
    const simulation = new Simulation(14, false)
    const player = simulation.addPlayer('p', { x: 2, z: 2 })
    const command = { x: 1, z: 0, walk: gait === 'walk', sprint: gait === 'sprint' }
    const a = footPlant(.12, gait), b = footPlant(.15, gait)
    assert.equal(a.height, 0)
    assert.ok(Math.abs(b.travel - a.travel + .03 * GAITS[gait].stride) < 1e-6)
    simulation.step(new Map([['p', command]]))
    assert.equal(player.gait, gait)
    assert.ok(Math.abs(player.stride - (player.x - 2) / GAITS[gait].stride) < 1e-6)
  }
})

test('intentional walk, run and sprint cycles are distinct and slower than alpha.1 run and sprint', () => {
  const cadence = (gait: 'walk' | 'run' | 'sprint') => GAITS[gait].pace / GAITS[gait].stride
  assert.ok(cadence('walk') < cadence('run') && cadence('run') < cadence('sprint'))
  assert.ok(cadence('run') < 3.55 * 5.2 / (2 * Math.PI))
  assert.ok(cadence('sprint') < 5.75 * 5.2 / (2 * Math.PI))
})

import { performance } from 'node:perf_hooks'
import { FixedClock } from '../../shared/world/timestep.js'

export function runLoop(step: () => void) {
  const clock = new FixedClock()
  let last = performance.now()
  const timer = setInterval(() => {
    const now = performance.now()
    clock.advance((now - last) / 1000, step)
    last = now
  }, 8)
  return () => clearInterval(timer)
}

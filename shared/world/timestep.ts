export const TICK_RATE = 60
export const STEP = 1 / TICK_RATE
export class FixedClock {
  private accumulator = 0
  advance(delta: number, step: () => void) {
    this.accumulator += Math.min(.2, Math.max(0, delta))
    while (this.accumulator + 1e-9 >= STEP) {
      this.accumulator -= STEP
      step()
    }
    return Math.max(0, this.accumulator / STEP)
  }
}

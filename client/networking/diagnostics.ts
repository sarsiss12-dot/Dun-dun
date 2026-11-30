type NetworkStage = 'dial' | 'open' | 'welcome' | 'resumed' | 'first-snapshot' | 'resync' | 'disconnect' |
  'reconnect' | 'closed' | 'protocol' | 'hidden' | 'visible'

// Only stage names and relative times are collected. Wire messages, URLs, and account/room identifiers stay out.
export class NetworkDiagnostics {
  private readonly started = performance.now()
  private readonly events: { stage: NetworkStage; ms: number }[] = []
  private snapshotTime?: number
  private received = false
  reconnects = 0
  resyncs = 0

  mark(stage: NetworkStage) {
    if (this.events.length === 96) this.events.shift()
    this.events.push({ stage, ms: Math.round(performance.now() - this.started) })
    if (stage === 'resumed') this.reconnects++
    if (stage === 'resync') this.resyncs++
  }
  snapshot() {
    this.snapshotTime = performance.now()
    if (!this.received) { this.received = true; this.mark('first-snapshot') }
  }
  get snapshotAge() { return this.snapshotTime === undefined ? undefined : Math.round(performance.now() - this.snapshotTime) }

  export() {
    return { events: this.events.slice(), reconnects: this.reconnects, resyncs: this.resyncs, snapshotAgeMs: this.snapshotAge }
  }
}

import { NetworkDiagnostics } from './diagnostics.js'
import { applyDelta } from '../../shared/protocol/delta.js'
import type { Snapshot } from '../../shared/protocol/messages.js'
import { angleDelta } from '../../shared/combat/rules.js'
import type { Command } from '../../shared/combat/simulation.js'
import { PROTOCOL, type ClientMessage, type Join, type ServerMessage } from '../../shared/protocol/messages.js'

export class Connection {
  private socket?: WebSocket
  private sequence = 0
  private lastSnapshot = -1
  private baseline?: Snapshot
  private awaitingBaseline = false
  private token?: string
  private timer?: number
  private dialNotice?: number
  private dialDeadline?: number
  private retryAt = 0
  private retry = 0
  private disposed = false
  private pending: { sequence: number; command: Command }[] = []
  private heartbeat: number
  private pings = new Map<number, number>()
  readonly diagnostics = new NetworkDiagnostics()
  private readonly lifecycle = new AbortController()
  private readonly visibility = () => this.diagnostics.mark(document.hidden ? 'hidden' : 'visible')
  stats = { rtt: 0, jitter: 0, snapshots: 0, inputs: 0, incoming: 0, outgoing: 0, corrections: 0, correction: 0 }
  constructor(private request: Omit<Join, 'type' | 'v' | 'token'>, private onPacket: (packet: ServerMessage) => void,
    private state: (status: 'waiting' | 'resuming' | 'closed') => void) {
    document.addEventListener('visibilitychange', this.visibility, { signal: this.lifecycle.signal })
    this.heartbeat = window.setInterval(() => {
      if (this.socket?.readyState !== WebSocket.OPEN || !this.token) return
      const nonce = Math.floor(performance.now())
      this.pings.clear()
      this.pings.set(nonce, performance.now())
      this.send({ type: 'ping', nonce })
    }, 1700)
    this.open()
  }
  private open() {
    const url = new URL('/ws', window.location.href)
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
    this.diagnostics.mark(this.token ? 'reconnect' : 'dial')
    const socket = this.socket = new WebSocket(url)
    if (!this.token) this.dialNotice = window.setTimeout(() => this.state('waiting'), 5000)
    this.dialDeadline = window.setTimeout(() => socket.close(4000, 'Connection timeout'), 24_000)
    socket.onopen = () => {
      if (socket !== this.socket || this.disposed) return
      this.diagnostics.mark('open')
      this.send({ ...this.request, type: 'join', v: PROTOCOL,
        mode: this.token ? 'resume' : this.request.mode, token: this.token })
    }
    socket.onmessage = event => {
      this.stats.incoming += new TextEncoder().encode(event.data).length
      if (socket !== this.socket || this.disposed) return
      let packet = JSON.parse(event.data) as ServerMessage
      if (packet.type === 'delta') {
        if (packet.sequence <= this.lastSnapshot || this.awaitingBaseline) return
        const snapshot = applyDelta(this.baseline, packet)
        if (!snapshot) {
          this.awaitingBaseline = this.send({ type: 'resync' })
          if (this.awaitingBaseline) this.diagnostics.mark('resync')
          return
        }
        packet = snapshot
      }
      if (packet.type === 'welcome' || packet.type === 'error') {window.clearTimeout(this.dialNotice);window.clearTimeout(this.dialDeadline)}
      if (packet.type === 'welcome') {
        if (packet.v !== PROTOCOL) { this.dispose(); return }
        this.diagnostics.mark(this.token ? 'resumed' : 'welcome')
        this.token = packet.token
        this.request.room = packet.room
        this.retry = 0
        this.retryAt = 0
        this.pending.length = 0
        this.baseline = undefined
        this.lastSnapshot = -1
        this.awaitingBaseline = false
      } else if (packet.type === 'snapshot') {
        if (packet.sequence <= this.lastSnapshot) return
        this.lastSnapshot = packet.sequence
        this.baseline = packet
        this.awaitingBaseline = false
        this.stats.snapshots++
        this.diagnostics.snapshot()
      } else if (packet.type === 'pong') {
        const sent = this.pings.get(packet.nonce)
        if (sent !== undefined) {
          const rtt = performance.now() - sent
          this.stats.jitter += (Math.abs(this.stats.rtt - rtt) - this.stats.jitter) * .22
          this.stats.rtt = rtt
        }
      } else if (packet.type==='error' && (packet.code === 'protocol' || packet.code === 'session')) {
        if (packet.code === 'protocol') this.diagnostics.mark('protocol')
        this.token = undefined
      }
      this.onPacket(packet)
    }
    socket.onclose = event => {
      window.clearTimeout(this.dialNotice)
      window.clearTimeout(this.dialDeadline)
      if (this.disposed || socket !== this.socket) return
      this.pending.length = 0
      this.diagnostics.mark('disconnect')
      if (event.code === 1008 || !this.token) { this.diagnostics.mark('closed'); this.state('closed'); return }
      this.retryAt ||= performance.now() + 29_000
      if (performance.now() >= this.retryAt) { this.diagnostics.mark('closed'); this.state('closed'); return }
      this.state('resuming')
      this.timer = window.setTimeout(() => this.open(), Math.min(4500, 450 * 2 ** this.retry++))
    }
  }
  send(packet: ClientMessage) {
    if (this.socket?.readyState !== WebSocket.OPEN || this.socket.bufferedAmount > 16_384) return false
    const body = JSON.stringify(packet)
    this.socket.send(body)
    this.stats.outgoing += new TextEncoder().encode(body).length
    return true
  }
  input(command: Command, targetId: string | undefined, epoch: number) {
    // Camera mode stays local. The server receives bounded horizontal facing intent.
    const { targetYaw: _localTarget, ...wire } = command
    if (wire.facingYaw !== undefined) wire.facingYaw = angleDelta(wire.facingYaw, 0)
    const scale = Math.max(1, Math.hypot(command.x, command.z))
    wire.x /= scale; wire.z /= scale
    const sequence = ++this.sequence
    if (!this.send({ type: 'input', ...wire, sequence, epoch, snapshotAck: Math.max(0, this.lastSnapshot), targetId })) return false
    this.stats.inputs++
    this.pending.push({ sequence, command })
    if (this.pending.length > 32) this.pending.shift()
    return true
  }
  reconcile(ack: number, replay: (command: Command) => void) {
    this.pending = this.pending.filter(frame => frame.sequence > ack)
    for (const frame of this.pending) replay(frame.command)
  }
  interrupt() { this.socket?.close(4000, 'Connection interrupted') }
  resetPrediction() { this.pending.length = 0 }
  dispose() {
    this.disposed = true
    this.lifecycle.abort()
    this.send({ type: 'leave' })
    window.clearTimeout(this.timer)
    window.clearTimeout(this.dialNotice)
    window.clearTimeout(this.dialDeadline)
    window.clearInterval(this.heartbeat)
    if (this.socket?.readyState === WebSocket.OPEN || this.socket?.readyState === WebSocket.CONNECTING) this.socket.close()
  }
}

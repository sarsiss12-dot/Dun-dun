import { PROTOCOL, type ServerMessage } from '../../shared/protocol/messages.js'
import type { Command } from '../../shared/combat/simulation.js'

export class Connection {
  private socket: WebSocket
  private sequence = 0
  private lastSend = -1
  private lastTick = -1
  constructor(room: string, onPacket: (packet: ServerMessage) => void, onClose: () => void) {
    const url = new URL('/ws', window.location.href)
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
    this.socket = new WebSocket(url)
    this.socket.onopen = () => this.socket.send(JSON.stringify({ type: 'join', v: PROTOCOL, room }))
    this.socket.onclose = onClose
    this.socket.onmessage = e => {
      const packet = JSON.parse(e.data) as ServerMessage
      if (packet.type === 'snapshot') {
        if (packet.tick <= this.lastTick) return
        this.lastTick = packet.tick
      }
      onPacket(packet)
    }
  }
  move(command: Command, now: number) {
    if (this.socket.readyState !== WebSocket.OPEN || now - this.lastSend < 48 || this.socket.bufferedAmount > 4096) return
    this.lastSend = now
    this.socket.send(JSON.stringify({ type: 'move', sequence: ++this.sequence, x: command.x, z: command.z }))
  }
  dispose() {
    this.socket.onclose = null
    this.socket.onmessage = null
    this.socket.close()
  }
}

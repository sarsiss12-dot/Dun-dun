import type { Peer } from '../../shared/protocol/messages.js'

export class SnapshotTimeline {
  private previous = new Map<string, Peer>()
  private current = new Map<string, Peer>()
  private at = 0
  private duration = 50
  accept(peers: Peer[], now: number) {
    this.previous = this.current
    this.current = new Map(peers.map(peer => [peer.id, peer]))
    this.duration = Math.min(125, Math.max(35, now - this.at))
    this.at = now
  }
  sample(id: string, now: number) {
    const next = this.current.get(id)
    if (!next) return
    const prior = this.previous.get(id) ?? next
    const blend = Math.min(1, Math.max(0, (now - this.at) / this.duration))
    return { y: prior.y + (next.y - prior.y) * blend, x: prior.x + (next.x - prior.x) * blend, z: prior.z + (next.z - prior.z) * blend }
  }
  clear() { this.previous.clear(); this.current.clear(); this.at = 0 }
}

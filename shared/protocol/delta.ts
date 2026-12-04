import { ACTOR_FIELDS, type Peer, type Snapshot } from './messages.js'

const metadata = ['stage', 'host', 'members', 'world', 'open', 'keys', 'escaped', 'broken', 'drops', 'result', 'camp', 'durable', 'temporaryRpg', 'roomInfo', 'runId', 'projectiles'] as const
type Metadata = Pick<Snapshot, typeof metadata[number]>
const peerFields = [...ACTOR_FIELDS.slice(1), 'ack'] as readonly Exclude<keyof Peer, 'id'>[]
const peerBits=peerFields.map((_,i)=>2 ** i)
type PeerPatch = [id: string, mask: number, ...values: unknown[]]
export interface Delta {
  type: 'delta'; baseline: number; sequence: number; tick: number; epoch: number; tickMs: number
  changed: PeerPatch[]; spawn: Peer[]; remove: string[]
  fields: Partial<Omit<Metadata,'camp'>> & { camp?: Snapshot['camp'] | null }; newEvents: Snapshot['events']; eventFloor: number
}

export function encodeDelta(base: Snapshot, next: Snapshot): Delta {
  const previous = new Map(base.peers.map(peer => [peer.id, peer]))
  const changed: PeerPatch[] = [], spawn: Peer[] = []
  for (const peer of next.peers) {
    const old = previous.get(peer.id)
    if (!old) { spawn.push(peer); continue }
    previous.delete(peer.id)
    let mask = 0
    const values: unknown[] = []
    peerFields.forEach((field, i) => {
      if (peer[field] === old[field]) return
      mask += peerBits[i]
      values.push(peer[field] ?? null)
    })
    if (mask) changed.push([peer.id, mask, ...values])
  }
  const fields = Object.fromEntries(metadata.flatMap(key =>
    JSON.stringify(base[key]) === JSON.stringify(next[key]) ? [] : [[key, key === 'camp' ? next[key] ?? null : next[key]]])) as Delta['fields']
  return { type: 'delta', baseline: base.sequence, sequence: next.sequence, epoch: next.epoch, tick: next.tick,
    tickMs: next.tickMs, changed, spawn, remove: [...previous.keys()], fields,
    newEvents: next.events.filter(e => e.id > (base.events.at(-1)?.id ?? 0)), eventFloor: next.events[0]?.id ?? 0 }
}

export function applyDelta(base: Snapshot | undefined, packet: Delta): Snapshot | undefined {
  if (!base || base.sequence !== packet.baseline || base.epoch !== packet.epoch || packet.sequence <= base.sequence) return
  const actors = new Map(base.peers.map(p => [p.id, p]))
  for (const id of packet.remove) actors.delete(id)
  for (const [id, mask, ...values] of packet.changed) {
    const actor = actors.get(id)
    if (!actor || !Number.isSafeInteger(mask) || mask<1 || mask>=2**peerFields.length) return
    let offset = 0
    const patch = Object.fromEntries(peerFields.flatMap((field, i) => Math.floor(mask / peerBits[i]) % 2 ? [[field, values[offset++] ?? undefined]] : []))
    if (offset !== values.length) return
    actors.set(id, { ...actor, ...patch })
  }
  for (const peer of packet.spawn) actors.set(peer.id, peer)
  const { camp, ...fields } = packet.fields
  return { ...base, ...fields, camp: camp === null ? undefined : camp ?? base.camp, sequence: packet.sequence, tick: packet.tick, tickMs: packet.tickMs,
    peers: [...actors.values()], events: packet.eventFloor ? [...base.events.filter(e => e.id >= packet.eventFloor), ...packet.newEvents] : [] }
}

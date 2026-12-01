import { applyDelta } from '../dist/server/shared/protocol/delta.js'
import { PROTOCOL } from '../dist/server/shared/protocol/messages.js'
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'
import { WebSocket } from 'ws'

export async function until(read, label, ms = 6500) {
  const end = performance.now() + ms
  while (performance.now() < end) {
    const value = read()
    if (value) return value
    await delay(12)
  }
  throw new Error('Timed out: ' + label)
}
export async function wire(url, request, impairment, headers) {
  const socket = new WebSocket(url.replace(/^http/, 'ws') + '/ws', { headers })
  const feed = { socket, seq: 0, latest: undefined, welcome: undefined, error: undefined, received: 0, bytes: 0 }
  socket.on('error', () => {})
  let arrival = 0, sent = 0
  const accept = packet => {
    if (packet.type === 'delta') {
      if (packet.sequence <= (feed.latest?.sequence ?? 0)) return
      const next = applyDelta(feed.latest, packet)
      if (!next) {
        if (!feed.resyncPending) { feed.resyncPending = true; feed.send({ type: 'resync' }) }
        return
      }
      packet = next
    } else if (packet.type === 'snapshot') feed.resyncPending = false
    if (packet.type === 'welcome') feed.welcome = packet
    if (packet.type === 'snapshot' && (!feed.latest || packet.sequence > feed.latest.sequence)) { feed.latest = packet; feed.received++ }
    if(packet.type==='inventory') feed.inventory=packet
    if(packet.type==='trade') feed.trade=packet
    if(packet.type==='economy-result') feed.transaction=packet
    if (packet.type === 'error') feed.error = packet.code
    if (packet.type === 'pong') { feed.pong = packet.nonce; feed.pongAt = performance.now() }
  }
  const schedule = (index, action) => {
    if (!impairment) { action(); return }
    const wait = impairment.rtt / 2 + (index % 2 ? impairment.jitter : -impairment.jitter)
    setTimeout(action, wait).unref()
  }
  socket.on('message', raw => {
    feed.bytes += raw.length
    const packet = JSON.parse(String(raw))
    const index = ++arrival
    if (impairment && packet.type === 'delta' && index % 4 === 0) return
    schedule(index, () => accept(packet))
  })
  feed.send = value => schedule(++sent, () => {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(value))
  })
  feed.command = (values = {}) => feed.send({ type: 'input', sequence: ++feed.seq, epoch: feed.latest?.epoch ?? 0, x: 0, z: 0, ...values })
  feed.sendJoin = () => feed.send({ type: 'join', v: PROTOCOL, mode: 'join', kit: 'farmer', name: 'Gezgin', room: '', ...request })
  socket.on('open', feed.sendJoin)
  await until(() => feed.welcome || feed.error, 'join outcome')
  return feed
}
const self = feed => feed.latest?.peers.find(actor => actor.id === feed.welcome.id)
export async function verifyCoop(url) {
  const clients = [], checks = []
  const open = async values => {
    const feed = await wire(url, values)
    clients.push(feed)
    return feed
  }
  try {
    const host = await open({ mode: 'create', name: 'A' }), code = host.welcome.room
    assert.equal((await open({ room: 'NOT-FOUND' })).error, 'room')
    assert.equal((await open({ room: code, v: PROTOCOL - 1 })).error, 'protocol')
    const second = await open({ room: code, name: 'B' })
    const third = await open({ room: code, name: 'C' })
    const fourth = await open({ room: code, name: 'D' })
    assert.equal((await open({ room: code })).error, 'full')
    for (const feed of [host, second, third, fourth]) await until(() => feed.latest?.members.length === 4, 'roster')
    checks.push('1–4 named members, unknown room, fifth rejected, protocol version rejected')

    host.send({ type: 'start' })
    await until(() => host.error === 'ready', 'ready guard')
    for (const feed of [host, second, third, fourth]) feed.send({ type: 'ready', ready: true })
    await until(() => host.latest?.members.every(member => member.ready), 'ready roster')
    second.send({ type: 'start' })
    await until(() => second.error === 'host', 'host authority')
    host.send({ type: 'start' })
    await until(() => fourth.latest?.stage === 'playing', 'authoritative start')
    const far = self(second).x
    second.command({ x: .7 })
    second.send({ type: 'input', sequence: 1, epoch: second.latest.epoch, x: -.7, z: 0 })
    await until(() => self(second).ack === 1 && self(second).x > far + .19, 'movement ACK and duplicate ignored')
    checks.push('ready gate, host start, movement ACK and duplicate input')

    const before = third.latest.tick
    third.command({ facingYaw: -Math.PI / 2, attack: 'heavy' })
    await until(() => third.latest?.broken.includes(0), 'real authoritative break')
    assert.equal(third.latest.drops.filter(drop => drop.id === 0).length, 1)
    assert.ok(third.latest.tick > before)
    third.command({ interact: true })
    await until(() => self(third).gold > 0 && !third.latest.drops.some(drop => drop.id === 0), 'real server loot award')
    const earned = self(third).gold
    third.command({ interact: true })
    await delay(180)
    assert.equal(self(third).gold, earned)
    await until(() => host.latest?.broken.includes(0) && !host.latest.drops.some(drop => drop.id === 0), 'shared break/loot')
    // Alpha.10 party scale raises the skeleton's start HP (85 × party factor); a forged client damage packet must not move it.
    const bone = host.latest?.peers.find(p => p.id === 'bone-0')
    assert.equal(bone.hp, bone.maxHp)
    assert.ok(bone.maxHp >= 85)
    host.send({ type: 'damage', amount: 10000, targetId: 'bone-0' })
    await delay(100)
    assert.equal(host.latest?.peers.find(p => p.id === 'bone-0').hp, bone.maxHp)
    checks.push('server break, shared drop, single pickup and ignored client damage')

    const identity = third.welcome
    third.socket.terminate()
    await until(() => host.latest?.members.some(member => member.id === identity.id && !member.connected), 'disconnect broadcast')
    const resumed = await open({ room: code, mode: 'resume', token: identity.token })
    assert.equal(resumed.welcome.id, identity.id)
    await until(() => resumed.latest?.broken.includes(0) && self(resumed)?.gold === earned, 'reconnect world/loot resync')
    assert.equal((await open({ room: code, mode: 'resume', token: identity.token })).error, 'session')
    resumed.seq = 100
    resumed.command({ dodge: true, x: 1 })
    await until(() => self(resumed).action === 'dodge' || self(resumed).ack === 101, 'dodge server input after resume')
    checks.push('reconnect identity, single controller, current world, dodge ACK')
    fourth.send({ type: 'leave' })
    await until(() => host.latest?.members.length === 3, 'explicit leave')
    const epoch = host.latest.epoch
    host.send({ type: 'reset' })
    await until(() => host.latest?.epoch > epoch, 'host reset')
    assert.equal(host.latest.broken.length, 0)
    assert.equal(host.latest.peers.find(p => p.id === identity.id).gold, 0)
    checks.push('departure and shared room reset')
    return { checks, samples: [host, second, resumed, fourth].map(feed => ({ bytes: feed.bytes, snapshots: feed.received })) }
  } finally {
    for (const feed of clients) { feed.send({ type: 'leave' }); feed.socket.terminate() }
  }
}

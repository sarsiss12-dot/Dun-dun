import { Simulation } from '../../shared/combat/simulation.js'
import { SPAWN } from '../../shared/world/lab.js'
import type { Move, Peer } from '../../shared/protocol/messages.js'
import type { Command } from '../../shared/combat/simulation.js'

interface Participant { slot: number; ack: number; last: number; command: Command }
export class Room {
  readonly simulation = new Simulation(undefined, false)
  private members = new Map<string, Participant>()
  get size() { return this.members.size }
  add(id: string) {
    let slot = 0
    const taken = new Set([...this.members.values()].map(m => m.slot))
    while (taken.has(slot)) slot++
    this.members.set(id, { slot, ack: 0, last: 0, command: { x: 0, z: 0 } })
    this.simulation.addPlayer(id, { x: SPAWN.x + (slot % 2) * 2.2, z: SPAWN.z - Math.floor(slot / 2) * 1.6 })
  }
  remove(id: string) {
    this.members.delete(id)
    const i = this.simulation.actors.findIndex(a => a.id === id)
    if (i >= 0) this.simulation.actors.splice(i, 1)
  }
  input(id: string, packet: Move) {
    const member = this.members.get(id)
    if (!member || packet.sequence <= member.ack) return
    member.ack = packet.sequence
    member.last = this.simulation.tick
    member.command = { x: packet.x, z: packet.z }
  }
  step() {
    const commands = new Map<string, Command>()
    for (const [id, member] of this.members) {
      if (this.simulation.tick - member.last < 22) commands.set(id, member.command)
    }
    this.simulation.step(commands)
  }
  peers(): Peer[] {
    return this.simulation.actors.map(({ id, x, z, yaw, speed }) => ({ id, x, z, yaw, speed, ack: this.members.get(id)!.ack }))
  }
}

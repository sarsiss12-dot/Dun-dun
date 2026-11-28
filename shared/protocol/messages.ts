export const PROTOCOL = 1
export const MAX_PEERS = 4
export interface Join { type: 'join'; v: number; room: string }
export interface Move { type: 'move'; sequence: number; x: number; z: number }
export interface Peer { id: string; x: number; z: number; yaw: number; speed: number; ack: number }
export type ServerMessage =
  | { type: 'welcome'; v: number; id: string; room: string }
  | { type: 'snapshot'; tick: number; peers: Peer[] }
  | { type: 'error'; code: 'protocol' | 'room' | 'full' | 'capacity' }
export function decode(input: string): Join | Move | undefined {
  try {
    const value = JSON.parse(input)
    if (value?.type === 'join' && typeof value.room === 'string' && typeof value.v === 'number') {
      return { type: 'join', v: value.v, room: value.room.trim().toUpperCase() }
    }
    if (value?.type === 'move' && Number.isSafeInteger(value.sequence) && value.sequence > 0 &&
      Number.isFinite(value.x) && Number.isFinite(value.z) && Math.abs(value.x) <= 10 && Math.abs(value.z) <= 10) {
      return { type: 'move', sequence: value.sequence, x: value.x, z: value.z }
    }
  } catch { /* Invalid packets are ignored. */ }
}

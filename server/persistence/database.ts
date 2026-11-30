import type { InventoryView, Offer, Operation } from '../../shared/protocol/economy.js'
import type { ExpeditionRef, ExpeditionState, RecoveredExpedition } from './expedition-state.js'
import { Worker } from 'node:worker_threads'
import type { DungeonOptions } from '../../shared/world/dungeon-options.js'
import type { Character, World } from '../../shared/rpg/save.js'

export type CharacterDraft = Pick<Character, 'name' | 'race' | 'root' | 'look'>
export type WorldDraft = { name: string; seed?: number; options: DungeonOptions }
export interface StoredWorld { world: World; revision: number }
export interface StoredCharacter { character: Character; revision: number }
type Operations = {
  signup: { args: []; result: { session: string; recovery: string } }
  signIn: { args: [recovery: string, previous?: string]; result: string | undefined }
  revoke: { args: [session: string]; result: void }
  list: { args: [session: string]; result: StoredCharacter[] | undefined }
  create: { args: [session: string, draft: CharacterDraft]; result: StoredCharacter | undefined }
  owned: { args: [session: string, id: string]; result: StoredCharacter | undefined }
  worlds: { args: [session: string]; result: StoredWorld[] | undefined }
  createWorld: { args: [session: string, draft: WorldDraft]; result: StoredWorld | undefined }
  ownedWorld: { args: [session: string, id: string]; result: StoredWorld | undefined }
  finishWorld: { args: [id: string, run: string, depth: number]; result: boolean }
  activeExpeditions: { args:[session:string]; result:ExpeditionRef[] }
  checkpoint: { args:[owner:string, revision:number, saved:ExpeditionState]; result:number }
  releaseExpedition: { args:[owner:string, id:string]; result:void }
  recover: { args:[owner:string, room:string, character:string]; result:RecoveredExpedition | undefined }
  inventory: { args:[character:string, depth:number]; result:InventoryView }
  economy: { args:[character:string, depth:number, request:string, operation:Operation]; result:InventoryView | undefined }
  exchange: { args:[id:string, a:string, b:string, one:Offer, two:Offer]; result:boolean }
  award: { args: [character: string, event: string, xp: number, gold: number]; result: boolean }
}
export type DatabaseOperations = { [K in keyof Operations]: (...args: Operations[K]['args']) => Promise<Operations[K]['result']> }
export type DatabaseRequest = { id: number; op: keyof Operations; args: unknown[] }

export class Database {
  private readonly worker: Worker
  private readonly pending = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }>()
  private serial = 0
  private closed = false
  private initialized = false
  private healthy = false
  get available() { return this.initialized && this.healthy && !this.closed }
  readonly ready: Promise<void>

  constructor(path: string, driver: 'sqlite' | 'postgres' = 'sqlite') {
    const entry = driver === 'postgres' ? './postgres-worker.js' : './sqlite-worker.js'
    this.worker = new Worker(new URL(entry, import.meta.url), { workerData: path })
    this.ready = new Promise((resolve, reject) => {
      this.worker.once('message', reply => {
        if (reply.ready) { this.initialized = this.healthy = true; resolve() }
        else reject(new Error('Veritabanı başlatılamadı.'))
      })
      this.worker.once('error', reject)
      this.worker.once('exit', () => reject(new Error('Veritabanı kapandı.')))
    })
    this.worker.on('message', reply => {
      if (typeof reply.available === 'boolean') this.healthy = reply.available
      const request = this.pending.get(reply.id)
      if (!request) return
      this.pending.delete(reply.id)
      if (reply.error) request.reject(new Error('Veritabanı işlemi geri alındı.'))
      else request.resolve(reply.value)
    })
    this.worker.on('error', () => this.fail())
    this.worker.on('exit', () => this.fail())
  }

  private fail() {
    this.closed = true
    for (const request of this.pending.values()) request.reject(new Error('Veritabanına erişilemiyor.'))
    this.pending.clear()
  }

  async call<K extends keyof Operations>(op: K, ...args: Operations[K]['args']): Promise<Operations[K]['result']> {
    await this.ready
    if (this.closed || this.pending.size >= 256) throw new Error('Veritabanı şu anda kullanılamıyor.')
    const id = ++this.serial
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve: value => resolve(value as Operations[K]['result']), reject })
      this.worker.postMessage({ id, op, args })
    })
  }

  async close() {
    if (this.closed) return
    this.closed = true
    // Worker messages are FIFO. Earlier accepted transactions finish before close.
    await new Promise<void>(resolve => {
      this.worker.once('exit', () => resolve())
      this.worker.postMessage(null)
    })
  }
}

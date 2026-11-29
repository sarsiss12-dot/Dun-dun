import { validQuality } from '../../shared/rpg/loot-quality.js'
import { validCheckpoint, type SimCheckpoint } from '../../shared/combat/checkpoint.js'
import { dungeonLab, supportedDungeon } from '../../shared/world/dungeon.js'
import { ITEMS, validQuantity, type Item } from '../../shared/rpg/items.js'
import type { RunResult } from '../../shared/protocol/messages.js'
import type { DungeonOptions } from '../../shared/world/dungeon-options.js'
import type { StoredCharacter, StoredWorld } from './database.js'

export interface ExpeditionMember {
  actor:string; character:string; profile:string; slot:number
  gainedXp:number; bag:Item[]; wear:number
}
export interface ExpeditionState {
  v:1; id:string; room:string; world:string; depth:number; route:number; host:string
  result:RunResult; seed:number; generator:number; checksum:string; options:DungeonOptions
  epoch:number; members:ExpeditionMember[]; scored:string[]; seen:string[]; state:SimCheckpoint
}
export interface RecoveredExpedition {
  revision:number; saved:ExpeditionState; world:StoredWorld; characters:StoredCharacter[]
}
export interface ExpeditionRef { id:string; world:string; room:string; character:string }

export function decodeExpedition(text: string | null) {
  if (!text || text.length>524_288) return
  try {
    const row = JSON.parse(text) as ExpeditionState
    if (row.v!==1 || !supportedDungeon(row.generator) || !validCheckpoint(row.state) ||
        !Array.isArray(row.members) || !row.members.length || row.members.length>4 ||
        new Set(row.members.map(member=>member.character)).size!==row.members.length ||
        new Set(row.members.map(member=>member.actor)).size!==row.members.length ||
        !row.members.some(member=>member.actor===row.host) ||
        row.state.actors.filter(actor=>actor.kind==='human').length!==row.members.length ||
        !row.members.every(member=>row.state.actors.some(actor=>actor.id===member.actor && actor.kind==='human') &&
          Array.isArray(member.bag) && member.bag.length<=30 && Number.isSafeInteger(member.gainedXp) && member.gainedXp>=0) ||
        !Array.isArray(row.scored)||!Array.isArray(row.seen)||!['active','failed','success'].includes(row.result)) return
    const instances = [...row.members.flatMap(member=>member.bag),...row.state.drops.flatMap(drop=>drop.instance?[drop.instance]:[])]
    if(instances.some(item=>!item||typeof item.id!=='string'||!/^[\w:-]{1,96}$/.test(item.id)||
      !Object.hasOwn(ITEMS,item.template)||!validQuantity(item.quantity,item.template)||!validQuality(item))||
      new Set(instances.map(item=>item.id)).size!==instances.length) return
    if (dungeonLab(row.seed,row.options,row.generator).dungeon?.checksum!==row.checksum) return
    return row
  } catch { return }
}

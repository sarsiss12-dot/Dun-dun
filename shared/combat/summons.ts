import type { EnemyRole } from './enemies.js'
import type { Actor } from './simulation.js'

export const SUMMONS = {
  skeleton: { role:'knight', side:'party', hp:46, lifetime:690, damage:.65, limit:1, size:1 },
  champion: { role:'brute', side:'party', hp:88, lifetime:840, damage:.84, limit:1, size:1.11 },
  bones: { role:'bonebeast', side:'party', hp:31, lifetime:570, damage:.51, limit:3, size:.84 },
  hound: { role:'venomkin', side:'party', hp:59, lifetime:780, damage:.81, limit:1, size:.93 },
  rot: { role:'rotter', side:'enemy', hp:52, lifetime:990, damage:.68, limit:2, size:.89 }
} as const satisfies Record<string, { role: EnemyRole; side: 'party'|'enemy'; hp:number; lifetime:number; damage:number; limit:number; size:number }>
export type SummonKind = keyof typeof SUMMONS
export interface SummonLink { kind:SummonKind; owner:string; expires:number }
export const SUMMON_LIMIT = 12
export const PARTY_OWNER_LIMIT = 3
export const PARTY_TETHER = 17

export function party(actor:Pick<Actor,'kind'|'summon'>) {
  return actor.kind==='human' || Boolean(actor.summon && SUMMONS[actor.summon.kind].side==='party')
}
export function rewardable(actor:Pick<Actor,'kind'|'summon'>) { return actor.kind!=='human' && !actor.summon }

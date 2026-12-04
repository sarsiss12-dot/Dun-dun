// Party gold notifications for the shipped contribution rule (option D, Alpha.12).
// Pure helpers so the wording is unit-tested; the client merges a burst of pickups into one line.
import type { CombatEvent } from '../../shared/combat/simulation.js'

export interface GoldSplit { found: number; mine: number; people: string[]; legacy: boolean }
/** What one loot event meant for this player. Without `shares` the finder kept everything (solo or legacy run). */
export function goldSplit(event: Pick<CombatEvent, 'amount' | 'source' | 'shares'>, me: string): GoldSplit {
  const found = event.amount ?? 0
  const shares = event.shares ?? (event.source ? [[event.source, found] as [string, number]] : [])
  return { found, mine: shares.find(([id]) => id === me)?.[1] ?? 0, people: shares.map(([id]) => id), legacy: !event.shares }
}
/** One short line: total found, own share, how many shared, and why there was no share. */
export function goldMessage(found: number, mine: number, people: number, finds: number, purse: number, legacy = false) {
  const head = (finds > 1 ? finds + ' keseden ' : '') + found + ' altın bulundu'
  if (mine > 0) return head + ' · payın +' + mine + (people > 1 ? ' (' + people + ' kişi)' : '') + ' · seferde ' + purse
  if (legacy) return head + ' · bu sefer eski kuralla başladı: altın alanındır'
  return head + ' · pay yok: son 20 sn içinde hasar, şifa, koruma veya diriltme yok'
}

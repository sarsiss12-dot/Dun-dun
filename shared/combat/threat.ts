// Alpha.12 AI-001: authoritative per-enemy threat table.
// Every value comes from a real simulation result (damage dealt, hit points actually restored, a guard
// applied to another player, an enemy hit blocked or parried, a debuff landed, a revive). Healing and
// protection threat is split between the enemies already engaged with the target, never multiplied.
// Values decay, are capped, and are carried in checkpoints. Ties break by id, so the result is deterministic.

export const THREAT = {
  damage: 1, heal: .45, protect: 14, block: 7, parry: 12, cc: 9, revive: 24,
  /** A summon's damage puts this share of threat on its owner; the rest stays on the summon itself. */
  ownerShare: .25,
  cap: 400,
  /** Multiplied every `decayEvery` ticks: half-life of about seven seconds. */
  decay: .95, decayEvery: 30,
  /** Threat converts to metres of preference, capped so distance and line of sight still matter. */
  perMetre: 11, maxMetres: 7,
  /** Hysteresis: the current target keeps this many metres of preference. */
  hold: 2.2,
  /** Engagement radius for split heal/protect threat. */
  engage: 14,
} as const

export type ThreatEntry = [string, [string, number][]]

export class ThreatTable {
  private readonly table = new Map<string, Map<string, number>>()
  add(enemy: string, source: string, amount: number) {
    if (!(amount > 0) || !Number.isFinite(amount)) return
    let row = this.table.get(enemy)
    if (!row) this.table.set(enemy, row = new Map())
    row.set(source, Math.min(THREAT.cap, (row.get(source) ?? 0) + amount))
  }
  /** Split an amount between enemies (deterministic order), so a heal never creates more threat with more enemies. */
  spread(enemies: readonly string[], source: string, amount: number) {
    if (!enemies.length) return
    const share = amount / enemies.length
    for (const enemy of [...enemies].sort()) this.add(enemy, source, share)
  }
  value(enemy: string, source: string) { return this.table.get(enemy)?.get(source) ?? 0 }
  /** Preference in metres used by target selection. */
  metres(enemy: string, source: string) { return Math.min(THREAT.maxMetres, this.value(enemy, source) / THREAT.perMetre) }
  top(enemy: string) {
    let best: string | undefined, value = 0
    for (const [id, amount] of [...(this.table.get(enemy) ?? [])].sort(([a], [b]) => a < b ? -1 : 1)) if (amount > value) { best = id; value = amount }
    return best
  }
  tick(tick: number) {
    if (tick % THREAT.decayEvery) return
    for (const [enemy, row] of this.table) {
      for (const [id, amount] of row) {
        const next = Math.floor(amount * THREAT.decay * 100) / 100
        if (next < .5) row.delete(id); else row.set(id, next)
      }
      if (!row.size) this.table.delete(enemy)
    }
  }
  /** Removes an actor everywhere (death of an enemy, a departed player or an expired summon). */
  forget(id: string) {
    this.table.delete(id)
    for (const [enemy, row] of this.table) { row.delete(id); if (!row.size) this.table.delete(enemy) }
  }
  clear() { this.table.clear() }
  get size() { return this.table.size }
  save(): ThreatEntry[] { return [...this.table].map(([enemy, row]) => [enemy, [...row]]) }
  restore(entries: readonly ThreatEntry[] | undefined) {
    this.table.clear()
    for (const [enemy, row] of entries ?? []) this.table.set(enemy, new Map(row))
  }
}

export const validThreat = (value: unknown, limit: number) => Array.isArray(value) && value.length <= limit && value.every(entry =>
  Array.isArray(entry) && entry.length === 2 && typeof entry[0] === 'string' && /^[\w:-]{1,96}$/.test(entry[0]) &&
  Array.isArray(entry[1]) && entry[1].length <= 24 && entry[1].every((pair: unknown) => Array.isArray(pair) && pair.length === 2 &&
    typeof pair[0] === 'string' && /^[\w:-]{1,96}$/.test(pair[0]) && typeof pair[1] === 'number' && Number.isFinite(pair[1]) && pair[1] >= 0 && pair[1] <= THREAT.cap))

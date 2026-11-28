export const BIOMES = ['ash', 'rot', 'ritual'] as const
export type Biome = typeof BIOMES[number]
export const LENGTHS = ['short', 'normal', 'long'] as const
export interface DungeonOptions {
  length: typeof LENGTHS[number]; biome: Biome; difficulty: 1 | 2 | 3
  floors: 1 | 2; traps: 0 | 1 | 2; encounters: 1 | 2; treasure: 1 | 2; secrets: boolean
}
export const DEFAULT_DUNGEON: DungeonOptions = { length: 'short', biome: 'ash', difficulty: 1, floors: 1,
  traps: 1, encounters: 1, treasure: 1, secrets: true }

export function dungeonOptions(value: unknown): DungeonOptions {
  if (!value || typeof value !== 'object') return { ...DEFAULT_DUNGEON }
  const o = value as Partial<DungeonOptions>
  return {
    length: LENGTHS.includes(o.length!) ? o.length! : DEFAULT_DUNGEON.length,
    biome: BIOMES.includes(o.biome!) ? o.biome! : DEFAULT_DUNGEON.biome,
    floors: o.floors === 2 ? 2 : 1, difficulty: o.difficulty === 2 || o.difficulty === 3 ? o.difficulty : 1,
    traps: o.traps === 0 || o.traps === 2 ? o.traps : 1, encounters: o.encounters === 2 ? 2 : 1,
    treasure: o.treasure === 2 ? 2 : 1, secrets: o.secrets !== false
  }
}

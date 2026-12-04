import { isRootKit } from '../characters/kit.js'
import { APPEARANCE_LIMITS, raceAppearance, RACES, type Appearance, type Race } from './races.js'
import { validName, type Character } from './save.js'

export type GuestTemplate = Pick<Character, 'name' | 'race' | 'root' | 'look'>
export interface RoomSetup { name: string; capacity: number; worldName: string }

export function guestTemplate(value: unknown): GuestTemplate | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return
  const draft = value as Record<string, unknown>
  if (Object.keys(draft).some(key => !['name', 'race', 'root', 'look'].includes(key))) return
  const { name, race, root, look } = draft
  if (!validName(name) || typeof race !== 'string' || !Object.hasOwn(RACES, race) || !isRootKit(root)) return
  if (!look || typeof look !== 'object' || Array.isArray(look)) return
  const fields = look as Record<string, unknown>
  if (Object.keys(fields).length !== Object.keys(APPEARANCE_LIMITS).length || Object.entries(APPEARANCE_LIMITS).some(([key,max]) => {
    const value = fields[key]
    return typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > max
  })) return
  return { name: name.trim(), race: race as Race, root, look: raceAppearance(race as Race, look as Appearance) }
}

export function roomSetup(value: unknown): RoomSetup | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return
  const { name, worldName, capacity } = value as Record<string, unknown>
  if (!validName(name) || !validName(worldName) || typeof capacity !== 'number' || ![1, 2, 3, 4].includes(capacity)) return
  return { name: name.trim(), worldName: worldName.trim(), capacity }
}

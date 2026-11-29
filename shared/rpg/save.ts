import { validQuality } from './loot-quality.js'
import { masteryFrom, type Mastery } from './mastery.js'
import { validCheckpoint, type SimCheckpoint } from '../combat/checkpoint.js'
import { isRootKit, type RootKit } from '../characters/kit.js'
import { dungeonOptions, type DungeonOptions } from '../world/dungeon-options.js'
import { canSlot } from './skills.js'
import { abilityAt, branchAllows } from './class-abilities.js'
import { classNode } from './classes.js'
import { bagCapacity, GEAR_SLOTS, ITEMS, STARTER_WEAPON, moveStack, template, validQuantity, type Gear, type Item } from './items.js'
import { BASE_STATS, levelForXp, STATS, type Stats } from './progression.js'
import { appearance, RACES, type Appearance, type Race } from './races.js'

export const SAVE_VERSION = 2
export const CHARACTER_SLOTS = 3
export const MAX_SAVE_BYTES = 512_000
export interface Character {
  v: 1; id: string; profileId: string; name: string; race: Race; root: RootKit; classId: string
  look: Appearance; xp: number; sp: number; gold: number; stats: Stats; gear: Gear; bag: Item[]; skills: string[]
  skillRanks?: Record<string,number>; activeSkills?: (string|null)[]
  playSeconds: number; updated: number; mastery?:Mastery
}
export interface World {
  v: 1; id: string; name: string; seed: number; generator: number; options: DungeonOptions
  depth: number; wins: number
}
export interface Save {
  v: 2; profileId: string; active?: string; slots: (Character | null)[]; worlds: World[]
  outcomes: string[]; stash: Item[]; runs: ActiveRun[]
}
export interface ActiveRun {
  id: string; owner: string; character: string; world: string; depth: number; seed: number
  options: DungeonOptions; generator: number; checksum: string; state: SimCheckpoint
  xp: number; claimed: string[]; loot: Item[]; spent?: string[]; wear?: number
}
export interface Outcome { id: string; character: string; world: string; won: boolean; xp: number; gold: number; seconds: number; loot: Item[]; spent?: string[]; wear?: number; mastery?:Mastery }
export const validName = (name: unknown): name is string =>
  typeof name === 'string' && /^[\p{L}\p{M}][\p{L}\p{M}\p{N} '\-]{1,23}$/u.test(name.trim())
const validId = (id: unknown): id is string => typeof id === 'string' && /^[\w:-]{1,96}$/.test(id)
const record = (value: unknown) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {}) as Record<string, unknown>
const integer = (value: unknown, max: number, fallback = 0) =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= max ? value : fallback
const itemFrom = (value: unknown): Item | undefined => {
  const { id, template, durability, quantity, rarity, affixes } = record(value)
  if (!validId(id) || typeof template !== 'string' || !Object.hasOwn(ITEMS, template)) return
  if (!validQuantity(quantity,template as Item['template'])) return
  const item:Item={ id, template: template as Item['template'], ...(quantity === undefined ? {} : {quantity}),
    ...(rarity===undefined?{}:{rarity:rarity as Item['rarity']}), ...(affixes===undefined?{}:{affixes:affixes as Item['affixes']}),
    durability: integer(durability, 100, 100), ...(record(value).rank ? {rank:integer(record(value).rank,3)} : {}) }
  return validQuality(item)?item:undefined
}
export function blankSave(profileId: string): Save {
  return { v: SAVE_VERSION, profileId, slots: [null,null,null], worlds: [], outcomes: [], stash: [], runs: [] }
}
export function newCharacter(id: string, profileId: string, name: string, race: Race, root: RootKit, look: Appearance, now = Date.now()): Character {
  if (!validName(name) || !Object.hasOwn(RACES, race) || !isRootKit(root)) throw new Error('Geçersiz karakter bilgisi.')
  return { v: 1, id, profileId, name: name.trim(), race, root, classId: root, look: appearance(look), xp: 0, sp: 0, gold: 0,
    stats: { ...BASE_STATS }, bag: [], skills: [], playSeconds: 0, updated: now, gear: {
      torso: { id: id + ':rags', template: 'rags', durability: 100 },
      right: { id: id + ':weapon', template: STARTER_WEAPON[root], durability: 100 },
      bag: { id: id + ':pack', template:'pack6', durability:100 }
    } }
}
function decodeCharacter(value: unknown, profileId: string): Character | null {
  const c = record(value)
  if (c.v !== undefined && c.v !== 1 || !validId(c.id) || !validName(c.name) || typeof c.race !== 'string'
    || !Object.hasOwn(RACES, c.race) || !isRootKit(c.root) || (c.profileId !== undefined && c.profileId !== profileId)) return null
  const seen = new Set<string>(), gear: Gear = {}, bag: Item[] = []
  for (const slot of GEAR_SLOTS) {
    const item = itemFrom(record(c.gear)[slot])
    if (!item || seen.has(item.id) || template(item).slot !== slot) continue
    gear[slot] = item; seen.add(item.id)
  }
  if (Array.isArray(c.bag)) for (const raw of c.bag.slice(0, bagCapacity(gear))) {
    const item = itemFrom(raw)
    if (!item || seen.has(item.id)) continue
    bag.push(item); seen.add(item.id)
  }
  const defaults = newCharacter(c.id, profileId, c.name, c.race as Race, c.root, appearance(c.look), 0)
  const classId = typeof c.classId === 'string' && classNode(c.classId)?.root === c.root ? c.classId : c.root
  const stats = Object.fromEntries(STATS.map(key => [key, integer(record(c.stats)[key], 99, 5)])) as Stats
  const skills = Array.isArray(c.skills) ? c.skills.filter(validId).slice(0,100) : []
  const eligible = (id:unknown):id is string => typeof id==='string' && skills.includes(id) &&
    Boolean(abilityAt(id) && branchAllows(classId,abilityAt(id)!.branch))
  const skillRanks = Object.fromEntries(Object.entries(record(c.skillRanks)).filter(([id,value])=>eligible(id)&&(value===2||value===3))) as Record<string,number>
  const activeSkills = Array.isArray(c.activeSkills)&&c.activeSkills.length===2 ? c.activeSkills.map(id=>typeof id==='string'&&canSlot({root:c.root as RootKit,classId,skills},id)?id:null) : undefined
  if(activeSkills?.[0]&&activeSkills[0]===activeSkills[1])activeSkills[1]=null
  return { ...defaults, ...(Object.keys(skillRanks).length?{skillRanks}:{}), ...(activeSkills?{activeSkills}:{}), gear: c.gear === undefined ? defaults.gear : gear, bag, classId, stats, skills, ...(c.mastery===undefined?{}:{mastery:masteryFrom(c.mastery)}),
    xp: integer(c.xp, 100_000_000), sp: integer(c.sp, 100_000), gold: integer(c.gold, 100_000_000),
    playSeconds: integer(c.playSeconds, 100_000_000), updated: integer(c.updated, 9e15) }
}
export function decodeSave(value: unknown): Save | undefined {
  const s = record(value)
  if ((s.v !== 2 && s.v !== 1 && s.v !== 0) || !validId(s.profileId) || !Array.isArray(s.slots) || s.slots.length > CHARACTER_SLOTS || !Array.isArray(s.worlds)) return
  const slots = [0,1,2].map(i => decodeCharacter((s.slots as unknown[])[i], s.profileId as string))
  const seen = new Set<string>()
  for (const [i,c] of slots.entries()) {
    if (!c) continue
    if (seen.has(c.id)) slots[i] = null
    else seen.add(c.id)
  }
  const worlds: World[] = []
  for (const raw of s.worlds.slice(0, 80)) {
    const w = record(raw)
    if (w.v !== undefined && w.v !== 1 || !validId(w.id) || !validName(w.name) || worlds.some(world => world.id === w.id)) continue
    worlds.push({ v: 1, id: w.id, name: w.name, seed: integer(w.seed, 0xffffffff), generator: integer(w.generator, 100, 1),
      options: dungeonOptions(w.options), depth: integer(w.depth, 10000), wins: integer(w.wins, 10000) })
  }
  const owned = new Set(slots.filter(c => c !== null).flatMap(c => [...c.bag,...Object.values(c.gear)].map(item => item.id)))
  const stash: Item[] = []
  if (Array.isArray(s.stash)) for (const raw of s.stash.slice(0,100)) {
    const item = itemFrom(raw)
    if (item && !owned.has(item.id)) { stash.push(item); owned.add(item.id) }
  }
  const runs: ActiveRun[] = []
  if (s.v === 2) {
    if (!Array.isArray(s.runs) || s.runs.length > CHARACTER_SLOTS) return
    for (const value of s.runs) {
      const r = record(value)
      const world = worlds.find(candidate => candidate.id === r.world)
      if (!validId(r.id) || !validId(r.owner) || !validId(r.character) ||
          !seen.has(r.character) || !world || runs.some(run => run.character === r.character || run.id === r.id || run.world === r.world) ||
          r.depth !== world.depth || integer(r.seed, 0xffffffff, -1) < 0 || integer(r.generator, 100, -1) < 0 ||
          typeof r.checksum !== 'string' || !/^[\w-]{1,32}$/.test(r.checksum) || !validCheckpoint(r.state) ||
          !Array.isArray(r.claimed) || r.claimed.length > 100 || !r.claimed.every(validId) ||
          !Array.isArray(r.loot) || r.loot.length > 30 ||
          (r.spent !== undefined && (!Array.isArray(r.spent) || r.spent.length > 30 || !r.spent.every(validId)))) return
      const slot = slots.find(character => character?.id === r.character)!
      const spent = new Set(r.spent as string[] | undefined)
      const belongsToRun = (id: string) => spent.has(id) && slot.bag.some(item => item.id === id)
      const loot: Item[] = []
      const unique = new Set<string>()
      for (const raw of r.loot) {
        const item = itemFrom(raw)
        if (!item || owned.has(item.id) && !belongsToRun(item.id) || unique.has(item.id)) return
        loot.push(item); unique.add(item.id)
      }
      if ([...spent].some(id => !slot.bag.some(item => item.id === id)) ||
        slot.bag.length - spent.size + loot.length > bagCapacity(slot.gear)) return
      for (const drop of r.state.drops) if (drop.instance &&
        (unique.has(drop.instance.id) || (owned.has(drop.instance.id) && !belongsToRun(drop.instance.id)))) return
      runs.push({ id: r.id, owner: r.owner, character: r.character, world: world.id, depth: world.depth,
        seed: r.seed as number, generator: r.generator as number, options: dungeonOptions(r.options), checksum: r.checksum,
        state: r.state, xp: integer(r.xp, 100_000_000), claimed: r.claimed, loot,
        ...(Array.isArray(r.spent) ? {spent:r.spent as string[]} : {}), ...(r.wear ? {wear:integer(r.wear,100)} : {}) })
    }
  }
  return { v: SAVE_VERSION, stash, runs, profileId: s.profileId, active: validId(s.active) && seen.has(s.active) ? s.active : undefined,
    slots, worlds, outcomes: Array.isArray(s.outcomes) ? s.outcomes.filter(validId).slice(-1024) : [] }
}
export function readArchive(text: string) {
  if (new TextEncoder().encode(text).length > MAX_SAVE_BYTES) return
  try { return decodeSave(JSON.parse(text)) } catch { return }
}
export function settle(save: Save, result: Outcome) {
  const character = save.slots.find(c => c?.id === result.character)
  const world = save.worlds.find(w => w.id === result.world)
  if (!character || !world || save.outcomes.includes(result.id)) return false
  save.outcomes.push(result.id)
  if (save.outcomes.length > 1024) save.outcomes.shift()
  const before = levelForXp(character.xp)
  character.xp += result.xp
  character.sp += (levelForXp(character.xp) - before) * 2
  character.gold += result.won ? result.gold : Math.floor(result.gold / 2)
  character.playSeconds += result.seconds
  character.updated = Date.now()
  if (result.spent?.length) character.bag = character.bag.filter(item => !result.spent?.includes(item.id))
  if(result.mastery) character.mastery=masteryFrom(result.mastery)
  if (result.wear && character.gear.right) character.gear.right.durability = Math.max(0,character.gear.right.durability-result.wear)
  const owned = new Set([...character.bag, ...Object.values(character.gear)].map(item => item.id))
  for (const item of result.loot) if (character.bag.length < bagCapacity(character.gear) && !owned.has(item.id)) {
    character.bag.push(item)
    owned.add(item.id)
  }
  if (result.won) { world.depth++; world.wins++ }
  return true
}

export function writeRun(save: Save, run: ActiveRun, start = false) {
  const index = save.runs.findIndex(saved => saved.character === run.character)
  if (start) {
    if (index !== -1 || save.runs.some(saved => saved.world === run.world) ||
        save.outcomes.includes(run.id) || !save.slots.some(character => character?.id === run.character) ||
        !save.worlds.some(world => world.id === run.world && world.depth === run.depth)) return false
    save.runs.push(run)
    return true
  }
  const saved = save.runs[index]
  if (!saved || saved.id !== run.id || saved.owner !== run.owner || saved.state.tick > run.state.tick) return false
  save.runs[index] = run
  return true
}
export function finishSavedRun(save: Save, run: ActiveRun, outcome: Outcome) {
  if (outcome.id !== run.id || outcome.character !== run.character || outcome.world !== run.world ||
      !writeRun(save, run) || !settle(save, outcome)) return false
  save.runs = save.runs.filter(active => active.id !== run.id)
  return true
}

export function transferStash(save: Save, characterId: string, id: string, deposit: boolean, count?: number, splitId?: string) {
  const character = save.slots.find(c => c?.id === characterId)
  if (!character) return false
  const from = deposit ? character.bag : save.stash
  const to = deposit ? save.stash : character.bag
  return moveStack(from,to,id,deposit ? 100 : bagCapacity(character.gear),count,splitId)
}

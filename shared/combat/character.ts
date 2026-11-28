import type { Character } from '../rpg/save.js'
import { statsFor } from '../rpg/progression.js'
import { bagCapacity, template } from '../rpg/items.js'
import { ROOT_TECHNIQUE } from '../rpg/skills.js'
import type { Actor } from './simulation.js'

export function configureCharacter(actor: Actor, character: Character) {
  const stats = statsFor(character.stats, character.race, character.gear, character.skills)
  actor.kit = actor.swingKit = character.gear.right ? template(character.gear.right).weapon ?? character.root : character.root
  actor.hp = actor.maxHp = stats.hp
  actor.stamina = actor.maxStamina = stats.stamina
  actor.staminaRate = stats.staminaRegen
  actor.damageScale = stats.physicalDamage
  actor.defense = stats.physicalDefense
  actor.dodgeScale = stats.dodge
  actor.mobility = stats.mobility
  actor.bagSpace = bagCapacity(character.gear) - character.bag.length
  actor.rpg = { race: character.race, technique: character.skills.includes(ROOT_TECHNIQUE[character.root]) ? character.root : undefined,
    manaRate: stats.manaRegen, spellPower: stats.magicDamage,
    classCooldown: 0, raceCooldown: 0, empowered: false, souls: 0 }
  actor.mana = actor.maxMana = stats.mana
}

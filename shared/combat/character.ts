import { masteryFrom, WEAPON_MASTERY, type MasteryKey } from '../rpg/mastery.js'
import { ABILITIES, basicClass, classPassive } from '../rpg/class-abilities.js'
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
  const armor=(slot:keyof Character['gear'])=>{
    const item=character.gear[slot]
    return item ? (template(item).armor??0)+(item.rank??0)*.38 : 0
  }
  actor.protection={head:armor('head'),torso:armor('cape'),leftArm:armor('shoulders')+armor('gloves'),
    rightArm:armor('shoulders')+armor('gloves'),leftLeg:armor('legs')+armor('feet'),rightLeg:armor('legs')+armor('feet')}
  actor.magicDefense = stats.magicDefense
  actor.staminaRate = stats.staminaRegen
  actor.damageScale = stats.physicalDamage
  actor.defense = stats.physicalDefense
  actor.dodgeScale = stats.dodge
  actor.mobility = stats.mobility
  actor.bagSpace = bagCapacity(character.gear) - character.bag.length
  const branch = basicClass(character.classId)
  const passive = classPassive(branch)?.[1]
  const right = character.gear.right?.template
  actor.rpg = { race: character.race, technique: character.skills.includes(ROOT_TECHNIQUE[character.root]) ? character.root : undefined,
    manaRate: stats.manaRegen, spellPower: stats.magicDamage,
    abilities: ABILITIES.filter(ability=>ability.branch===branch&&character.skills.includes(ability.id)).map(ability=>ability.id),
    passive: passive && character.skills.includes(passive) ? passive : undefined,
    mastery:masteryFrom(character.mastery), weapon:WEAPON_MASTERY.includes(right as MasteryKey)?right as MasteryKey:'unarmed',
    shield: Boolean(character.gear.left),
    ranged: right==='bow'||right==='crossbow' ? right : undefined,
    ammo: { arrow:character.bag.filter(item=>item.template==='arrow').length, bolt:character.bag.filter(item=>item.template==='bolt').length },
    archer:branch==='drifter-2',
    classCooldown: 0, raceCooldown: 0, empowered: false, souls: 0 }
  actor.mana = actor.maxMana = stats.mana
}

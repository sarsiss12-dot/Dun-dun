import { FAMILIES, isTwoHanded } from './weapon-families.js'
import { masteryFrom, WEAPON_MASTERY, type MasteryKey } from '../rpg/mastery.js'
import { ADVANCED } from '../rpg/advanced-abilities.js'
import { abilityAt, basicClass, branchAllows, classPassive } from '../rpg/class-abilities.js'
import type { Character } from '../rpg/save.js'
import { statsFor } from '../rpg/progression.js'
import { balanceProfile } from './tuning.js'
import { bagCapacity, itemUnits, template } from '../rpg/items.js'
import { SPECIALIZATIONS } from '../rpg/specializations.js'
import { activeSlots, ROOT_TECHNIQUE, skillRank } from '../rpg/skills.js'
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
  actor.dodgeCost = stats.dodgeCost
  actor.rangedScale = stats.rangedDamage
  actor.trapWard = stats.trapWard
  actor.postureLimit = stats.posture
  const evade = character.root === 'drifter' ? balanceProfile().drifterEvade : undefined
  actor.evadeWindow = evade?.window
  actor.evadeStamina = evade?.stamina
  actor.mobility = stats.mobility
  actor.bagSpace = bagCapacity(character.gear) - character.bag.length
  const branch = basicClass(character.classId)
  const passive = classPassive(branch)?.[1]
  const right = character.gear.right?.template
  actor.weaponFamily=right&&Object.hasOwn(FAMILIES,right)?right as keyof typeof FAMILIES:right===undefined?'unarmed':undefined
  const gift = SPECIALIZATIONS.find(spec=>branchAllows(character.classId,spec.branch)&&character.skills.includes(spec.gift))?.gift
  const elite=ADVANCED.find(spec=>branchAllows(character.classId,spec.branch)&&character.skills.includes(spec.gift))?.gift
  const slots = activeSlots(character)
  actor.rpg = { race: character.race, technique: character.skills.includes(ROOT_TECHNIQUE[character.root]) ? character.root : undefined,
    techniqueRank:skillRank(character,ROOT_TECHNIQUE[character.root])||undefined,
    manaRate: stats.manaRegen, spellPower: stats.magicDamage,
    abilities: slots,
    ranks:Object.fromEntries(slots.flatMap(id=>id&&abilityAt(id)?[[id,skillRank(character,id)]]:[])), gift,elite,
    passive: passive && character.skills.includes(passive) ? passive : undefined,
    mastery:masteryFrom(character.mastery), weapon:WEAPON_MASTERY.includes(right as MasteryKey)?right as MasteryKey:'unarmed',
    shield: Boolean(character.gear.left)&&!isTwoHanded(right),
    ranged: right==='bow'||right==='longbow'?'bow':right==='crossbow'?'crossbow':undefined,
    ammo: { arrow:itemUnits(character.bag,'arrow'), bolt:itemUnits(character.bag,'bolt') },
    archer:branch==='drifter-2',
    classCooldown: 0, raceCooldown: 0, empowered: false, souls: 0 }
  actor.mana = actor.maxMana = stats.mana
}

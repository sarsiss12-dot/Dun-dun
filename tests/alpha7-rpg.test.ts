import assert from 'node:assert/strict'
import test from 'node:test'
import { randomUUID } from 'node:crypto'
import { abilityAt, rankedAbility } from '../shared/rpg/class-abilities.js'
import { decodeSave, blankSave, newCharacter } from '../shared/rpg/save.js'
import { statsFor } from '../shared/rpg/progression.js'
import { rollQuality } from '../shared/rpg/loot-quality.js'
import { DEFAULT_LOOK } from '../shared/rpg/races.js'
import { activeSlots, bindSkill, learnSkill, skillRank, upgradeSkill } from '../shared/rpg/skills.js'
import { xpForLevel } from '../shared/rpg/progression.js'
import { buy, sell, supplyCount } from '../shared/rpg/economy.js'
import { itemUnits, moveStack, quantity, type Item } from '../shared/rpg/items.js'
import { economyCommand } from '../shared/protocol/economy.js'
import { configureCharacter } from '../shared/combat/character.js'
import { createActor } from '../shared/combat/simulation.js'

const create = () => newCharacter('arif','profile','Arif','elf','drifter',DEFAULT_LOOK)

test('arrow stacks save one slot, split with a new ID and preserve units on a failed transfer',()=>{
  const c=create()
  c.gold=1000
  assert.ok(buy(c,'arrow','quiver',0,22))
  assert.ok(buy(c,'arrow','quiver-extra',0,3))
  assert.equal(c.bag.length,1)
  assert.equal(quantity(c.bag[0]),25)
  assert.equal(c.bag[0].id,'quiver')
  assert.equal(buy(c,'arrow','bad',0,26),false)
  const stash:Item[]=[]
  assert.equal(moveStack(c.bag,stash,'quiver',0,4,'part'),false)
  assert.equal(itemUnits(c.bag,'arrow'),25)
  assert.ok(moveStack(c.bag,stash,'quiver',1,4,'part'))
  assert.equal(itemUnits(c.bag,'arrow'),21)
  assert.equal(stash[0].id,'part')
  assert.equal(itemUnits(stash,'arrow'),4)
  assert.ok(moveStack(stash,c.bag,'part',1))
  assert.equal(itemUnits(c.bag,'arrow'),25)
  const gold=c.gold
  assert.ok(sell(c,'quiver',2))
  assert.equal(c.gold-gold,2)
  assert.equal(itemUnits(c.bag,'arrow'),23)
  configureCharacterForAmmo(c)
  assert.ok(buy(c,'bandage','supply',0,4))
  assert.equal(supplyCount(c),4)
  assert.equal(economyCommand({type:'economy',request:randomUUID(),operation:{kind:'buy',item:'arrow',amount:26}}),undefined)
})

function configureCharacterForAmmo(character:ReturnType<typeof create>) {
  const actor=createActor('actor','human',{x:0,z:0})
  configureCharacter(actor,character)
  assert.equal(actor.rpg?.ammo?.arrow,23)
}

test('specialization rank and free slots persist, reject invalid ancestry and update the applied profile',()=>{
  const c=create()
  c.classId='drifter-2-1'
  c.xp=xpForLevel(25)
  c.sp=30
  assert.equal(bindSkill(c,'2:needle-shot',true),false)
  assert.equal(learnSkill(c,'needle-shot',true),false)
  assert.equal(learnSkill(c,'rime-rune',true),false)
  assert.ok(learnSkill(c,'precision',true))
  assert.ok(learnSkill(c,'needle-shot',true))
  assert.ok(bindSkill(c,'2:needle-shot',true))
  assert.deepEqual(activeSlots(c),[null,'needle-shot'])
  assert.equal(upgradeSkill(c,'needle-shot',false),false)
  assert.ok(upgradeSkill(c,'needle-shot',true))
  assert.ok(upgradeSkill(c,'needle-shot',true))
  assert.equal(upgradeSkill(c,'needle-shot',true),false)
  assert.equal(skillRank(c,'needle-shot'),3)
  const raw=abilityAt('needle-shot')!, improved=rankedAbility(raw,3)
  assert.ok(improved.damage!>raw.damage!&&improved.cooldown<raw.cooldown)
  const save=blankSave('profile')
  save.slots[0]=c
  const loaded=decodeSave(JSON.parse(JSON.stringify(save)))!.slots[0]!
  assert.deepEqual(activeSlots(loaded),[null,'needle-shot'])
  assert.equal(skillRank(loaded,'needle-shot'),3)
  assert.ok(bindSkill(loaded,'1:needle-shot',true))
  assert.deepEqual(activeSlots(loaded),['needle-shot',null])
})

test('equipment rolls are deterministic, bounded, preserved by save/load and affect derived stats',()=>{
  const plain:Item={id:'salt-rune',template:'staff',durability:100}
  let improved:Item=plain
  for(let index=0;index<10_000;index++){
    const low=rollQuality(plain,12,index,0)
    assert.ok(low.rarity!=='legendary'&&low.rarity!=='epic')
    const high=rollQuality(plain,12,index,8)
    assert.deepEqual(high,rollQuality(plain,12,index,8))
    if(high.affixes?.physical)improved=high
  }
  assert.notDeepEqual(improved,plain)
  const character=create(),save=blankSave('profile')
  const stats=statsFor(character.stats,character.race,{right:plain})
  character.gear.right=improved
  save.slots[0]=character
  const loaded=decodeSave(JSON.parse(JSON.stringify(save)))!.slots[0]!
  assert.deepEqual(loaded.gear.right,improved)
  assert.ok(statsFor(loaded.stats,loaded.race,loaded.gear).physicalDamage>stats.physicalDamage)
})

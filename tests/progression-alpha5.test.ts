import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation } from '../shared/combat/simulation.js'
import { configureCharacter } from '../shared/combat/character.js'
import { generateLab } from '../shared/world/lab.js'
import { advanceClass, learnSkill } from '../shared/rpg/skills.js'
import { newCharacter } from '../shared/rpg/save.js'
import { DEFAULT_LOOK, RACE_IDS } from '../shared/rpg/races.js'
import { xpForLevel } from '../shared/rpg/progression.js'
import { bagCapacity, equipItem, itemTemplate, type Item } from '../shared/rpg/items.js'
import { BAGS, buy, buyPrice, sell, smith, supplyCount, supplyLimit } from '../shared/rpg/economy.js'

const character = (race = 'human' as const) => newCharacter('a','p','Öykü',race,'student',DEFAULT_LOOK)
const still = new Map()

test('class change respects Abyss, parent, level and retains learned skills', () => {
  const c = character()
  assert.equal(advanceClass(c,'student-1',true),false)
  c.xp = xpForLevel(5)
  c.sp = 3
  assert.equal(learnSkill(c,'arcane-spark',true),false)
  assert.equal(learnSkill(c,'curious-mind',false),false)
  assert.equal(learnSkill(c,'curious-mind',true),true)
  assert.equal(learnSkill(c,'curious-mind',true),false)
  assert.equal(learnSkill(c,'arcane-spark',true),true)
  assert.equal(advanceClass(c,'student-1',false),false)
  assert.equal(advanceClass(c,'farmer-1',true),false)
  assert.equal(advanceClass(c,'student-1-1',true),false)
  assert.ok(advanceClass(c,'student-1',true))
  assert.deepEqual(c.skills,['curious-mind','arcane-spark'])
  assert.equal(c.sp,1)
})

test('Spark costs mana at windup, hits once with line of sight, and preserves cooldown on restore', () => {
  const c = character()
  c.skills = ['curious-mind','arcane-spark']
  const lab = { ...generateLab(15), solids:[], props:[] }
  const sim = new Simulation(undefined,false,false,lab)
  const actor = sim.addPlayer('caster',{ x:0,z:0 })
  const enemy = sim.addPlayer('target',{ x:0,z:4 })
  enemy.kind = 'skeleton'
  enemy.cooldown = 500
  configureCharacter(actor,c)
  sim.step(new Map([[actor.id,{ x:0,z:0,facingYaw:0,technique:'class' }]]))
  assert.equal(actor.action,'cast')
  assert.equal(actor.mana,actor.maxMana!-9)
  assert.equal(enemy.hp,enemy.maxHp)
  for(let i=0;i<16;i++) sim.step(still)
  assert.equal(enemy.hp,enemy.maxHp-19)
  const saved = sim.checkpoint()
  assert.ok(saved.actors[0].rpg!.classCooldown > 0)
  const reloaded = new Simulation(undefined,false,false,lab)
  reloaded.addPlayer('caster',{x:0,z:0})
  reloaded.addPlayer('target',{x:0,z:4}).kind = 'skeleton'
  assert.ok(reloaded.restore(saved))
  for(let i=0;i<40;i++) reloaded.step(new Map([[actor.id,{x:0,z:0,technique:'class'}]]))
  assert.equal(reloaded.actors[1].hp,enemy.hp)
  assert.equal(reloaded.actors[0].action,'idle')
  lab.solids.push({x:0,z:2,width:3,depth:.6,height:2} as never)
  actor.rpg!.classCooldown = 0
  actor.action = 'idle'
  const hp = enemy.hp
  sim.step(new Map([[actor.id,{ x:0,z:0,facingYaw:0,technique:'class' }]]))
  for(let i=0;i<16;i++) sim.step(still)
  assert.equal(enemy.hp,hp)
})

test('pack tiers, downsizing, sales and repair enforce gold and capacity in one mutation', () => {
  const c = character()
  assert.deepEqual(BAGS.map(id => itemTemplate(id).capacity),[6,10,14,18,24,30])
  assert.deepEqual(BAGS.map(buyPrice),[0,400,1200,3000,7500,15000])
  assert.equal(buy(c,'pack10','big',0),false)
  c.gold = 1000
  assert.ok(buy(c,'pack10','big',0))
  assert.ok(equipItem(c.gear,c.bag,'big'))
  assert.equal(bagCapacity(c.gear),10)
  for(let i=0;i<7;i++) assert.ok(buy(c,'bandage','supply-'+i,0))
  assert.equal(equipItem(c.gear,c.bag,'a:pack'),false)
  assert.equal(supplyLimit(c),4)
  assert.equal(supplyCount(c),7)
  const start = c.gold
  assert.ok(sell(c,'supply-0'))
  assert.equal(sell(c,'supply-0'),false)
  assert.ok(c.gold-start < buyPrice('bandage'))
  const weapon = c.gear.right as Item
  weapon.durability = 39
  assert.equal(smith(c,weapon.id,'upgrade'),false)
  assert.ok(smith(c,weapon.id,'repair'))
  assert.ok(smith(c,weapon.id,'upgrade'))
  assert.equal(weapon.rank,1)
  assert.equal(weapon.durability,100)
})

test('all six race techniques have a gated effect and consumables resolve on their tick', () => {
  for (const race of RACE_IDS) {
    const c = newCharacter('a','p','Alp',race,'farmer',DEFAULT_LOOK)
    const lab = { ...generateLab(1), props:[], solids:[] }
    const sim = new Simulation(undefined,false,false,lab)
    const actor = sim.addPlayer('local',{x:0,z:0})
    const target = sim.addPlayer('target',{x:0,z:1.6})
    target.kind = 'skeleton'; target.cooldown = 500
    configureCharacter(actor,c)
    actor.stamina = 50
    actor.hp = 65
    actor.rpg!.souls = 1
    sim.step(new Map([['local',{x:0,z:0,facingYaw:0,technique:'race'}]]))
    assert.ok(sim.events.some(event => event.type === 'spell'),race)
    assert.equal(actor.rpg?.raceCooldown,720,race)
    if(race==='elf') assert.equal(actor.action,'dodge')
    if(race==='orc') assert.equal(target.action,'stagger')
    if(race==='human') assert.ok(actor.stamina>70)
    if(race==='ashborn') assert.equal(actor.rpg!.souls,0)
    if(race==='reptile') assert.ok(actor.hp>65)
    actor.action = 'idle'
    assert.ok(sim.useSupply(actor,'health'))
    const hp = actor.hp
    for(let i=0;i<48;i++) sim.step(still)
    assert.equal(actor.hp,hp)
    sim.step(still)
    assert.ok(actor.hp>hp)
  }
})

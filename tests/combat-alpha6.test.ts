import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ABILITIES, CLASS_PASSIVES, type Ability } from '../shared/rpg/class-abilities.js'
import { Simulation, type Command } from '../shared/combat/simulation.js'
import { configureCharacter } from '../shared/combat/character.js'
import { traceRegions } from '../shared/combat/regions.js'
import { strength } from '../shared/combat/status.js'
import { generateLab } from '../shared/world/lab.js'
import { ADVANCED } from '../shared/rpg/advanced-abilities.js'
import { SPECIALIZATIONS } from '../shared/rpg/specializations.js'
import { classNode } from '../shared/rpg/classes.js'
import { bindSkill, learnSkill } from '../shared/rpg/skills.js'
import { newCharacter } from '../shared/rpg/save.js'
import { DEFAULT_LOOK } from '../shared/rpg/races.js'
import type { RootKit } from '../shared/characters/kit.js'
import { xpForLevel } from '../shared/rpg/progression.js'

const solid = {x:0,z:2.5,width:3,depth:.12,height:2.3}
const empty = () => ({...generateLab(17),solids:[],props:[]})
const wait = (sim:Simulation,n:number) => { for(let tick=0;tick<n;tick++) sim.step(new Map()) }
const input = (sim:Simulation,command:Partial<Command>) => sim.step(new Map([['player',{x:0,z:0,facingYaw:0,...command}]]))
const archer = (kind:'bow'|'crossbow'='bow') => {
  const player = newCharacter('char','profile','Deniz','human','drifter',DEFAULT_LOOK)
  player.classId='drifter-2'
  player.gear.right={id:'ranged',template:kind,durability:100}
  player.bag=[{id:'ammo',template:kind==='bow'?'arrow':'bolt',durability:100}]
  return player
}
function actors(ability?:Ability) {
  const sim=new Simulation(undefined,false,false,empty())
  const player=sim.addPlayer('player',{x:0,z:0})
  const ally=sim.addPlayer('ally',{x:.85,z:0})
  ally.hp=40
  const enemy=sim.addPlayer('enemy',{x:0,z:ability?.kind==='snare'?.94:ability?.kind==='shot'?4:1})
  enemy.kind='skeleton';enemy.cooldown=1000; enemy.posture=25
  if(ability){
    const root=ability.branch.split('-')[0] as RootKit
    const character=ability.shot==='arrow'||ability.shot==='bolt'?archer(ability.shot==='bolt'?'crossbow':'bow'):newCharacter('char','profile','Deniz','human',root,DEFAULT_LOOK)
    character.classId=ability.branch;character.gear.left={id:'shield',template:'buckler',durability:100}
    character.xp=xpForLevel(classNode(ability.branch)!.level);character.sp=16
    const rank=classNode(ability.branch)!.level
    const spec=[...SPECIALIZATIONS,...ADVANCED].find(entry=>entry.branch===ability.branch)
    const passive=CLASS_PASSIVES.find(entry=>entry[0]===ability.branch)?.[1]??spec!.gift
    assert.equal(learnSkill(character,ability.id,true),false)
    assert.ok(learnSkill(character,passive,true))
    assert.ok(learnSkill(character,ability.id,true))
    assert.equal(learnSkill(character,ability.id,true),false)
    if(ability.weapon==='unarmed') delete character.gear.right
    else if(ability.weapon) character.gear.right={id:'weapon',template:ability.weapon,durability:100}
    if(ability.ammoCost)character.bag[0].quantity=ability.ammoCost
    if(spec)assert.ok(bindSkill(character,'1:'+ability.id,true))
    configureCharacter(player,character)
    if(ability.leech)player.hp=50
    assert.equal(rank===30?player.rpg?.elite:spec?player.rpg?.gift:player.rpg?.passive,passive)
    if(ability.shot==='bolt')player.rpg!.loaded=true
    if(ability.restoreStamina) { player.stamina=Math.max(21,(ability.stamina??0)+8); player.regen=2 }
    player.rpg!.souls=2
    player.counterUntil=40
  }
  return {sim,player,ally,enemy}
}

for(const ability of ABILITIES) test(ability.title+' consumes resources, respects learned skill, applies its effect and persists cooldown',()=>{
  const {sim,player,ally,enemy}=actors(ability)
  const initial=player.stamina
  const pool=player.mana!
  input(sim,{technique:ability.slot===1?'primary':'secondary'})
  assert.equal(player.action,'cast')
  if(ability.restoreStamina&&!ability.stamina)assert.ok(player.stamina>=initial&&player.stamina<initial+1)
  else assert.equal(player.stamina,initial-(ability.stamina??0))
  assert.equal(player.mana,pool-Math.ceil((ability.mana??0)*(player.rpg?.gift==='runes'?.8:1)))
  if(ability.shot) assert.equal(enemy.hp,enemy.maxHp)
  wait(sim,ability.windup+(ability.kind==='shot'?27:3))
  if(ability.kind==='summon') assert.ok(sim.actors.some(actor=>actor.summon?.owner===player.id&&actor.summon.kind===ability.summon))
  if(ability.kind==='heal') assert.ok(ally.hp>40)
  if(ability.kind==='protect') assert.ok(strength(ally,'guard',sim.tick)>0)
  if(ability.kind==='self'&&ability.effect) assert.ok(strength(player,ability.effect,sim.tick)>0)
  if(ability.restoreStamina) assert.ok(player.stamina>=initial-(ability.stamina??0)+ability.restoreStamina)
  if(ability.kind==='support') assert.ok(strength(ally,'rage',sim.tick)>0)
  if(ability.selfEffect) assert.ok(strength(player,ability.selfEffect,sim.tick)>0)
  if(ability.leech) assert.ok(player.hp>50)
  if(ability.extraEffect&&ability.damage)assert.ok(strength(enemy,ability.extraEffect,sim.tick)>0)
  if(ability.ammoCost)assert.equal(player.rpg?.ammo?.arrow,0)
  if(ability.kind==='mark') assert.ok(strength(enemy,ability.effect!,sim.tick)>0)
  if(ability.damage) assert.ok(enemy.hp<enemy.maxHp)
  if(ability.damage&&ability.effect) assert.ok(strength(enemy,ability.effect,sim.tick)>0)
  assert.ok(sim.checkpoint().actors[0].rpg!.abilityReady?.[ability.id])
})

test('bow has short and long draw, crossbow loads before firing, both spend a real arrow/bolt and walls intercept',()=>{
  for(const kind of ['bow','crossbow'] as const){
    const {sim,player,enemy}=actors()
    enemy.z=4
    sim.lab.solids.push(solid)
    configureCharacter(player,archer(kind))
    input(sim,{attack:'heavy'})
    assert.equal(player.action,'cast')
    assert.equal(sim.projectiles.length,0)
    assert.equal(player.rpg!.pending?.release,kind==='bow'?34:57)
    wait(sim,75)
    if(kind==='crossbow'){
      assert.ok(player.rpg!.loaded)
      assert.equal(player.rpg!.ammo!.bolt,1)
      input(sim,{attack:'light'})
      assert.equal(player.rpg!.pending?.release,7)
      wait(sim,45)
    }
    assert.equal(player.rpg!.ammo![kind==='bow'?'arrow':'bolt'],0)
    assert.equal(sim.projectiles.length,0)
    assert.equal(enemy.hp,enemy.maxHp)
  }
})

test('swept hit volumes distinguish the six anatomical regions and reject a different elevation',()=>{
  for(const [x,y,region] of [[0,1.67,'head'],[0,1.06,'torso'],[-.31,1.2,'rightArm'],[.31,1.2,'leftArm'],
    [-.13,.5,'rightLeg'],[.13,.5,'leftLeg']] as const){
    assert.equal(traceRegions({x,y,z:-3},{x,y,z:3},{x:0,y:0,z:0,yaw:0},.01).region,region)
    assert.equal(traceRegions({x,y,z:-3},{x,y,z:3},{x:0,y:2.1,z:0,yaw:0},.01).region,undefined)
  }
})

test('enemy hits interrupt casts, clearing a pending shot without restoring spent mana',()=>{
  const ability=ABILITIES.find(skill=>skill.id==='firebolt')!
  const {sim,player,enemy}=actors(ability)
  enemy.z=1
  enemy.yaw=Math.PI
  enemy.attackYaw=enemy.yaw
  enemy.action='enemy'
  enemy.elapsed=24
  input(sim,{technique:'primary'})
  wait(sim,55)
  assert.equal(sim.projectiles.length,0)
  assert.equal(enemy.hp,enemy.maxHp)
  assert.ok(player.hp<player.maxHp)
  assert.ok(player.rpg?.abilityReady?.firebolt)
})

test('projectile causes real limb loss, checkpoint preserves it, cleric restores one limb',()=>{
  const ability=ABILITIES.find(skill=>skill.id==='mend')!
  const {sim,ally,player,enemy}=actors(ability)
  ally.x=1.5
  ally.yaw=0
  ally.hp=90
  ally.body.rightArm.damage=74
  enemy.x=6
  enemy.z=5
  sim.projectiles.push({id:1,owner:enemy.id,human:false,shot:'bolt',x:1.19,z:-.75,y:1.2,vx:0,vy:0,vz:39,
    ttl:12,damage:24,posture:10})
  wait(sim,2)
  assert.equal(ally.body.rightArm.state,'lost')
  assert.equal(ally.limbs,1)
  assert.ok(strength(ally,'bleed',sim.tick)>0)
  const saved=sim.checkpoint()
  const replay=actors(ability).sim
  assert.ok(replay.restore(saved))
  assert.equal(replay.actors[1].body.rightArm.state,'lost')
  input(replay,{technique:'primary'})
  wait(replay,30)
  assert.equal(replay.actors[1].body.rightArm.state,'wounded')
  assert.equal(replay.actors[1].limbs,0)
  assert.ok(replay.actors[1].hp>ally.hp)
  assert.ok(player.hp>0)
})

test('empty swings grant no mastery, a single successful sweep grants one and combos keep their windup',()=>{
  const {sim,player,enemy}=actors()
  const char=newCharacter('player','profile','Gezgin','human','farmer',DEFAULT_LOOK)
  configureCharacter(player,char)
  enemy.x=8
  enemy.z=0
  input(sim,{attack:'light'})
  wait(sim,90)
  assert.equal(player.rpg?.mastery?.pitchfork,undefined)
  enemy.x=0
  enemy.z=1.4
  input(sim,{attack:'light'})
  assert.equal(player.combo,0)
  for(let tick=0;tick<80&&player.action!=='idle';tick++)wait(sim,1)
  assert.equal(player.rpg?.mastery?.pitchfork,1)
  input(sim,{attack:'heavy'})
  assert.equal(player.combo,1)
  assert.equal(player.action,'heavy')
  assert.equal(player.elapsed,0)
})

test('old style archives stay readable alongside generator 4 during restore',()=>{
  const original=generateLab(7)
  const sim=new Simulation(undefined,false,false,original)
  sim.addPlayer('player',{x:0,z:0})
  const saved=sim.checkpoint()
  delete saved.projectiles
  delete saved.nextProjectile
  assert.ok(sim.restore(saved))
})

test('human cross-study permits one foreign passive and rejects foreign attacks',()=>{
  const char=newCharacter('person','profile','Gül','human','farmer',DEFAULT_LOOK)
  char.sp=20;char.xp=xpForLevel(5)
  assert.ok(learnSkill(char,'curious-mind',true))
  assert.equal(learnSkill(char,'arcane-spark',true),false)
  assert.equal(learnSkill(char,'street-sense',true),false)
  assert.equal(char.sp,18)
  const elf=newCharacter('elf','profile','Lina','elf','farmer',DEFAULT_LOOK)
  elf.sp=20;elf.xp=xpForLevel(5)
  assert.equal(learnSkill(elf,'curious-mind',true),false)
})

test('defender and martial passives change stamina through the actual combat state machine',()=>{
  const shield=ABILITY_FIXTURES.shieldBash
  const armored=actors(shield)
  const control=actors(shield)
  control.player.rpg!.passive=undefined
  for(const {sim,player,enemy} of [armored,control]){
    enemy.z=1
    enemy.yaw=enemy.attackYaw=Math.PI
    enemy.action='enemy'
    enemy.elapsed=24
    for(let tick=0;tick<45;tick++)input(sim,{block:true})
    assert.equal(player.hp,player.maxHp)
  }
  assert.ok(armored.player.stamina>control.player.stamina+2)
  const martial=actors(ABILITY_FIXTURES.flurry)
  const base=actors(ABILITY_FIXTURES.flurry)
  base.player.rpg!.passive=undefined
  input(martial.sim,{attack:'light'})
  input(base.sim,{attack:'light'})
  assert.ok(martial.player.stamina>base.player.stamina)
})

test('dwarven field repair is emitted once per expedition and survives a journal checkpoint',()=>{
  const {sim,player,enemy}=actors()
  enemy.x=12
  const dwarf=newCharacter('o','p','Yalçın','dwarf','farmer',DEFAULT_LOOK)
  configureCharacter(player,dwarf)
  input(sim,{technique:'race'})
  assert.ok(sim.events.some(event=>event.type==='fieldRepair'&&event.amount===15))
  const saved=sim.checkpoint()
  assert.ok(saved.actors[0].rpg?.repaired)
  wait(sim,760)
  input(sim,{technique:'race'})
  assert.ok(!sim.events.some(event=>event.type==='fieldRepair'))
})

const ABILITY_FIXTURES={
  shieldBash:ABILITIES.find(value=>value.id==='shield-bash')!,
  flurry:ABILITIES.find(value=>value.id==='flurry')!
}

test('in-flight spell, cooldown and status replay the same way from a checkpoint',()=>{
  const fire=ABILITIES.find(value=>value.id==='firebolt')!
  const original=actors(fire)
  input(original.sim,{technique:'primary'})
  wait(original.sim,fire.windup)
  assert.equal(original.sim.projectiles.length,1)
  assert.equal(original.enemy.hp,original.enemy.maxHp)
  const checkpoint=original.sim.checkpoint()
  const renewed=actors(fire)
  assert.ok(renewed.sim.restore(checkpoint))
  wait(original.sim,34);wait(renewed.sim,34)
  assert.ok(original.enemy.hp<original.enemy.maxHp)
  assert.equal(renewed.enemy.hp,original.enemy.hp)
  assert.deepEqual(renewed.enemy.effects,original.enemy.effects)
  assert.equal(renewed.player.rpg?.abilityReady?.firebolt,original.player.rpg?.abilityReady?.firebolt)
})

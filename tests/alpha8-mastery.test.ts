import assert from 'node:assert/strict'
import test from 'node:test'
import { Simulation, createActor } from '../shared/combat/simulation.js'
import { SUMMONS, party } from '../shared/combat/summons.js'
import { grantPerk, triggeredPerk, type PerkEvent } from '../shared/combat/perks.js'
import { configureCharacter } from '../shared/combat/character.js'
import { applyStatus, strength } from '../shared/combat/status.js'
import { validCheckpoint } from '../shared/combat/checkpoint.js'
import { CLASSES } from '../shared/rpg/classes.js'
import { ABILITIES } from '../shared/rpg/class-abilities.js'
import { ADVANCED } from '../shared/rpg/advanced-abilities.js'
import { NEW_PATHS } from '../shared/rpg/advanced-paths.js'
import { ROOT_TECHNIQUE, SKILLS, bindSkill, upgradeSkill } from '../shared/rpg/skills.js'
import { DEFAULT_LOOK } from '../shared/rpg/races.js'
import { blankSave, decodeSave, newCharacter } from '../shared/rpg/save.js'
import { xpForLevel } from '../shared/rpg/progression.js'
import { generateLab } from '../shared/world/lab.js'
import { Room } from '../server/sessions/room.js'
import { applyDelta, encodeDelta } from '../shared/protocol/delta.js'

const empty=()=>({...generateLab(11),solids:[],props:[]})
const wait=(sim:Simulation,ticks:number)=>{for(let i=0;i<ticks;i++)sim.step(new Map())}

test('all 36 advanced branches have one passive and one active, and 141 class abilities are unique',()=>{
  assert.equal(CLASSES.length,66)
  assert.equal(ADVANCED.length,36)
  assert.equal(NEW_PATHS.length,30)
  assert.equal(SKILLS.length,141)
  assert.equal(new Set(SKILLS.map(skill=>skill.id)).size,141)
  assert.deepEqual(new Set(ADVANCED.map(skill=>skill.branch)),new Set(CLASSES.filter(node=>node.level===30).map(node=>node.id)))
  assert.equal(ABILITIES.length,72)
})

for(const node of NEW_PATHS)test(node.title+' requires a qualifying event, applies effect and locks until cooldown',()=>{
  const actor=createActor('hero','human',{x:0,z:0}), target=createActor('enemy','guard',{x:0,z:1.1})
  configureCharacter(actor,newCharacter('hero','p','Deniz','human','farmer',DEFAULT_LOOK))
  actor.rpg!.elite=node.gift
  actor.hp=40
  actor.stamina=35
  actor.mana=20
  actor.action='heavy'
  target.action='stagger'
  target.hp=30
  actor.combo=2;actor.chainUntil=200
  actor.rpg!.weapon='unarmed'
  applyStatus(actor,'veil','hero',30,100,.2)
  applyStatus(actor,'guard','hero',30,100,.16)
  applyStatus(target,'bleed','hero',30,100,2)
  const event:PerkEvent={target}
  if(node.perk.on==='hit'&&'requires' in node.perk){
    if(node.perk.requires==='spear')actor.rpg!.weapon='spear'
    if(node.perk.requires==='head')event.region='head'
    if(node.perk.requires==='far')target.z=10
    if(node.perk.requires==='arrow')event.shot='arrow'
    if(node.perk.requires==='rune')event.shot='snare'
  }
  if('requires' in node.perk){
    if(node.perk.requires==='living-summon')event.livingSummon=true
    if(node.perk.requires==='mark'||node.perk.requires==='slow'||node.perk.requires==='weak')event.status=node.perk.requires
  }
  assert.equal(triggeredPerk(actor,'cast',31,event),undefined)
  const perk=triggeredPerk(actor,node.perk.on,31,event)!
  assert.ok(perk)
  const recipient=perk.recipient==='target'?target:actor
  const before=structuredClone(recipient)
  grantPerk(actor,recipient,perk,31)
  if(perk.gain==='mana')assert.ok(recipient.mana!>before.mana!)
  else if(perk.gain==='stamina')assert.ok(recipient.stamina>before.stamina)
  else if(perk.gain==='health')assert.ok(recipient.hp>before.hp)
  else if(perk.gain==='souls')assert.ok(recipient.rpg!.souls>before.rpg!.souls)
  else assert.ok(strength(recipient,perk.gain,31)>0)
  actor.rpg!.perkReady=31+perk.cooldown
  assert.equal(triggeredPerk(actor,node.perk.on,32,event),undefined)
  const ready=31+perk.cooldown
  actor.chainUntil=ready+25
  applyStatus(actor,'veil','hero',ready,100,.2)
  applyStatus(actor,'guard','hero',ready,100,.16)
  applyStatus(target,'bleed','hero',ready,100,2)
  assert.ok(triggeredPerk(actor,node.perk.on,ready,event))
})

test('all three root techniques accept rank 3, preserve it in a save and improve actual parameters',()=>{
  for(const root of ['farmer','drifter','student'] as const){
    const save=blankSave('profile')
    const sim=new Simulation(undefined,false,false,empty())
    const actor=sim.addPlayer('hero',{x:0,z:0}), target=sim.addPlayer('target',{x:0,z:1.15})
    target.kind='guard';target.cooldown=200
    const char=newCharacter('hero','profile','Deniz','human',root,DEFAULT_LOOK)
    const skill=ROOT_TECHNIQUE[root]
    char.skills.push(skill);char.xp=xpForLevel(10);char.sp=14;save.slots[0]=char
    assert.equal(upgradeSkill(char,skill,false),false)
    assert.ok(upgradeSkill(char,skill,true))
    assert.ok(upgradeSkill(char,skill,true))
    assert.equal(char.sp,6)
    assert.equal(upgradeSkill(char,skill,true),false)
    assert.equal(decodeSave(save)?.slots[0]?.skillRanks?.[skill],3)
    configureCharacter(actor,char)
    sim.step(new Map([[actor.id,{x:0,z:0,facingYaw:0,technique:'class'}]]))
    assert.equal(actor.rpg!.classCooldown,root==='student'?152:252)
    assert.ok(validCheckpoint(sim.checkpoint()))
  }
})

function choice(ability:string) {
  const rule=ABILITIES.find(entry=>entry.id===ability)!
  const root=rule.branch.startsWith('drifter')?'drifter':'student'
  const character=newCharacter('hero','profile','Deniz','human',root,DEFAULT_LOOK)
  character.classId=rule.branch
  character.skills.push(ability)
  assert.ok(bindSkill(character,'1:'+ability,true))
  return {rule,character}
}

for(const [ability,kind,quantity] of [['bone-sigil','skeleton',1],['grave-champion','champion',1],['marrow-host','bones',3],['call-hound','hound',1]] as const) {
  test(ability+' restores the same allies, applies group caps, and expires without loot',()=>{
    const map=empty(), sim=new Simulation(undefined,false,true,map,true)
    const owner=sim.addPlayer('hero',{x:0,z:0})
    const other=sim.addPlayer('ally',{x:0,z:-1.3})
    const {rule,character}=choice(ability)
    configureCharacter(owner,character)
    owner.rpg!.souls=5
    const use=()=>sim.step(new Map([[owner.id,{x:0,z:0,technique:'primary',facingYaw:0}]]))
    use();wait(sim,rule.windup+18)
    const members=sim.actors.filter(actor=>actor.summon)
    assert.equal(members.length,quantity)
    assert.ok(members.every(actor=>party(actor)&&actor.summon?.kind===kind&&actor.summon.owner===owner.id&&actor.hp===SUMMONS[kind].hp))
    const saved=sim.checkpoint()
    const restored=new Simulation(undefined,false,true,map,true)
    restored.addPlayer(owner.id,{x:0,z:0});restored.addPlayer(other.id,{x:0,z:-1.3})
    assert.ok(restored.restore(saved))
    assert.deepEqual(restored.checkpoint(),saved)
    const corrupted=structuredClone(saved)
    corrupted.actors.at(-1)!.summon!.owner='not-present'
    assert.equal(restored.restore(corrupted),false)
    owner.rpg!.abilityReady={};owner.mana=owner.maxMana;owner.stamina=100
    use();wait(sim,rule.windup+18)
    assert.equal(sim.actors.filter(actor=>actor.summon).length,quantity)
    wait(sim,SUMMONS[kind].lifetime)
    assert.equal(sim.actors.length,2)
    assert.equal(sim.drops.length,0)
    assert.equal(other.hp,other.maxHp)
  })
}

test('summons propagate through the four-party snapshot and never score or drop their own rewards',()=>{
  const room=new Room()
  for(const id of ['hero','two','three','four'])room.add(id)
  const owner=room.position('hero')!
  const {rule,character}=choice('bone-sigil')
  configureCharacter(owner,character);owner.rpg!.souls=5
  const before=room.snapshot('TEST')
  room.simulation.step(new Map([[owner.id,{x:0,z:0,technique:'primary'}]]))
  wait(room.simulation,rule.windup)
  const after=room.snapshot('TEST')
  const delta=encodeDelta(before,after)
  assert.equal(delta.spawn.length,1)
  const summoned=delta.spawn[0]
  assert.equal(summoned.summon?.owner,owner.id)
  assert.deepEqual(applyDelta(before,delta)?.peers,after.peers)
  owner.hp=0;owner.action='dead'
  wait(room.simulation,1)
  assert.deepEqual(encodeDelta(after,room.snapshot('TEST')).remove,[summoned.id])
})

test('a companion defeat awards one XP event to the real owner and excludes the companion from the roster',()=>{
  const lab={...empty(),enemySpawns:[],spawn:{x:0,z:0}}
  const room=new Room(true,true,lab)
  room.add('hero');room.add('friend')
  const owner=room.position('hero')!, ally=room.position('friend')!
  const {rule,character}=choice('call-hound')
  configureCharacter(owner,character)
  room.input(owner.id,{type:'input',sequence:1,epoch:0,x:0,z:0,facingYaw:0,technique:'primary'})
  for(let i=0;i<rule.windup+1;i++)room.step()
  const hound=room.simulation.actors.find(actor=>actor.summon?.kind==='hound')!
  assert.ok(hound)
  const enemy=createActor('enemy','skeleton',{x:hound.x,z:hound.z+1.22})
  enemy.hp=1;enemy.cooldown=500
  room.simulation.actors.unshift(enemy)
  for(let i=0;i<160&&enemy.hp>0;i++)room.step()
  assert.equal(enemy.hp,0)
  const once=room.snapshot('TEST')
  assert.equal(once.members.length,2)
  assert.ok(once.members.find(player=>player.id===owner.id)!.xp>0)
  assert.equal(once.members.find(player=>player.id===ally.id)!.xp,0)
  assert.equal(once.events.filter(event=>event.type==='death'&&event.target===enemy.id).length,1)
  assert.equal(once.events.find(event=>event.type==='death'&&event.target===enemy.id)?.source,owner.id)
  const prior=once.members.find(player=>player.id===owner.id)!.xp
  for(let i=0;i<120;i++)room.step()
  assert.equal(room.snapshot('TEST').members.find(player=>player.id===owner.id)?.xp,prior)
  assert.equal(room.simulation.drops.length,1)
})

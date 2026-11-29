import assert from 'node:assert/strict'
import test from 'node:test'
import { Simulation, type Command } from '../shared/combat/simulation.js'
import { configureCharacter } from '../shared/combat/character.js'
import { generateLab } from '../shared/world/lab.js'
import { bossRole, enemyShot } from '../shared/combat/enemies.js'
import { explorationHint } from '../shared/world/senses.js'
import { dungeonLab } from '../shared/world/dungeon.js'
import { DEFAULT_LOOK } from '../shared/rpg/races.js'
import { newCharacter } from '../shared/rpg/save.js'
import { strength } from '../shared/combat/status.js'
import { Room } from '../server/sessions/room.js'
import { applyDelta, encodeDelta } from '../shared/protocol/delta.js'

const empty = () => ({...generateLab(17),solids:[],props:[]})
function sampleDraw(ticks:number, cancel=false) {
  const sim=new Simulation(undefined,false,false,empty())
  const p=sim.addPlayer('player',{x:0,z:0})
  const c=newCharacter('archer','p','Ada','human','drifter',DEFAULT_LOOK)
  c.classId='drifter-2'
  c.gear.right={id:'bow',template:'bow',durability:100}
  c.bag=[{id:'quiver',template:'arrow',durability:100,quantity:25}]
  configureCharacter(p,c)
  const step=(draw:Command['draw'])=>sim.step(new Map([[p.id,{x:0,z:0,draw,facingYaw:0}]]))
  for(let i=0;i<ticks;i++)step('hold')
  assert.equal(p.rpg?.ammo?.arrow,25)
  const held=p.drawTicks
  step(cancel?'cancel':'release')
  assert.equal(p.drawTicks,undefined)
  return {held,p,arrow:sim.projectiles[0]}
}

test('analog bow draws against authoritative ticks, spends one arrow and cancels below minimum',()=>{
  const short=sampleDraw(13), full=sampleDraw(52), cancelled=sampleDraw(30,true), tooShort=sampleDraw(5)
  assert.ok(full.held!>short.held! && full.arrow.damage>short.arrow.damage && full.arrow.vz>short.arrow.vz)
  assert.equal(full.p.rpg?.ammo?.arrow,24)
  assert.equal(short.p.rpg?.ammo?.arrow,24)
  assert.equal(cancelled.arrow,undefined)
  assert.equal(tooShort.arrow,undefined)
  assert.equal(cancelled.p.rpg?.ammo?.arrow,25)
})

test('revival reserves the target and regeneration returns one limb, both survive a valid checkpoint',()=>{
  const sim=new Simulation(undefined,false,false,empty())
  const a=sim.addPlayer('a',{x:0,z:0}), b=sim.addPlayer('b',{x:0,z:1}), c=sim.addPlayer('c',{x:-1,z:0})
  for(const actor of [a,b,c])configureCharacter(actor,newCharacter(actor.id,'p','Ali','human','student',DEFAULT_LOOK))
  b.hp=0; b.action='dead'
  sim.step(new Map([[a.id,{x:0,z:0,interact:true}],[c.id,{x:0,z:0,interact:true}]]))
  assert.equal(a.rpg?.revival,'b')
  assert.equal(c.rpg?.revival,undefined)
  assert.ok(sim.restore(sim.checkpoint()))
  for(let i=0;i<82;i++)sim.step(new Map())
  assert.ok(b.hp>0&&b.hp<b.maxHp)
  assert.ok(strength(b,'guard',sim.tick)>0)
  b.limbs=3
  b.body.leftArm={state:'lost',damage:92};b.body.rightArm={state:'lost',damage:100}
  assert.ok(sim.useSupply(b,'regeneration'))
  assert.ok(sim.restore(sim.checkpoint()))
  for(let i=0;i<112;i++)sim.step(new Map())
  assert.equal(b.limbs,2)
  assert.equal(b.body.rightArm.state,'wounded')
  assert.equal(b.body.leftArm.state,'lost')
})

test('delta encoding preserves fields above bit 31 and clears the bow draw state',()=>{
  const room=new Room()
  room.add('hero')
  const start=room.snapshot('T')
  const next={ ...start,sequence:start.sequence+1,peers:[{...start.peers[0],kind:'guard' as const,limbs:1,drawTicks:24,ack:24}] }
  const rebuilt=applyDelta(start,encodeDelta(start,next))!
  assert.deepEqual(rebuilt.peers,next.peers)
  const ended={ ...next,sequence:next.sequence+1,peers:[{...next.peers[0],drawTicks:undefined}] }
  assert.deepEqual(applyDelta(next,encodeDelta(next,ended))!.peers,ended.peers)
})

test('distinct v5 dungeon bosses spawn in the matching biome and block the exit',()=>{
  for(const [biome,role] of [['rot','rot-king'],['ritual','high-priest'],['ash','boss']] as const){
    const lab=dungeonLab(31,{length:'normal',biome})
    const sim=new Simulation(undefined,true,false,lab)
    const boss=sim.actors.find(actor=>bossRole(actor.role))!
    assert.equal(boss.role,role)
    const exit=lab.dungeon!.entities.find(entity=>entity.kind==='exit')!
    const p=sim.addPlayer('hero',exit)
    sim.step(new Map([[p.id,{x:0,z:0,interact:true}]]))
    assert.ok(!sim.escaped.has(p.id))
    assert.ok(sim.restore(sim.checkpoint()))
  }
  assert.equal(enemyShot('high-priest',1),'snare')
  for(const [biome,hazard] of [['frost','frost'],['mine','falling'],['scarlet','scorch']] as const)
    assert.ok(dungeonLab(31,{biome}).dungeon!.entities.some(entity=>entity.hazard===hazard))
})

test('forged heavy weapon changes authoritative sweep reach, stamina and posture independently of the camera',()=>{
  const sim=new Simulation(undefined,false,false,empty())
  const p=sim.addPlayer('hero',{x:0,z:0}),enemy=sim.addPlayer('target',{x:0,z:1.7})
  enemy.kind='skeleton';enemy.action='stagger';enemy.cooldown=1000
  const c=newCharacter('sword','p','Ali','human','farmer',DEFAULT_LOOK)
  c.gear.right={id:'great',template:'greatsword',durability:100}
  configureCharacter(p,c)
  assert.equal(p.weaponFamily,'greatsword')
  const stamina=p.stamina
  sim.step(new Map([[p.id,{x:0,z:0,attack:'heavy',facingYaw:0}]]))
  assert.ok(p.stamina<stamina-36)
  for(let i=0;i<65;i++)sim.step(new Map())
  assert.ok(enemy.hp<enemy.maxHp)
  assert.ok(sim.restore(sim.checkpoint()))
})

test('snapshot quantization reduces payload precision without changing authoritative positions',()=>{
  const room=new Room()
  room.add('hero')
  const actor=room.simulation.actors[0]
  actor.x=1.01298743
  actor.yaw=-1.98440144
  actor.stamina=93.51991
  const peer=room.snapshot('T').peers[0]
  assert.equal(peer.x,1.013)
  assert.equal(peer.yaw,-1.984)
  assert.equal(peer.stamina,93.52)
  assert.equal(actor.x,1.01298743)
})

test('legacy compact learned actives keep their original slots after a checkpoint upgrade',()=>{
  const sim=new Simulation(undefined,false,false,empty())
  const actor=sim.addPlayer('archer',{x:0,z:0})
  const character=newCharacter('archer','profile','Ada','human','drifter',DEFAULT_LOOK)
  character.classId='drifter-2'
  character.skills=['aim','quick-shot']
  character.gear.right={id:'shortbow',template:'bow',durability:100}
  character.bag=[{id:'shaft',template:'arrow',durability:100}]
  configureCharacter(actor,character)
  const checkpoint=sim.checkpoint()
  checkpoint.actors[0].rpg!.abilities=['quick-shot']
  delete checkpoint.actors[0].rpg!.ranks
  assert.ok(sim.restore(checkpoint))
  assert.deepEqual(actor.rpg!.abilities,[null,'quick-shot'])
  sim.step(new Map([[actor.id,{x:0,z:0,technique:'secondary',facingYaw:0}]]))
  assert.equal(actor.rpg!.pending?.id,'quick-shot')
})

test('race exploration hints stay on the current floor and respect unseen solid obstructions',()=>{
  const dungeon=dungeonLab(9,{length:'normal',traps:2}).dungeon!
  const trap=dungeon.entities.find(item=>item.kind==='trap')!
  const point={x:trap.x-1,y:trap.y??0,z:trap.z}
  assert.match(explorationHint(dungeon,point,new Set(),[],'elf',false),/tuzak/)
  assert.equal(explorationHint(dungeon,{...point,y:point.y+5.4},new Set(),[],'elf',false),'')
  assert.equal(explorationHint(dungeon,point,new Set([trap.id]),[],'elf',false),'')
  assert.equal(explorationHint(dungeon,point,new Set(),[{x:point.x+.5,z:point.z,width:.1,depth:.7,bottom:point.y,height:point.y+3}],'elf',false),'')
})

test('Orc brute force opens a locked gate without granting the key or charging twice',()=>{
  const lab=dungeonLab(31,{length:'normal'})
  const gate=lab.dungeon!.entities.find(entity=>entity.kind==='door'&&entity.lock!==undefined)!
  const sim=new Simulation(undefined,false,false,lab)
  const p=sim.addPlayer('hero',gate)
  const interact=()=>sim.step(new Map([[p.id,{x:0,z:0,interact:true}]]))
  configureCharacter(p,newCharacter('normal','profile','Ali','human','farmer',DEFAULT_LOOK))
  interact()
  assert.ok(!sim.open.has(gate.id))
  configureCharacter(p,newCharacter('ork','profile','Okan','orc','farmer',DEFAULT_LOOK))
  interact()
  assert.ok(sim.open.has(gate.id))
  assert.equal(sim.keys.size,0)
  assert.equal(p.stamina,p.maxStamina!-39)
  const stamina=p.stamina
  interact()
  assert.equal(p.stamina,stamina)
})

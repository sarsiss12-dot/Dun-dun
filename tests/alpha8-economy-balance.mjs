import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { Simulation, combatRule } from '../dist/server/shared/combat/simulation.js'
import { configureCharacter } from '../dist/server/shared/combat/character.js'
import { ENEMIES, bossRole } from '../dist/server/shared/combat/enemies.js'
import { party, rewardable } from '../dist/server/shared/combat/summons.js'
import { dungeonLab, roomAt } from '../dist/server/shared/world/dungeon.js'
import { routesFor } from '../dist/server/shared/rpg/routes.js'
import { DEFAULT_LOOK } from '../dist/server/shared/rpg/races.js'
import { blankSave, newCharacter, settle } from '../dist/server/shared/rpg/save.js'
import { bagCapacity, isConsumable, storeStack, takeStack } from '../dist/server/shared/rpg/items.js'
import { buy, sell, smith } from '../dist/server/shared/rpg/economy.js'
import { rollQuality } from '../dist/server/shared/rpg/loot-quality.js'
import { levelForXp, xpForLevel, XP_CLEAR, XP_KILL } from '../dist/server/shared/rpg/progression.js'
import { advanceClass, bindSkill, learnSkill, ROOT_TECHNIQUE, skillsFor, upgradeSkill } from '../dist/server/shared/rpg/skills.js'
import { CLASSES } from '../dist/server/shared/rpg/classes.js'
import { Room } from '../dist/server/server/sessions/room.js'

const roots=['farmer','drifter','student']
const seeds=[23,91,134]
const rows=[]
const totalTicks=2250
const bots = ['tactical','aggressive']
function advance(character, variant) {
  const branch=CLASSES.filter(node=>node.parent===character.classId)[variant% (character.classId===character.root?3:2)]
  if(branch)advanceClass(character,branch.id,true)
  for(const entry of skillsFor(character))learnSkill(character,entry.id,true)
  upgradeSkill(character,ROOT_TECHNIQUE[character.root],true)
  const ranked=skillsFor(character).find(candidate=>character.skills.includes(candidate.id)&&bindSkill(character,'1:'+candidate.id,true))
  if(ranked)upgradeSkill(character,ranked.id,true)
}
function fight(lab,spawn,group,tag,depth,bot,tickLimit=totalTicks,roomStart=false) {
  const origin=roomAt(lab.dungeon,spawn)
  const arena={...lab,enemySpawns:lab.enemySpawns.filter(candidate=>roomAt(lab.dungeon,candidate)?.id===origin?.id)}
  const room=roomStart ? new Room(false,true,arena) : undefined
  if(room){
    for(const [i,character] of group.entries()){
      room.add('p-'+i,character.name,character.root)
      room.ready('p-'+i,true)
    }
    assert.equal(room.start('p-0'),undefined)
  }
  const sim=room?.simulation??new Simulation(undefined,true,true,arena,true)
  const boss=sim.actors.find(enemy=>bossRole(enemy.role))
  const records = new Map(), starting=group.map((character,i)=>{
    const position={x:spawn.x-1.25+(i%2)*1.4,z:spawn.z+2.5-Math.floor(i/2)*.79,y:spawn.y}
    const match=room?.position('p-'+i)
    const fighter=match ? Object.assign(match,position) : sim.addPlayer('p-'+i,position,character.root)
    configureCharacter(fighter,character)
    records.set(fighter.id,{character,actor:fighter,bag:character.bag.slice(),xp:0,wear:0,spent:[],loot:0})
    return fighter
  })
  const bossStartHp=boss?.maxHp, bossPatterns=new Set()
  let phaseAt, fallenAt, minions=0
  for(let tick=0;tick<tickLimit;tick++){
    const commands=new Map()
    for(const actor of starting){
      if(actor.hp<=0)continue
      const targets=sim.actors.filter(enemy=>!party(enemy)&&enemy.hp>0)
      const target=targets.sort((a,b)=>Math.hypot(a.x-actor.x,a.z-actor.z)-Math.hypot(b.x-actor.x,b.z-actor.z))[0]
      const drop=sim.drops[0]
      if(!target&&!drop)continue
      const point=target??drop, dx=point.x-actor.x, dz=point.z-actor.z, gap=Math.hypot(dx,dz)
      const attack=target?.action==='enemy' ? combatRule(target,'enemy') : undefined
      const danger=attack&&gap<attack.reach+.25&&target.elapsed>=attack.windup-7&&target.elapsed<attack.windup+1
      const defense=bot==='tactical'&&(actor.action==='idle'||actor.action==='block')&&danger
      const ranged=actor.rpg?.ranged
      const attacking=target&&gap<(ranged?10:actor.weaponFamily==='dagger'?1.07:1.55)
      const pace=defense?.8:attacking?0:gap>.6?.83:0
      commands.set(actor.id,{x:gap>0?dx/gap*pace:0,z:gap>0?dz/gap*pace:0,facingYaw:Math.atan2(dx,dz),
        dodge:Boolean(defense&&actor.stamina>25), block:Boolean(defense&&actor.stamina<=25),
        attack:attacking&&!defense&&(tick%5===0)?tick%25===0?'heavy':'light':undefined,
        interact:!target&&gap<1.44,technique:attacking&&!defense&&actor.rpg?.technique&&tick%271===0?'class':undefined})
      const self=records.get(actor.id)
      const supply=self.bag.find(item=>item.template==='health'||item.template==='bandage')
      if(supply&&actor.hp<actor.maxHp*.42&&sim.useSupply(actor,supply.template)){
        takeStack(self.bag,supply.id,1,tag+':consumed:'+tick)
        self.spent.push(supply.id)
      }
    }
    sim.step(commands,(actor,drop)=>{
      const self=records.get(actor.id)
      const item=drop.instance??rollQuality({id:tag+':'+drop.id,template:drop.item,durability:100},lab.seed,drop.id,depth)
      const ok=storeStack(self.bag,item,bagCapacity(self.character.gear))
      self.loot+=Number(ok)
      return ok
    })
    if(boss){
      if(boss.action==='enemy')bossPatterns.add(boss.pattern)
      if(boss.phase===2)phaseAt??=sim.tick
      if(boss.hp===0)fallenAt??=sim.tick
      minions=Math.max(minions,sim.actors.filter(actor=>actor.summon?.owner===boss.id).length)
    }
    for(const event of sim.events){
      const self=records.get(event.source)
      if(!self)continue
      if(event.type==='swing'||event.type==='ammo')self.wear++
      if(event.type==='ammo'){
        const ammunition=self.bag.find(item=>item.template===event.item)
        if(ammunition)takeStack(self.bag,ammunition.id,1,tag+':shot:'+tick)
      }
      if(event.type==='death'){
        const enemy=sim.actors.find(actor=>actor.id===event.target)
        if(enemy&&rewardable(enemy))self.xp+=enemy.role ? ENEMIES[enemy.role].xp : XP_KILL[enemy.kind]
      }
    }
    if(starting.every(actor=>actor.hp<=0)||(!sim.actors.some(actor=>!party(actor)&&actor.hp>0)&&sim.drops.length===0))break
  }
  return {time:sim.tick/60,cleared:sim.actors.every(actor=>party(actor)||actor.hp===0), records:[...records.values()],
    boss:boss&&{role:boss.role,startHp:bossStartHp,endHp:boss.hp,phaseAt,fallenAt,minions,patterns:[...bossPatterns]}}
}

for(const [set,seed] of seeds.entries())for(const size of [1,2,4])for(const [index,root] of roots.entries()){
  const group=Array.from({length:size},(_,j)=>newCharacter('hero-'+j,'profile-'+j,'Aren','human',j?roots[(index+j)%3]:root,DEFAULT_LOOK,0))
  const bot=bots[(set+index)%bots.length]
  let depthReached=0
  for(let depth=0;depth<10;depth++){
    const fixture={v:1,id:'room',name:'Ekonomi Sınaması',seed,depth,wins:depth,generator:6,options:{length:depth>=4?'normal':'short',biome:'ash',floors:1,traps:1,encounters:1,treasure:1,difficulty:1,secrets:true}}
    const route=routesFor(fixture)[depth%routesFor(fixture).length], lab=dungeonLab(route.seed,route.options)
    const spawn=(depth%3===2&&lab.enemySpawns.find(e=>bossRole(e.role)))||lab.enemySpawns[depth%lab.enemySpawns.length]
    const upkeep=group.map((character,i)=>{
      advance(character,set)
      let repair=0, supply=0
      const prior=character.gold, right=character.gear.right
      if(right.durability<92&&smith(character,right.id,'repair'))repair=prior-character.gold
      if(i===0&&character.gold>=400&&character.gear.bag.template==='pack6'&&buy(character,'pack10','pack-'+depth,depth)){
        const at=character.bag.findIndex(item=>item.template==='pack10')
        const prior=character.gear.bag
        character.gear.bag=character.bag.splice(at,1,prior)[0]
      }
      if(!character.bag.some(item=>isConsumable(item.template))&&buy(character,'bandage','supply-'+depth,depth))supply=prior-character.gold-repair
      return {repair,supply,softlock:right.durability===0&&!repair}
    })
    const report=fight(lab,spawn,group,seed+'-'+size+'-'+index+'-'+depth,depth,bot)
    if(report.cleared&&depth===depthReached)depthReached++
    const results=report.records.map((record,i)=>{
      const {character,actor,wear,xp,bag}=record, save=blankSave(character.profileId)
      save.slots[0]=character;save.worlds.push({...fixture})
      const bagBefore=character.bag
      character.bag=bag
      const outcome={ id:'run-'+depth,character:character.id,world:fixture.id,won:report.cleared,xp:xp+(report.cleared?XP_CLEAR:0),gold:actor.gold,
        seconds:Math.floor(report.time),loot:[],wear,mastery:actor.rpg?.mastery }
      const prior=character.gold
      assert.equal(settle(save,outcome),true)
      assert.equal(settle(save,outcome),false)
      const kept=character.gold-prior
      assert.equal(kept,report.cleared?actor.gold:Math.floor(actor.gold/2))
      const sale=character.bag.find(item=>!bagBefore.includes(item)&&!isConsumable(item.template)&&character.bag.length>=5)
      if(sale)sell(character,sale.id)
      return {id:i,kept,gold:character.gold,level:levelForXp(character.xp),sp:character.sp,durability:character.gear.right.durability,
        dropped:record.loot,spent:record.spent.length,death:actor.hp===0,cap:bagCapacity(character.gear),...upkeep[i]}
    })
    rows.push({seed,size,root,bot,depth:depth+1,depthReached,biome:route.options.biome,time:report.time,clear:report.cleared,results})
  }
}
function summary(values) {
  const sorted=[...values].sort((a,b)=>a-b)
  const q=n=>sorted[Math.floor((sorted.length-1)*n)]
  return {mean:values.reduce((a,b)=>a+b,0)/values.length,median:q(.5),p10:q(.1),p90:q(.9)}
}
const groups=[1,2,4].map(size=>{
  const cohort=rows.filter(row=>row.size===size), mains=cohort.map(row=>row.results[0])
  return {size, encounters:cohort.length,clearRate:cohort.filter(row=>row.clear).length/cohort.length,kept:summary(mains.map(row=>row.kept)),
    seconds:summary(cohort.map(row=>row.time)),repair:summary(mains.map(row=>row.repair)),softlock:mains.filter(row=>row.softlock).length,
    upgraded:mains.filter(row=>row.cap>6).length}
})
await writeFile(new URL('../reports/alpha8-economy-balance.json',import.meta.url),JSON.stringify({seeds,totalTicks,groups,rows},null,2)+'\n')
console.log(groups)

// Dedicated chamber trials use a labelled level-15 fixture. Bosses start at full health.
const bossTrials=[]
for(const biome of ['ash','rot','ritual'])for(const players of [1,4]){
  const seed=31, lab=dungeonLab(seed,{length:'normal',biome,floors:2}), spawn=lab.enemySpawns.find(enemy=>bossRole(enemy.role))
  assert.ok(spawn)
  const group=Array.from({length:players},(_,i)=>{
    const character=newCharacter('boss-hero-'+i,'boss-profile-'+i,'Aren','human',roots[i%3],DEFAULT_LOOK,0)
    character.xp=xpForLevel(15)
    character.sp=35
    character.gold=100
    advance(character,0);advance(character,0)
    for(const supply of ['health','bandage'])assert.ok(buy(character,supply,supply+'-'+i,4))
    return character
  })
  const outcome=fight(lab,spawn,group,'boss-'+biome+'-'+players,4,'tactical',7200,true)
  assert.equal(outcome.boss.role,spawn.role)
  assert.ok(outcome.boss.startHp>0&&outcome.boss.patterns.length>0)
  bossTrials.push({seed,biome,players,checksum:lab.dungeon.checksum,cleared:outcome.cleared,seconds:outcome.time,
    deaths:outcome.records.filter(record=>record.actor.hp===0).length,boss:outcome.boss})
}
for(const biome of ['ash','rot','ritual']){
  const [solo,party]=bossTrials.filter(trial=>trial.biome===biome)
  assert.equal(party.boss.startHp,Math.round(solo.boss.startHp*1.48))
}
await writeFile(new URL('../reports/alpha8-boss-trials.json',import.meta.url),JSON.stringify({
  fixture:'Seed 31 room started through Room.start with full boss health; prepared level-15 party, tactical bots, 120 second cap.',trials:bossTrials
},null,2)+'\n')
console.log(bossTrials)

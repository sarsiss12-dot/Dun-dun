import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Database } from '../dist/server/server/persistence/database.js'
import { Room } from '../dist/server/server/sessions/room.js'
import { decodeExpedition } from '../dist/server/server/persistence/expedition-state.js'
import { combatRule } from '../dist/server/shared/combat/simulation.js'
import { bossRole } from '../dist/server/shared/combat/enemies.js'
import { party } from '../dist/server/shared/combat/summons.js'
import { clipSegment } from '../dist/server/shared/world/collision.js'
import { support } from '../dist/server/shared/world/ground.js'
import { detour } from '../dist/server/shared/world/avoidance.js'
import { roomAt } from '../dist/server/shared/world/dungeon.js'
import { dungeonOptions } from '../dist/server/shared/world/dungeon-options.js'
import { DEFAULT_LOOK } from '../dist/server/shared/rpg/races.js'
import { bagCapacity, isConsumable, quantity } from '../dist/server/shared/rpg/items.js'
import { levelForXp } from '../dist/server/shared/rpg/progression.js'
import { CLASSES } from '../dist/server/shared/rpg/classes.js'
import { ROOT_TECHNIQUE, skillsFor } from '../dist/server/shared/rpg/skills.js'
import { supplyCount, supplyLimit } from '../dist/server/shared/rpg/economy.js'
import { CAMP_POINTS } from '../dist/server/shared/rpg/camp.js'

const seeds=[23,91,134], roots=['farmer','drifter','student'], biomes=['ash','rot','ritual']
const attempts=Math.max(1,Math.min(18,Number(process.env.ABYSS_ROUTE_ATTEMPTS)||12))
const tickLimit=9_000
const dir=await mkdtemp(join(tmpdir(),'abyss-alpha9-routes-'))
const db=new Database(join(dir,'worlds.sqlite'))
const outcomes=[]
const roomName=i=>'A9'+String(i).padStart(5,'0')
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const flat=(actor,target)=>{
  const gap=distance(actor,target) || 1
  return {x:(target.x-actor.x)/gap,z:(target.z-actor.z)/gap,facingYaw:Math.atan2(target.x-actor.x,target.z-actor.z)}
}
function routeWalk(dungeon){
  const links=new Map()
  for(const [i,edge] of dungeon.links.entries()){
    if(edge.secret)continue
    for(const [a,b] of [[edge.from,edge.to],[edge.to,edge.from]]){
      if(!links.has(a))links.set(a,[])
      links.get(a).push({to:b,index:i})
    }
  }
  function path(from,to){
    const open=[[from,[]]], seen=new Set([from])
    for(const [room,trail] of open){
      if(room===to)return trail
      for(const edge of links.get(room)??[]){
        if(seen.has(edge.to))continue
        seen.add(edge.to)
        open.push([edge.to,[...trail,edge]])
      }
    }
    throw Error('Unreachable room '+to)
  }
  const steps=[], key=dungeon.entities.find(entity=>entity.kind==='key')
  if(key)steps.push({point:key,entity:key})
  let at=0
  const boss=dungeon.cells.find(cell=>cell.kind==='boss')
  const chest=dungeon.entities.find(entity=>entity.kind==='chest'&&dungeon.cells[entity.room].kind==='treasure')
  const exit=dungeon.entities.find(entity=>entity.kind==='exit')
  for(const stop of [chest,boss&&{room:boss.id},exit].filter(Boolean)){
    for(const {to,index} of path(at,stop.room)){
      const hall=dungeon.corridors[index]
      const gate=dungeon.entities.find(entity=>entity.id===100+index&&entity.kind==='door')
      if(gate)steps.push({point:gate,entity:gate})
      steps.push({point:hall},{point:dungeon.cells[to],room:to})
    }
    at=stop.room
    if(stop.kind)steps.push({point:stop,entity:stop})
  }
  return steps
}

async function prepare(account,depth){
  const run=operation=>db.call('economy',account.id,depth,randomUUID(),operation)
  let {character}=await db.call('inventory',account.id,depth)
  const initial=character.gold
  let spent=0
  const right=character.gear.right
  if (right.durability<76) {
    const repaired=await run({kind:'repair',item:right.id})
    if(repaired){spent=character.gold-repaired.character.gold;character=repaired.character}
  }
  const repair=spent
  if(!character.bag.some(item=>isConsumable(item.template))){
    const purchase=await run({kind:'buy',item:'bandage',amount:1})
    if(purchase)character=purchase.character
  }
  const supply=initial-character.gold-repair
  if(character.gold>=400&&bagCapacity(character.gear)===6){
    const purchase=await run({kind:'buy',item:'pack10'})
    const bag=purchase?.character.bag.find(item=>item.template==='pack10')
    if(bag)await run({kind:'equip',item:bag.id})
  }
  for(const stack of character.bag.filter(item=>isConsumable(item.template))){
    const excess=supplyCount(character)-supplyLimit(character)
    if(excess<=0)break
    const moved=await run({kind:'deposit',item:stack.id,amount:Math.min(excess,quantity(stack))})
    if(moved)character=moved.character
  }
  if(character.root==='farmer'&&!character.gear.left&&character.gold>=38){
    const owned=character.bag.find(item=>item.template==='buckler')
    const backup=owned??(await run({kind:'buy',item:'buckler'}))?.character.bag.find(item=>item.template==='buckler')
    if(backup){
      const equipped=await run({kind:'equip',item:backup.id})
      if(equipped)character=equipped.character
    }
  }
  const level=levelForXp(character.xp)
  const eligible=CLASSES.find(node=>node.parent===character.classId&&node.level<=level)
  if(eligible){
    const updated=await run({kind:'advance',key:eligible.id})
    if(updated)character=updated.character
  }
  for(const skill of skillsFor(character)){
    if(level<skill.level||character.sp<skill.sp||character.skills.includes(skill.id))continue
    const learned=await run({kind:'learn',key:skill.id})
    if(learned)character=learned.character
  }
  if(character.skills.includes(ROOT_TECHNIQUE[character.root]))await run({kind:'rank',key:ROOT_TECHNIQUE[character.root]})
  return { ...await db.call('inventory',account.id,depth),repair,supply,jammed:right.durability===0&&!repair }
}

function walkCommands(room,walk,indices,bags,profile,tick){
  const sim=room.simulation, walls=sim.walls, solids=sim.solids
  let interacting=false
  for(const id of room.actorIds){
    const actor=room.position(id)
    if(!actor||actor.hp<=0)continue
    let index=indices.get(id)??0
    while(index<walk.length-1) {
      const step=walk[index]
      if(step.entity?(step.entity.kind==='key'?sim.keys.has(step.entity.lock):sim.open.has(step.entity.id)):
        distance(actor,step.point)<.72){ index++; continue }
      break
    }
    indices.set(id,index)
    const step=walk[index]
    const enemy=sim.actors.filter(target=>!party(target)&&target.hp>0&&Math.abs(actor.y-target.y)<.95&&distance(actor,target)<5.1&&
      clipSegment({...actor,y:actor.y+.8},{...target,y:target.y+.86},walls,0)===1)
      .sort((a,b)=>distance(actor,a)-distance(actor,b))[0]
    const ally=sim.actors.find(target=>target.kind==='human'&&target.hp===0&&distance(actor,target)<1.34&&Math.abs(actor.y-target.y)<.55)
    const visibleDrop=sim.drops.find(drop=>Math.abs((drop.y??0)-actor.y)<.62&&distance(actor,drop)<2.7&&
      (!drop.item||(actor.bagSpace??0)>0)&&clipSegment({...actor,y:actor.y+.5},{...drop,y:(drop.y??0)+.5},walls,0)===1)
    let command
    if(enemy){
      const gap=distance(actor,enemy), facing=flat(actor,enemy)
      const range=combatRule(actor,'light').reach
      const attack=enemy.action==='enemy'?combatRule(enemy,'enemy'):undefined
      const dangerous=profile==='guarded'&&attack&&enemy.elapsed>=attack.windup-6&&enemy.elapsed<attack.windup+1&&gap<attack.reach+.19
      const close=gap<range*.87
      const pace=close?0:.68
      const canCast=actor.rpg?.technique&&actor.rpg?.classCooldown===0&&gap<2.45&&tick%18===5
      command={...facing,x:facing.x*pace,z:facing.z*pace,
        attack:!dangerous&&!canCast&&close&&tick%7===0?(tick%35===0?'heavy':'light'):undefined,
        technique:canCast?'class':undefined}
      if(dangerous)Object.assign(command,{block:Boolean(actor.rpg?.shield),dodge:!actor.rpg?.shield&&actor.stamina>=26,x:-facing.x*.5,z:-facing.z*.5,technique:undefined})
      const supply=bags.get(id)?.find(item=>item.template==='bandage'||item.template==='health')
      if(supply&&actor.hp<actor.maxHp*.39&&actor.action==='idle'&&room.expeditionOperation(id,randomUUID(),{kind:'use',item:supply.id}))
        bags.set(id,room.expeditionView(id).character.bag)
    }else{
      const goal=visibleDrop??step.point
      const gap=distance(actor,goal)
      const interact=Boolean(!interacting&&(ally||(visibleDrop?gap<1.32:step.entity&&gap<1.32&&Math.abs((step.entity.y??0)-actor.y)<.69)))
      if(interact)interacting=true
      const canStand=(x,z)=>support(sim.lab.dungeon.ground,x,z,actor.y+.32)!==undefined
      const target=gap<1.45||!canStand(goal.x,goal.z)?goal:detour(actor,goal,solids)
      command={...flat(actor,target),interact,sprint:gap>4.1}
      if(interact||gap<.45){command.x=0;command.z=0}
    }
    room.input(id,{type:'input',sequence:tick,...command})
  }
}
await db.ready
try{
  for(const [batch,seed] of seeds.entries())for(const [cohort,size] of [1,2,4].entries()){
    const accounts=[]
    for(let i=0;i<size;i++){
      const {session}=await db.call('signup')
      const draft={name:'Gezgin '+String.fromCharCode(65+i),race:'human',root:roots[(batch+cohort+i)%3],look:DEFAULT_LOOK}
      const {character}=await db.call('create',session,draft)
      accounts.push({session,id:character.id})
    }
    const {world:initial}=await db.call('createWorld',accounts[0].session,{name:'Keşif Zinciri',seed,
      options:dungeonOptions({length:'normal',floors:2,biome:biomes[batch],traps:1,encounters:1,treasure:1,secrets:true})})
    const profile=batch%2===0?'guarded':'aggressive'
    for(let attempt=0;attempt<attempts;attempt++){
      const {world}=await db.call('ownedWorld',accounts[0].session,initial.id)
      if(world.depth>=10)break
      const started=[]
      for(const account of accounts)started.push(await prepare(account,world.depth))
      const progress={world,complete(){},release(){}}
      const room=new Room(false,true,undefined,true,progress)
      const code=roomName(outcomes.length)
      for(const [i,setup] of started.entries())room.add('p-'+i,setup.character.name,setup.character.root,undefined,
        {character:setup.character,persist(){},release(){}})
      const door=CAMP_POINTS[0]
      let sequence=1
      while(distance(room.position('p-0'),door)>1.31&&sequence<1200){
        const host=room.position('p-0')
        const point=detour(host,door,room.simulation.solids)
        room.input('p-0',{type:'input',sequence:sequence++,...flat(host,point),sprint:true})
        room.step()
      }
      assert.ok(distance(room.position('p-0'),door)<=1.65,'walk to real portal')
      if(world.depth)room.chooseRoute('p-0',attempt%3)
      for(const id of room.actorIds)room.ready(id,true)
      assert.equal(room.start('p-0'),undefined,JSON.stringify(started.map(view=>({supplies:supplyCount(view.character),limit:supplyLimit(view.character)}))))
      const sim=room.simulation, walk=routeWalk(sim.lab.dungeon)
      let revision=await db.call('checkpoint','alpha9-fixture',0,room.checkpoint(code))
      const indices=new Map(), bags=new Map(), visited=new Set()
      const spent=new Map(room.actorIds.map(id=>[id,0]))
      const bosses=sim.actors.filter(actor=>bossRole(actor.role))
      let lastProgressTick=0, maxAt=0
      for(let tick=0;tick<tickLimit&&room.outcome==='active';tick++){
        if(tick%30===0)
          for(const id of room.actorIds)bags.set(id,room.expeditionView(id).character.bag)
        const prior=new Map([...bags].map(([id,items])=>[id,items.filter(item=>isConsumable(item.template)).reduce((n,item)=>n+(item.quantity??1),0)]))
        walkCommands(room,walk,indices,bags,profile,sequence++)
        for(const [id,items] of bags){
          const consumed=prior.get(id)-items.filter(item=>isConsumable(item.template)).reduce((n,item)=>n+(item.quantity??1),0)
          if(consumed>0)spent.set(id,spent.get(id)+consumed)
        }
        room.step()
        if(tick%30===0){
          for(const id of room.actorIds){
            const current=roomAt(sim.lab.dungeon,room.position(id))?.id
            if(current!==undefined)visited.add(current)
          }
          const at=Math.max(...indices.values())
          if(at>maxAt){maxAt=at;lastProgressTick=tick}
          if(tick-lastProgressTick>2500)break
        }
        if(tick%360===359&&room.outcome==='active')
          revision=await db.call('checkpoint','alpha9-fixture',revision,room.checkpoint(code))
      }
      const result=room.outcome
      const journal=room.checkpoint(code)
      assert.ok(decodeExpedition(JSON.stringify(journal)))
      if(result!=='active'){
        await db.call('checkpoint','alpha9-fixture',revision,journal)
        await assert.rejects(db.call('checkpoint','alpha9-fixture',revision,journal))
      }
      const after=(await db.call('ownedWorld',accounts[0].session,initial.id)).world.depth
      assert.equal(after,world.depth+Number(result==='success'))
      const rows=[]
      for(const [i,member] of journal.members.entries()){
        const actor=room.position(member.actor)
        const {character}=await db.call('inventory',member.character,after)
        const computed=result==='active'?0:result==='success'?actor.gold:Math.floor(actor.gold/2)
        assert.equal(character.gold-started[i].character.gold,computed)
        rows.push({root:character.root,level:levelForXp(character.xp),sp:character.sp,earned:actor.gold,retained:computed,
          balance:character.gold,bag:bagCapacity(character.gear),items:character.bag.length,lootByTier:character.bag.map(item=>item.rarity??'ordinary'),
          durability:character.gear.right.durability,dead:actor.hp===0,repair:started[i].repair,supplies:started[i].supply,
          used:spent.get(member.actor),jammed:started[i].jammed})
      }
      outcomes.push({seed,size,attempt,depth:world.depth+1,after,biome:sim.lab.dungeon.options.biome,checksum:sim.lab.dungeon.checksum,
        profile,result:result==='active'?'bot-timeout':result,seconds:sim.tick/60,rooms:visited.size,
        pathProgress:[maxAt,walk.length],boss:bosses.map(boss=>({role:boss.role,health:boss.hp,max:boss.maxHp})),players:rows})
      console.log(seed,size,attempt+1,world.depth+1,result,visited.size,maxAt+'/'+walk.length,rows.map(r=>r.retained))
      room.dispose()
      if(result==='active'){await db.call('releaseExpedition','alpha9-fixture',journal.id);break}
    }
  }
  const summary=[1,2,4].map(group=>{
    const rows=outcomes.filter(run=>run.size===group), completed=rows.filter(row=>row.result!=='bot-timeout')
    return {group,runs:rows.length,completed:completed.length,cleared:completed.filter(run=>run.result==='success').length,
      highestDepth:Math.max(...rows.map(run=>run.after)),retained:completed.flatMap(run=>run.players.map(player=>player.retained)),
      repairBlocked:completed.flatMap(run=>run.players).filter(player=>player.jammed).length}
  })
  await writeFile(process.env.ABYSS_TEST_OUTPUT??new URL('../reports/alpha9-full-routes.json',import.meta.url),JSON.stringify({
    seeds,attempts,tickLimit,method:'Real authoritative Room, portal input, graph-guided movement and combat, SQLite economy and terminal checkpoint. Bot timeout leaves route incomplete.',
    summary,outcomes
  },null,2)+'\n')
}finally{await db.close();await rm(dir,{recursive:true,force:true})}

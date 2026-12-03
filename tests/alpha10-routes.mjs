// Alpha.10 full-route balance matrix: real authoritative Room, real portal input, real SQLite
// economy and terminal checkpoint. Bot policy, game balance profile and preparation are separate
// switches so their contributions can be compared with the same seeds.
//   ABYSS_BOT=alpha9|novice|guarded|tactical  ABYSS_BALANCE=alpha9..alpha12  ABYSS_PREP=alpha9|alpha10|alpha12
//   (alpha12 prep also buys role gear by measured comparison, upgrades at the smith and trains spare SP)
//   ABYSS_SEEDS=23,91,134  ABYSS_GROUPS=1,2,3,4  ABYSS_ROUTE_ATTEMPTS=14  ABYSS_TICK_LIMIT=14400
//   ABYSS_GOLD_RULE=first-pickup|<experiment>  ABYSS_RACE=human  ABYSS_TEST_OUTPUT=path.json
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Database } from '../dist/server/server/persistence/database.js'
import { Room } from '../dist/server/server/sessions/room.js'
import { decodeExpedition } from '../dist/server/server/persistence/expedition-state.js'
import { bossRole } from '../dist/server/shared/combat/enemies.js'
import { detour } from '../dist/server/shared/world/avoidance.js'
import { roomAt } from '../dist/server/shared/world/dungeon.js'
import { dungeonOptions } from '../dist/server/shared/world/dungeon-options.js'
import { DEFAULT_LOOK } from '../dist/server/shared/rpg/races.js'
import { bagCapacity, isConsumable, quantity, template, GEAR_SLOTS } from '../dist/server/shared/rpg/items.js'
import { levelForXp } from '../dist/server/shared/rpg/progression.js'
import { CLASSES } from '../dist/server/shared/rpg/classes.js'
import { ROOT_TECHNIQUE, skillsFor } from '../dist/server/shared/rpg/skills.js'
import { BAGS, buyPrice, stock, supplyCount, supplyLimit } from '../dist/server/shared/rpg/economy.js'
import { CAMP_POINTS } from '../dist/server/shared/rpg/camp.js'
import { compareItem } from '../dist/server/shared/rpg/compare.js'
import { trainable } from '../dist/server/shared/rpg/progression.js'
import { alpha9Commands, tacticalCommands, routeWalk, distance, flat, Trace } from './alpha10-bot.mjs'

const list=(value,fallback)=>(value??fallback).split(',').map(x=>x.trim()).filter(Boolean)
const seeds=list(process.env.ABYSS_SEEDS,'23,91,134').map(Number)
const groups=list(process.env.ABYSS_GROUPS,'1,2,3,4').map(Number)
const bot=process.env.ABYSS_BOT??'tactical'
const prepMode=process.env.ABYSS_PREP??(bot==='alpha9'?'alpha9':'alpha10')
const balance=process.env.ABYSS_BALANCE??'alpha10'
// Unset = the balance profile's own policy (alpha12: contribution gold + XP, older profiles: first pickup / last hit).
let goldRule=process.env.ABYSS_GOLD_RULE
let xpShare=process.env.ABYSS_XP_RULE
const race=process.env.ABYSS_RACE??'human'
const attempts=Math.max(1,Math.min(200,Number(process.env.ABYSS_ROUTE_ATTEMPTS)||12))
const tickLimit=Number(process.env.ABYSS_TICK_LIMIT)||14_400
const maxDepth=Number(process.env.ABYSS_MAX_DEPTH)||10
const roots=['farmer','drifter','student'], biomes=['ash','rot','ritual','frost','mine','scarlet']

let tuning
try { tuning=await import('../dist/server/shared/combat/tuning.js') } catch { tuning=undefined }
if(tuning)tuning.setBalanceProfile(balance)
else if(balance!=='alpha9')throw Error('Balance profile '+balance+' needs shared/combat/tuning')
// Ablation switch: ABYSS_AI_SLOTS=0 turns the Alpha.11 attack slots off inside the chosen profile.
if(tuning&&process.env.ABYSS_AI_SLOTS!==undefined)tuning.BALANCE[balance].aiSlots=Number(process.env.ABYSS_AI_SLOTS)
// Ablation switch: ABYSS_AI12=0 turns the Alpha.12 threat table, ranged back line and last-seen search off.
if(tuning&&process.env.ABYSS_AI12==='0')Object.assign(tuning.BALANCE[balance],{aiThreat:false,aiBackline:false,aiSearch:false})
if(tuning?.setXpRule)tuning.setXpRule(xpShare)
else if(xpShare&&xpShare!=='last-hit')throw Error('XP rule experiment needs shared/combat/tuning')
if(tuning?.setGoldRule)tuning.setGoldRule(goldRule)
else if(goldRule&&goldRule!=='first-pickup')throw Error('Gold rule experiment needs shared/combat/tuning')
goldRule=tuning?.goldRule?.()??goldRule??'first-pickup'
xpShare=tuning?.xpRule?.()??xpShare??'last-hit'

const dir=await mkdtemp(join(tmpdir(),'abyss-alpha10-routes-'))
const db=new Database(join(dir,'worlds.sqlite'))
const outcomes=[]
const roomName=i=>'B'+String(i).padStart(5,'0')

// Alpha.12 bot economy: only real merchant/smith/train/equip operations. Gear is chosen with the same
// measured comparison the player sees (compareItem), restricted to the root's weapon line; ranged weapons are
// left out because the tactical bot fights in melee. A reserve covers repairs and supplies for the next run.
const ROLE_WEAPONS={farmer:['spear','mace','longsword','hammer'],drifter:['sword','longsword','axe','mace'],student:['warstaff','runestaff']}
const TRAIN={farmer:['endurance','strength','willpower'],drifter:['dexterity','strength','endurance'],student:['intelligence','willpower','endurance']}
const VALUE={light:1,heavy:.45,reach:5,lightTime:-30,heavyTime:-8,posture:.15,staminaCost:-.4,defense:2.6,protection:.22,mobility:70,hp:.35,stamina:.12,bag:0,weight:0}
const gearValue=comparison=>comparison.rows.reduce((sum,row)=>sum+(VALUE[row.key]??0)*(row.next-row.now),0)
async function spend(character,run,ledger,depth){
  const reserve=70+Math.min(120,depth*6)
  for(let round=0;round<5;round++){
    let best
    for(const key of stock(depth)){
      const t=template({template:key}),price=buyPrice(key)
      if(!t.slot||t.slot==='bag'||isConsumable(key)||['arrow','bolt','bow','longbow','crossbow'].includes(key))continue
      if(t.slot==='right'&&!ROLE_WEAPONS[character.root].includes(key))continue
      if(t.slot==='left'&&character.root!=='farmer')continue
      if(character.gold<price+reserve||character.gear[t.slot]?.template===key)continue
      const comparison=compareItem(character,{id:'candidate',template:key,durability:100})
      if(!comparison)continue
      const value=gearValue(comparison)
      if(value>2&&(!best||value/price>best.value/best.price))best={key,price,value,slot:t.slot}
    }
    if(!best)break
    const purchase=await run({kind:'buy',item:best.key})
    const item=purchase?.character.bag.find(item=>item.template===best.key)
    if(!item)break
    const previous=purchase.character.gear[best.slot]
    const worn=await run({kind:'equip',item:item.id})
    character=worn?.character??purchase.character
    ledger.gear+=best.price
    ledger.bought.push({item:best.key,price:best.price,value:Math.round(best.value*10)/10})
    // The replaced piece goes back to the merchant (root starter weapons have no sale price and are kept).
    if(worn&&previous){
      const sold=await run({kind:'sell',item:previous.id})
      if(sold){ledger.sold+=sold.character.gold-character.gold;character=sold.character}
    }
  }
  for(const slot of ['right','torso','left']){
    for(let i=0;i<3;i++){
      const item=character.gear[slot]
      if(!item||item.durability!==100||(item.rank??0)>=3)break
      const price=60*((item.rank??0)+1)
      if(character.gold<price+reserve)break
      const upgraded=await run({kind:'upgrade',item:item.id})
      if(!upgraded)break
      character=upgraded.character
      ledger.upgrades.push({slot,rank:character.gear[slot].rank,price})
    }
  }
  ledger.kept=character.gold
  return character
}

async function prepare(account,depth){
  const run=operation=>db.call('economy',account.id,depth,randomUUID(),operation)
  let {character}=await db.call('inventory',account.id,depth)
  const initial=character.gold
  const ledger={repair:0,supplies:0,bag:0,gear:0,sold:0,bagBought:undefined,...(prepMode==='alpha12'?{bought:[],upgrades:[],trained:[],kept:0}:{})}
  const right=character.gear.right
  if (right.durability<76) {
    const repaired=await run({kind:'repair',item:right.id})
    if(repaired){ledger.repair=character.gold-repaired.character.gold;character=repaired.character}
  }
  if(prepMode==='alpha9'){
    if(!character.bag.some(item=>isConsumable(item.template))){
      const purchase=await run({kind:'buy',item:'bandage',amount:1})
      if(purchase){ledger.supplies+=character.gold-purchase.character.gold;character=purchase.character}
    }
    if(character.gold>=400&&bagCapacity(character.gear)===6){
      const purchase=await run({kind:'buy',item:'pack10'})
      const bag=purchase?.character.bag.find(item=>item.template==='pack10')
      if(bag){ledger.bag=character.gold-purchase.character.gold;ledger.bagBought='pack10';character=(await run({kind:'equip',item:bag.id}))?.character??purchase.character}
    }
  }else{
    // Sell spare picked-up equipment the character cannot wear better, keeping slots for the next run.
    for(const item of character.bag.filter(item=>!isConsumable(item.template)&&template(item).slot&&template(item).slot!=='bag'&&!['arrow','bolt'].includes(item.template))){
      const slot=template(item).slot
      if(slot!=='right'&&slot!=='left'&&!character.gear[slot]){
        const worn=await run({kind:'equip',item:item.id})
        if(worn){character=worn.character;continue}
      }
      const sold=await run({kind:'sell',item:item.id})
      if(sold){ledger.sold+=sold.character.gold-character.gold;character=sold.character}
    }
    // Next bag when the price is covered and a repair reserve remains.
    const capacity=bagCapacity(character.gear), next=BAGS.find(key=>Number(key.slice(4))>capacity)
    if(next&&character.gold>=buyPrice(next)+20){
      const purchase=await run({kind:'buy',item:next})
      const bag=purchase?.character.bag.find(item=>item.template===next)
      if(bag){ledger.bag=character.gold-purchase.character.gold;ledger.bagBought=next;character=(await run({kind:'equip',item:bag.id}))?.character??purchase.character}
    }
    // Healing supplies up to the real carry limit, cheapest effective item first, keeping a repair reserve.
    while(supplyCount(character)<supplyLimit(character)){
      const item=character.gold>=buyPrice('health')+12?'health':character.gold>=buyPrice('bandage')+6?'bandage':undefined
      if(!item)break
      const purchase=await run({kind:'buy',item,amount:1})
      if(!purchase)break
      ledger.supplies+=character.gold-purchase.character.gold
      character=purchase.character
    }
  }
  for(const stack of character.bag.filter(item=>isConsumable(item.template))){
    const excess=supplyCount(character)-supplyLimit(character)
    if(excess<=0)break
    const moved=await run({kind:'deposit',item:stack.id,amount:Math.min(excess,quantity(stack))})
    if(moved)character=moved.character
  }
  if(character.root==='farmer'&&!character.gear.left&&character.gold>=38){
    const owned=character.bag.find(item=>item.template==='buckler')
    const bought=owned?undefined:await run({kind:'buy',item:'buckler'})
    const backup=owned??bought?.character.bag.find(item=>item.template==='buckler')
    if(bought)ledger.gear+=character.gold-bought.character.gold
    if(backup){
      const equipped=await run({kind:'equip',item:backup.id})
      if(equipped)character=equipped.character
    }
  }
  if(prepMode==='alpha12')character=await spend(character,run,ledger,depth)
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
  if(character.skills.includes(ROOT_TECHNIQUE[character.root])){
    const ranked=await run({kind:'rank',key:ROOT_TECHNIQUE[character.root]})
    if(ranked)character=ranked.character
  }
  if(prepMode==='alpha12'){
    // Spare SP into role stats, always keeping enough for the next unlearned technique.
    const keep=Math.max(0,...skillsFor(character).filter(skill=>!character.skills.includes(skill.id)).map(skill=>skill.sp))
    const order=TRAIN[character.root]
    for(let i=0;character.sp>keep&&i<24;i++){
      const key=order.find((stat,j)=>trainable(character.stats,stat)&&character.stats[stat]<=Math.min(...order.slice(0,j+1).map(s=>character.stats[s])))??order.find(stat=>trainable(character.stats,stat))
      if(!key)break
      const trained=await run({kind:'train',key})
      if(!trained)break
      character=trained.character
      ledger.trained.push(key)
    }
  }
  const final=await db.call('inventory',account.id,depth)
  return { ...final, ledger, spent:initial-final.character.gold, jammed:right.durability===0&&!ledger.repair }
}

const percentile=(values,p)=>{
  if(!values.length)return null
  const sorted=values.slice().sort((a,b)=>a-b)
  return sorted[Math.min(sorted.length-1,Math.floor(p*(sorted.length-1)+.5))]
}

await db.ready
const started_at=Date.now()
try{
  // Solo runs every root on every seed so a root is never tied to a single seed or first biome.
  const chains=seeds.flatMap((seed,batch)=>groups.flatMap((size,cohort)=>size===1?[0,1,2].map(shift=>({seed,batch,cohort,size,shift})):[{seed,batch,cohort,size,shift:0}]))
  for(const {seed,batch,cohort,size,shift} of chains){
    const accounts=[]
    for(let i=0;i<size;i++){
      const {session}=await db.call('signup')
      const draft={name:'Gezgin '+String.fromCharCode(65+i),race,root:roots[(batch+cohort+i+shift)%3],look:DEFAULT_LOOK}
      const {character}=await db.call('create',session,draft)
      accounts.push({session,id:character.id})
    }
    const {world:initial}=await db.call('createWorld',accounts[0].session,{name:'Keşif Zinciri',seed,
      options:dungeonOptions({length:'normal',floors:2,biome:biomes[batch%biomes.length],traps:1,encounters:1,treasure:1,secrets:true})})
    const alpha9Profile=batch%2===0?'guarded':'aggressive'
    for(let attempt=0;attempt<attempts;attempt++){
      const {world}=await db.call('ownedWorld',accounts[0].session,initial.id)
      if(world.depth>=maxDepth)break
      const prepared=[]
      for(const account of accounts)prepared.push(await prepare(account,world.depth))
      const progress={world,complete(){},release(){}}
      const room=new Room(false,true,undefined,true,progress)
      const code=roomName(outcomes.length)
      for(const [i,setup] of prepared.entries())room.add('p-'+i,setup.character.name,setup.character.root,undefined,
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
      assert.equal(room.start('p-0'),undefined)
      const sim=room.simulation, walk=routeWalk(sim.lab.dungeon)
      let revision=await db.call('checkpoint','alpha10-fixture',0,room.checkpoint(code))
      const ctx={afk:process.env.ABYSS_AFK&&size>1?'p-'+(size-1):undefined,walk,indices:new Map(),bags:new Map(),state:new Map(),policy:bot,profile:alpha9Profile,cohesion:true,debug:process.env.ABYSS_DEBUG?(tick,actor,enemies,command,threat)=>{const b=enemies.slice().sort((p,q)=>distance(actor,p)-distance(actor,q))[0];console.log(tick,actor.action,actor.elapsed,Math.round(actor.hp),Math.round(actor.stamina),b.role??b.kind,enemies.length,b.action,b.elapsed,b.cooldown,Math.round(b.hp),'gap',distance(actor,b).toFixed(2),JSON.stringify(command),threat?threat.lands:'')}:undefined}
      const trace=new Trace(room)
      ctx.trace=trace
      const visited=new Set()
      const bosses=sim.actors.filter(actor=>bossRole(actor.role))
      const enemiesAtStart=sim.actors.filter(actor=>actor.kind!=='human').map(actor=>({role:actor.role??actor.kind,hp:actor.maxHp}))
      let lastProgressTick=0, maxAt=0, stall=false, lastPool=Infinity
      for(let tick=0;tick<tickLimit&&room.outcome==='active';tick++){
        if(tick%30===0)for(const id of room.actorIds)bags_refresh(room,ctx,id)
        if(bot==='alpha9')alpha9Commands(room,ctx,sequence++)
        else tacticalCommands(room,ctx,sequence++)
        trace.before()
        room.step()
        trace.after()
        if(process.env.ABYSS_TRACE_POS&&tick%240===0&&tick>2400)console.log(tick,room.actorIds.map(id=>{const a=room.position(id),m=ctx.state.get(id);return id+'@'+a.x.toFixed(1)+','+a.z.toFixed(1)+','+a.y.toFixed(1)+' '+a.action+' hp'+Math.round(a.hp)+' i'+ctx.indices.get(id)+' ign'+(m?.ignore?.size??0)}).join(' | '),'alive',sim.actors.filter(a=>a.kind!=='human'&&a.hp>0).map(a=>(a.role??a.kind)+'@'+a.x.toFixed(1)+','+a.z.toFixed(1)+','+a.y.toFixed(1)+(a.alert?'!':'')).join(' '))
        if(tick%30===0){
          for(const id of room.actorIds){
            const current=roomAt(sim.lab.dungeon,room.position(id))?.id
            if(current!==undefined)visited.add(current)
          }
          const at=Math.max(...ctx.indices.values())
          if(at>maxAt){maxAt=at;lastProgressTick=tick}
          // A long fight is progress too: only route stagnation with no enemy health lost counts as a stall.
          const pool=sim.actors.reduce((n,actor)=>n+(actor.kind!=='human'&&!actor.summon?actor.hp:0),0)
          if(pool<lastPool-.5){lastPool=pool;lastProgressTick=tick}
          if(tick-lastProgressTick>3600){stall=true;break}
        }
        if(tick%360===359&&room.outcome==='active')
          revision=await db.call('checkpoint','alpha10-fixture',revision,room.checkpoint(code))
      }
      const result=room.outcome
      const journal=room.checkpoint(code)
      assert.ok(decodeExpedition(JSON.stringify(journal)))
      if(result!=='active'){
        await db.call('checkpoint','alpha10-fixture',revision,journal)
        await assert.rejects(db.call('checkpoint','alpha10-fixture',revision,journal),'duplicate settlement is rejected')
      }
      const after=(await db.call('ownedWorld',accounts[0].session,initial.id)).world.depth
      assert.equal(after,world.depth+Number(result==='success'))
      const summary=trace.summary()
      const rows=[]
      for(const [i,member] of journal.members.entries()){
        const actor=room.position(member.actor)
        const {character}=await db.call('inventory',member.character,after)
        const computed=result==='active'?0:result==='success'?actor.gold:Math.floor(actor.gold/2)
        assert.equal(character.gold-prepared[i].character.gold,computed,'settled gold follows the approved 100/50 rule')
        const t=summary.players[member.actor]
        rows.push({root:character.root,classId:character.classId,level:levelForXp(character.xp),xp:character.xp,sp:character.sp,earned:actor.gold,retained:computed,
          balance:character.gold,bag:bagCapacity(character.gear),items:character.bag.length,lootByTier:character.bag.filter(item=>!isConsumable(item.template)).map(item=>item.rarity??'ordinary'),
          durability:character.gear.right.durability,dead:actor.hp===0,prep:prepared[i].ledger,spent:prepared[i].spent,jammed:prepared[i].jammed,
          gold:t.gold,pickups:t.pickups,kills:t.kills,damageDealt:t.damageDealt,damageTaken:t.damageTaken,deaths:t.deaths,
          dodges:t.dodges,blocks:t.blocks,parries:t.parries,blocked:t.blocked,parried:t.parried,supplies:t.supplies,
          staminaEmpty:t.staminaEmpty,engagedSeconds:+(t.engagedTicks/60).toFixed(1),maxEngaged:t.maxEngaged,revives:t.revives,revived:t.revived,
          lowestHp:+t.lowestHp.toFixed(2),maxHp:actor.maxHp,stats:character.stats,skills:character.skills.length})
      }
      const step=walk[Math.min(walk.length-1,maxAt)]
      const outcome={seed,size,attempt,depth:world.depth+1,after,biome:sim.lab.dungeon.options.biome,difficulty:sim.lab.dungeon.options.difficulty,
        route:world.depth?attempt%3:0,checksum:sim.lab.dungeon.checksum,
        result:result==='active'?(stall?'bot-stall':'bot-timeout'):result,seconds:+(sim.tick/60).toFixed(1),rooms:visited.size,
        pathProgress:[maxAt,walk.length],stallAt:result==='active'?{kind:step.entity?.kind??(step.room!==undefined?'room':'hall'),
          room:roomAt(sim.lab.dungeon,step.point)?.kind,enemiesAlive:sim.actors.filter(a=>a.kind!=='human'&&a.hp>0).length}:undefined,
        enemies:enemiesAtStart.length,enemyHp:enemiesAtStart.reduce((n,e)=>n+e.hp,0),
        boss:bosses.map(boss=>({role:boss.role,health:boss.hp,max:boss.maxHp,seconds:summary.boss.seconds})),
        stuck:summary.stuck.length,peakEngaged:summary.peakEngaged,players:rows}
      outcomes.push(outcome)
      console.log(seed,size,attempt+1,world.depth+1,outcome.result,outcome.seconds+'s',maxAt+'/'+walk.length,rows.map(r=>r.retained).join('/'),
        rows.flatMap(r=>r.deaths.map(d=>d.cause)).join(',')||'-')
      room.dispose()
      if(result==='active'){
        // An unfinished expedition stays active in the journal (the player would resume it), so the chain ends here.
        await db.call('releaseExpedition','alpha10-fixture',journal.id)
        break
      }
    }
  }
  const aggregate=rows=>{
    const completed=rows.filter(run=>!run.result.startsWith('bot-'))
    const players=completed.flatMap(run=>run.players)
    const retained=players.map(p=>p.retained)
    const causes={}, taken={}
    for(const p of players){
      for(const d of p.deaths)causes[d.cause]=(causes[d.cause]??0)+1
      for(const [k,v] of Object.entries(p.damageTaken))taken[k]=(taken[k]??0)+v
    }
    const total=Object.values(taken).reduce((a,b)=>a+b,0)||1
    const bossTimes=completed.flatMap(run=>run.boss.map(b=>b.seconds)).filter(x=>x!==undefined)
    return {runs:rows.length,completed:completed.length,success:completed.filter(r=>r.result==='success').length,
      failed:completed.filter(r=>r.result==='failed').length,timeouts:rows.length-completed.length,
      stalls:rows.filter(r=>r.result==='bot-stall').length,
      successRate:completed.length?+(completed.filter(r=>r.result==='success').length/completed.length).toFixed(3):null,
      highestDepth:Math.max(0,...rows.map(run=>run.after)),
      retained:{p10:percentile(retained,.1),median:percentile(retained,.5),p90:percentile(retained,.9),zeroShare:retained.length?+(retained.filter(x=>x===0).length/retained.length).toFixed(3):null},
      earnedPerSuccess:percentile(completed.filter(r=>r.result==='success').flatMap(r=>r.players.map(p=>p.earned)),.5),
      deathsPerRun:completed.length?+(players.reduce((n,p)=>n+p.deaths.length,0)/completed.length).toFixed(2):null,
      deathCauses:causes,damageShare:Object.fromEntries(Object.entries(taken).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[k,+(v/total).toFixed(3)])),
      bagUpgrades:completed.flatMap(r=>r.players).filter(p=>p.prep.bagBought).length,
      maxLevel:Math.max(0,...players.map(p=>p.level)),
      bossSeconds:{median:percentile(bossTimes,.5),p10:percentile(bossTimes,.1),p90:percentile(bossTimes,.9),n:bossTimes.length},
      medianRunSeconds:percentile(completed.map(r=>r.seconds),.5)}
  }
  const summary=groups.map(group=>({group,...aggregate(outcomes.filter(run=>run.size===group))}))
  const byRoot=Object.fromEntries(roots.map(root=>{
    const solo=outcomes.filter(run=>run.size===1&&run.players[0].root===root)
    return [root,aggregate(solo)]
  }))
  const output=process.env.ABYSS_TEST_OUTPUT??new URL('../reports/alpha10-routes.json',import.meta.url)
  await writeFile(output,JSON.stringify({
    parameters:{aiSlots:tuning?.BALANCE?.[balance]?.aiSlots??null,ai12:Boolean(tuning?.BALANCE?.[balance]?.aiThreat),seeds,groups,attempts,tickLimit,maxDepth,bot,prep:prepMode,balance,goldRule,xpRule:xpShare,race,afk:Boolean(process.env.ABYSS_AFK),loot:process.env.ABYSS_LOOT??'near',node:process.version,wallSeconds:Math.round((Date.now()-started_at)/1000)},
    method:'Real authoritative Room, portal input, graph-guided movement with telegraph-based defence, SQLite economy and terminal checkpoint. Bot timeout and stall leave the route incomplete and are not deaths.',
    summary,soloByRoot:byRoot,outcomes
  },null,2)+'\n')
  console.log(JSON.stringify(summary.map(s=>({g:s.group,runs:s.runs,ok:s.success,fail:s.failed,to:s.timeouts,depth:s.highestDepth,gold:s.retained,deaths:s.deathCauses}))))
}finally{await db.close();await rm(dir,{recursive:true,force:true})}

function bags_refresh(room,ctx,id){
  const view=room.expeditionView(id)
  if(view)ctx.bags.set(id,view.character.bag)
}

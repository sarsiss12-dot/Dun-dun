// Alpha.10 route bots. Every policy sends only the real input packet a player can send and
// reads only what the client renders (positions, visible wind-up, own HP/stamina/mana and bag).
// There is no free heal, warp, invulnerability or hidden-enemy knowledge.
import { randomUUID } from 'node:crypto'
import { combatRule } from '../dist/server/shared/combat/simulation.js'
import { bossRole, enemyShot } from '../dist/server/shared/combat/enemies.js'
import { party } from '../dist/server/shared/combat/summons.js'
import { clipSegment } from '../dist/server/shared/world/collision.js'
import { support } from '../dist/server/shared/world/ground.js'
import { detour } from '../dist/server/shared/world/avoidance.js'
import { abilityAt } from '../dist/server/shared/rpg/class-abilities.js'
import { DODGE, PARRY } from '../dist/server/shared/combat/rules.js'

export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const flat=(actor,target)=>{
  const gap=distance(actor,target) || 1
  return {x:(target.x-actor.x)/gap,z:(target.z-actor.z)/gap,facingYaw:Math.atan2(target.x-actor.x,target.z-actor.z)}
}

export function routeWalk(dungeon){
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

const stepDone=(sim,actor,step)=>step.entity?(step.entity.kind==='key'?sim.keys.has(step.entity.lock):sim.open.has(step.entity.id)):distance(actor,step.point)<.72

function advanceIndex(sim,actor,walk,index){
  while(index<walk.length-1&&stepDone(sim,actor,walk[index]))index++
  return index
}

// Alpha.9 policy kept verbatim for the "old bot" arm of the A/B. profile is 'guarded' or 'aggressive'.
export function alpha9Commands(room,ctx,tick){
  const {walk,indices,bags,profile}=ctx
  const sim=room.simulation, walls=sim.walls, solids=sim.solids
  let interacting=false
  for(const id of room.actorIds){
    const actor=room.position(id)
    if(!actor||actor.hp<=0)continue
    const index=advanceIndex(sim,actor,walk,indices.get(id)??0)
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
      if(supply&&actor.hp<actor.maxHp*.39&&actor.action==='idle'&&room.expeditionOperation(id,randomUUID(),{kind:'use',item:supply.id})){
        bags.set(id,room.expeditionView(id).character.bag)
        ctx.trace?.use(id,supply.template)
      }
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

const SHOOTERS=new Set(['archer','mage','warlock','high-priest'])
const visibleEnemies=(sim,actor,range)=>sim.actors.filter(target=>!party(target)&&target.hp>0&&Math.abs(actor.y-target.y)<.95&&
  distance(actor,target)<range&&clipSegment({...actor,y:actor.y+.8},{...target,y:target.y+.86},sim.walls,0)===1)

// Incoming attack read from the visible telegraph (wind-up pose, facing and reach).
function incoming(actor,enemies){
  let soonest
  for(const enemy of enemies){
    if(enemy.action!=='enemy')continue
    const rule=combatRule(enemy,'enemy'), left=rule.windup-enemy.elapsed
    const shooter=Boolean(enemyShot(enemy.role,enemy.pattern))
    const facing=Math.abs(Math.atan2(Math.sin(enemy.attackYaw-Math.atan2(actor.x-enemy.x,actor.z-enemy.z)),Math.cos(enemy.attackYaw-Math.atan2(actor.x-enemy.x,actor.z-enemy.z))))
    if(left<-rule.active||left>(shooter?24:14))continue
    if(distance(actor,enemy)>rule.reach+(shooter?.4:.75)||facing>rule.arc+.35)continue
    // Projectiles need travel time; melee strikes land on the first active frame.
    const shot=enemyShot(enemy.role,enemy.pattern), speed=shot==='arrow'?29:shot==='ice'?24:17
    const lands=left+(shooter?Math.round(distance(actor,enemy)/(speed/60)):0)
    if(!soonest||lands<soonest.lands)soonest={enemy,rule,lands,shooter}
  }
  return soonest
}

// Tactical and novice/defensive variants of the new bot. options: {defend, heal, kite, abilities, revive, pace}
export const POLICIES={
  novice:{defend:0,healAt:.25,kite:false,abilities:false,punish:false,loot:'near'},
  guarded:{defend:.7,healAt:.4,kite:false,abilities:true,punish:false,loot:'near'},
  tactical:{defend:1,healAt:.48,kite:true,abilities:true,punish:true,loot:process.env.ABYSS_LOOT??'near'}
}

export function tacticalCommands(room,ctx,tick){
  const {walk,indices,bags,state,policy}=ctx
  const rules=POLICIES[policy]
  const sim=room.simulation, solids=sim.solids
  let interacting=false
  const humans=room.actorIds.map(id=>room.position(id)).filter(Boolean)
  for(const id of room.actorIds){
    const actor=room.position(id)
    if(!actor||actor.hp<=0)continue
    // Leech probe: this member follows the party but never fights, revives or picks anything up.
    if(ctx.afk===id){
      const lead=humans.filter(other=>other!==actor&&other.hp>0).sort((a,b)=>distance(actor,a)-distance(actor,b))[0]
      const gap=lead?distance(actor,lead):0
      const point=lead&&gap>2.5?detour(actor,lead,solids):undefined
      room.input(id,{type:'input',sequence:tick,...(point?{...flat(actor,point),x:flat(actor,point).x*.9,z:flat(actor,point).z*.9,sprint:gap>6}:{x:0,z:0})})
      continue
    }
    const memory=state.get(id)??{pressured:0,retreat:0,stuck:0,last:{x:actor.x,z:actor.z},lastIndex:0,skip:0}
    state.set(id,memory)
    let index=advanceIndex(sim,actor,walk,indices.get(id)??0)
    // Group pace: a member far ahead waits so the party does not split into solo fights.
    indices.set(id,index)
    const step=walk[index]
    // Everything a player could see on screen; engage only close threats or shooters that are attacking,
    // and drop a chase that makes no progress (unreachable across a gap or a closed gate).
    memory.ignore??=new Map()
    const seen=visibleEnemies(sim,actor,14).filter(enemy=>(memory.ignore.get(enemy.id)??0)<tick)
    memory.sawBoss??=new Set()
    for(const enemy of seen)if(bossRole(enemy.role))memory.sawBoss.add(enemy.id)
    // Fight stall breaker: when nothing visible loses health for 10 s, push on along the route.
    const pool=seen.reduce((n,enemy)=>n+enemy.hp,0)
    if(memory.pool===undefined||pool<memory.pool-.5||!seen.length)memory.dealt=tick
    memory.pool=pool
    if(seen.length&&tick-memory.dealt>600){for(const enemy of seen)if(!bossRole(enemy.role))memory.ignore.set(enemy.id,tick+600);memory.dealt=tick}
    const enemies=seen.filter(enemy=>distance(actor,enemy)<8.5||(enemy.alert&&SHOOTERS.has(enemy.role)))
    const near=enemies.filter(enemy=>distance(actor,enemy)<3.2)
    const ally=sim.actors.find(target=>target.kind==='human'&&target.hp===0&&distance(actor,target)<1.34&&Math.abs(actor.y-target.y)<.55)
    const downed=sim.actors.find(target=>target.kind==='human'&&target.hp===0&&distance(actor,target)<9&&Math.abs(actor.y-target.y)<.55)
    let command
    const bag=bags.get(id)??[]
    const healItem=bag.find(item=>item.template==='health')??bag.find(item=>item.template==='bandage')??bag.find(item=>item.template==='regeneration'&&actor.limbs)
    const threat=rules.defend?incoming(actor,enemies):undefined
    // A potion takes 49-75 ticks; drink when nothing close can start a swing, or when desperate.
    const calm=enemies.every(enemy=>distance(actor,enemy)>4.5||['hit','stagger','dead'].includes(enemy.action)||
      (enemy.action==='enemy'&&enemy.elapsed>combatRule(enemy,'enemy').windup+2))
    const safeToHeal=rules.defend?(calm||actor.hp<actor.maxHp*.2)&&(!threat||threat.lands>30):true
    if(healItem&&actor.hp<actor.maxHp*rules.healAt&&(actor.action==='idle'||actor.action==='block')&&safeToHeal){
      if(room.expeditionOperation(id,randomUUID(),{kind:'use',item:healItem.id})){
        bags.set(id,room.expeditionView(id).character.bag)
        ctx.trace?.use(id,healItem.template)
        room.input(id,{type:'input',sequence:tick,x:0,z:0})
        continue
      }
    }
    const mana=bag.find(item=>item.template==='mana')
    if(mana&&actor.maxMana&&actor.mana<actor.maxMana*.2&&actor.rpg?.abilities?.some(Boolean)&&actor.action==='idle'&&!near.length&&
      room.expeditionOperation(id,randomUUID(),{kind:'use',item:mana.id})){
      bags.set(id,room.expeditionView(id).character.bag)
      ctx.trace?.use(id,'mana')
      room.input(id,{type:'input',sequence:tick,x:0,z:0})
      continue
    }
    if(enemies.length){
      // Shooters first when no melee is on top of us; otherwise the closest threat.
      const melee=near.filter(enemy=>!SHOOTERS.has(enemy.role))
      const target=(!melee.length&&enemies.find(enemy=>SHOOTERS.has(enemy.role)&&distance(actor,enemy)<7))||
        (melee.length>1&&rules.punish?melee.slice().sort((a,b)=>a.hp-b.hp)[0]:undefined)||
        enemies.slice().sort((a,b)=>distance(actor,a)-distance(actor,b))[0]
      const gap=distance(actor,target), facing=flat(actor,target)
      if(memory.chase?.id!==target.id)memory.chase={id:target.id,best:gap,since:tick}
      else if(gap<memory.chase.best-.3){memory.chase.best=gap;memory.chase.since=tick}
      else if(tick-memory.chase.since>420&&gap>2.5&&!bossRole(target.role)){memory.ignore.set(target.id,tick+600);memory.chase=undefined}
      const light=combatRule(actor,'light'), reach=actor.rpg?.ranged?6.2:light.reach
      const reserve=rules.defend&&!actor.rpg?.shield?DODGE.cost:0
      const ready=actor.stamina>=light.cost+reserve*.6
      command={...facing,x:0,z:0}
      // Striking first interrupts a telegraphed swing when our blow lands before theirs.
      const interrupt=threat&&!threat.shooter&&threat.enemy===target&&gap<reach*.92&&ready&&actor.action==='idle'&&
        threat.lands>light.windup+2&&!bossRole(target.role)
      // Counter window (drifter evade, block/parry): the next swing is a combo-3 counter, so take it at once.
      const countering=rules.punish&&(actor.counterUntil??0)>tick&&actor.action==='idle'&&actor.stamina>=light.cost
      const short=light.reach<1.4
      // Early wind-up: a guard cannot block while it winds up, and a faster blow lands first and cancels the swing.
      const targetWind=target.action==='enemy'?combatRule(target,'enemy'):undefined
      const early=rules.punish&&targetWind&&!enemyShot(target.role,target.pattern)&&!bossRole(target.role)&&
        targetWind.windup-target.elapsed>light.windup+2&&gap<reach*.92&&actor.action==='idle'&&actor.stamina>=light.cost&&
        (!threat||threat.enemy===target)
      if(countering&&gap<reach*.92&&(!threat||threat.lands>light.windup+1))command.attack='light'
      else if(early)command.attack='light'
      else if(countering&&gap<reach+1.6&&!threat){const pace=flat(actor,target);command.x=pace.x;command.z=pace.z}
      else if(interrupt&&rules.punish)command.attack='light'
      else if(threat&&rules.defend&&(threat.lands<=(actor.rpg?.shield?6:threat.shooter?8:4))&&(threat.lands>=0)&&
         (rules.defend>=1||(tick+id.length)%10<rules.defend*10)){
        const side=(id.charCodeAt(id.length-1)+Math.floor(tick/90))%2?1:-1
        if(actor.rpg?.shield&&actor.body?.leftArm?.state!=='lost')command.block=true
        else if(actor.stamina>=DODGE.cost){
          // Sideways and slightly back, matching how a player reads the telegraph.
          command.dodge=true
          command.x=-facing.x*.45+facing.z*side
          command.z=-facing.z*.45-facing.x*side
        }else if(actor.stamina>=PARRY.cost&&threat.lands>=2&&!threat.shooter)command.parry=true
        else {command.x=-facing.x;command.z=-facing.z}
        memory.pressured++
      }else if(threat&&rules.punish&&threat.lands>0){
        // A swing is coming and ours would land too late: never commit, step out of its reach and wait to punish.
        if(threat.shooter){const side=(id.charCodeAt(id.length-1)+Math.floor(tick/120))%2?1:-1;command.x=facing.x*.4+facing.z*side*.8;command.z=facing.z*.4-facing.x*side*.8}
        // A short weapon holds its ground and dodges through the swing instead of giving up the distance.
        else if(!short){command.x=-facing.x*.9;command.z=-facing.z*.9}
      }else{
        const crowd=melee.filter(enemy=>enemy.alert).length
        // Punish window: the target is staggered, flinching, or in the recovery frames of its own swing.
        const targetRule=target.action==='enemy'?combatRule(target,'enemy'):undefined
        const recovering=targetRule&&target.elapsed>=targetRule.windup+targetRule.active&&
          targetRule.windup+targetRule.active+targetRule.recovery-target.elapsed>light.windup+6
        const opening=['stagger','hit'].includes(target.action)||Boolean(recovering&&rules.punish)
        // Recover stamina with hysteresis: once winded, wait for a full reserve before re-engaging.
        if(actor.stamina<light.cost+4)memory.winded=true
        if(memory.winded&&actor.stamina>=Math.min(actor.maxStamina??100,light.cost*2+reserve))memory.winded=false
        const winded=rules.kite&&memory.winded&&!opening
        const ability=rules.abilities?pickAbility(actor,target,gap,humans,tick):undefined
        if(ability&&!winded){command.technique=ability}
        else if(rules.kite&&crowd>=2&&!opening&&(memory.crowdTicks=(memory.crowdTicks??0)+1)%400<120){
          const back=walk[Math.max(0,index-2)].point
          const away=distance(actor,back)>1.2?flat(actor,back):{x:-facing.x,z:-facing.z}
          command.x=away.x*.8;command.z=away.z*.8
          memory.retreat++
        }else if(winded){
          if(gap<reach+1.5){command.x=-facing.x*.7;command.z=-facing.z*.7}
          memory.retreat++
        }else if(gap>reach*.88){
          const goal=detour(actor,target,solids)
          const pace=flat(actor,goal)
          command.x=pace.x*.85;command.z=pace.z*.85
        }else if(ready||!rules.kite){
          command.attack=rules.punish&&(opening||target.action==='block')&&actor.stamina>combatRule(actor,'heavy').cost+reserve*.5?'heavy':'light'
        }
      }
    }else{
      const drop=pickDrop(sim,actor,humans,rules.loot)
      const revive=downed&&(actor.mana??0)>=20?downed:undefined
      // Group cohesion: wait for teammates who fall far behind.
      // Only the member furthest along the route waits, and never longer than 5 s at a time.
      const leading=room.actorIds.every(other=>other===id||(indices.get(other)??0)<index||((indices.get(other)??0)===index&&other>id))
      const behind=humans.filter(other=>other!==actor&&other.hp>0&&distance(actor,other)>9).length
      memory.waited=behind&&leading?(memory.waited??0)+1:0
      const leaderWait=behind&&leading&&ctx.cohesion&&index>0&&humans.length>1&&memory.waited%600<300
      // The exit refuses while a boss lives; a player walks back to the boss they saw.
      const boss=step.entity?.kind==='exit'&&sim.actors.find(other=>bossRole(other.role)&&other.hp>0&&memory.sawBoss?.has(other.id))
      const goal=revive??drop??(boss&&distance(actor,step.point)<3?boss:step.point)
      const gap=distance(actor,goal)
      const interact=Boolean(!interacting&&(ally||(drop?gap<1.32:!revive&&step.entity&&gap<1.32&&Math.abs((step.entity.y??0)-actor.y)<.69)))
      if(interact)interacting=true
      const canStand=(x,z)=>support(sim.lab.dungeon.ground,x,z,actor.y+.32)!==undefined
      const target=gap<1.45||!canStand(goal.x,goal.z)?goal:detour(actor,goal,solids)
      command={...flat(actor,target),interact,sprint:gap>4.1&&actor.stamina>45}
      if(interact||gap<.45||(leaderWait&&!drop&&!revive)){command.x=0;command.z=0}
      // Navigation stuck handling: if no movement for 4 s outside combat, sidestep around the blocker.
      const moved=distance(actor,memory.last)
      if(tick%60===0){
        memory.stuck=moved<.25&&!interact&&!leaderWait&&gap>1?memory.stuck+1:0
        memory.last={x:actor.x,z:actor.z}
        if(memory.stuck>=4){
          ctx.trace?.stuck(id,index);memory.skip=50
          memory.stuckAt=memory.stuckAt===index?index:index
          memory.repeats=(memory.lastStuck===index?(memory.repeats??0)+1:0);memory.lastStuck=index
          if(memory.repeats>=2&&index<walk.length-1&&!walk[index].entity){indices.set(id,index+1);memory.repeats=0}
          memory.ignore.clear()
        }
      }
      if(memory.skip>0){
        memory.skip--
        const side=flat(actor,goal)
        command.x=side.z;command.z=-side.x
      }
    }
    if(ctx.debug&&tick%6===0&&enemies.length)ctx.debug(tick,actor,enemies,command,threat)
    room.input(id,{type:'input',sequence:tick,...command})
  }
}

function pickDrop(sim,actor,humans,mode){
  return sim.drops.filter(drop=>Math.abs((drop.y??0)-actor.y)<.62&&distance(actor,drop)<(mode==='fair'?5:2.7)&&
    (!drop.item||(actor.bagSpace??0)>0)&&clipSegment({...actor,y:actor.y+.5},{...drop,y:(drop.y??0)+.5},sim.walls,0)===1)
    // "fair" models a party that lets the member with the least gold take visible coins (players can see each other's gold).
    .filter(drop=>mode!=='fair'||drop.item||!humans.some(other=>other!==actor&&other.hp>0&&other.gold<actor.gold-6&&distance(other,drop)<6))
    .sort((a,b)=>distance(actor,a)-distance(actor,b))[0]
}

function pickAbility(actor,target,gap,humans,tick){
  const rpg=actor.rpg
  if(!rpg||actor.action!=='idle')return
  if(rpg.technique&&rpg.classCooldown===0&&gap<2.45&&actor.stamina>30)return 'class'
  for(const [slot,technique] of [[0,'primary'],[1,'secondary']]){
    const id=rpg.abilities?.[slot]
    const ability=id&&abilityAt(id)
    if(!ability||(rpg.abilityReady?.[id]??0)>tick)continue
    if((ability.mana??0)>(actor.mana??0)||(ability.stamina??0)+12>actor.stamina)continue
    if(ability.kind==='heal'||ability.kind==='protect'){
      if(humans.some(ally=>ally.hp>0&&ally.hp<ally.maxHp*.6&&distance(actor,ally)<Math.max(3,ability.reach)))return technique
      continue
    }
    if(ability.kind==='self'||ability.kind==='summon'||ability.kind==='support'){if(gap<4)return technique;continue}
    if(ability.counter||ability.shield&&!rpg.shield)continue
    if(gap<=Math.max(1.2,ability.reach)*.92)return technique
  }
}

// Per-run event trace. Damage is the real HP delta of each tick, attributed to that tick's hit events.
export class Trace {
  constructor(room){
    this.room=room
    this.players=new Map()
    this.firstBossHit=undefined
    this.bossDeath=undefined
    this.stuckEvents=[]
    this.peakEngaged=0
    for(const id of room.actorIds){
      this.players.set(id,{damageTaken:{},damageDealt:0,kills:0,deaths:[],dodges:0,blocks:0,parries:0,blocked:0,parried:0,
        supplies:{},gold:{enemy:0,chest:0,other:0},pickups:0,staminaEmpty:0,engagedTicks:0,maxEngaged:0,revived:0,revives:0,lowestHp:1})
    }
  }
  use(id,template){const p=this.players.get(id);if(p)p.supplies[template]=(p.supplies[template]??0)+1}
  stuck(id,index){this.stuckEvents.push({id,index,tick:this.room.simulation.tick})}
  before(){
    const sim=this.room.simulation
    this.hp=new Map(sim.actors.map(actor=>[actor.id,actor.hp]))
    this.actions=new Map(sim.actors.map(actor=>[actor.id,actor.action]))
  }
  after(){
    const sim=this.room.simulation
    const roleOf=id=>{const a=sim.actors.find(actor=>actor.id===id);return a?(a.kind==='human'?'player':a.summon?'summon':a.role??a.kind):'unknown'}
    const hits=new Map()
    for(const event of sim.events){
      if((event.type==='blood'||event.type==='bone')&&event.target)hits.set(event.target,event.source)
      const p=event.source&&this.players.get(event.source)
      if(p&&event.type==='loot'){
        p.pickups++
        const bucket=event.lootId<0?'enemy':event.lootId>=1000&&event.lootId<2000?'chest':'other'
        p.gold[bucket]+=event.amount??0
      }
      if(event.type==='block'&&this.players.get(event.target))this.players.get(event.target).blocked++
      if(event.type==='parry'&&this.players.get(event.target))this.players.get(event.target).parried++
      if(event.type==='death'&&this.players.get(event.source))this.players.get(event.source).kills++
      if(event.type==='revive'&&this.players.get(event.source))this.players.get(event.source).revives++
      if(event.type==='revive'&&this.players.get(event.target))this.players.get(event.target).revived++
    }
    for(const actor of sim.actors){
      const prior=this.hp.get(actor.id)
      if(prior===undefined)continue
      if(bossRole(actor.role)&&actor.hp<prior&&this.firstBossHit===undefined)this.firstBossHit=sim.tick
      if(bossRole(actor.role)&&prior>0&&actor.hp<=0)this.bossDeath=sim.tick
      const source=hits.get(actor.id)
      if(actor.kind!=='human'&&actor.hp<prior&&this.players.get(source))this.players.get(source).damageDealt+=prior-actor.hp
      const p=this.players.get(actor.id)
      if(!p)continue
      const action=this.actions.get(actor.id)
      if(actor.action!==action){
        if(actor.action==='dodge')p.dodges++
        if(actor.action==='block')p.blocks++
        if(actor.action==='parry')p.parries++
      }
      if(actor.stamina<8)p.staminaEmpty++
      const engaged=sim.actors.filter(enemy=>!party(enemy)&&enemy.hp>0&&enemy.alert&&distance(enemy,actor)<3.5&&Math.abs(enemy.y-actor.y)<.9).length
      if(engaged){p.engagedTicks++;p.maxEngaged=Math.max(p.maxEngaged,engaged)}
      this.peakEngaged=Math.max(this.peakEngaged,engaged)
      if(actor.hp<prior){
        const cause=source?roleOf(source):hits.has(actor.id)?'trap':'status'
        p.damageTaken[cause]=(p.damageTaken[cause]??0)+prior-actor.hp
        p.lastCause=cause
        p.lowestHp=Math.min(p.lowestHp,actor.hp/actor.maxHp)
        if(actor.hp<=0&&prior>0){
          const nearby=sim.actors.filter(enemy=>!party(enemy)&&enemy.hp>0&&distance(enemy,actor)<4&&Math.abs(enemy.y-actor.y)<.9)
          p.deaths.push({tick:sim.tick,cause,action,stamina:Math.round(actor.stamina),nearby:nearby.map(enemy=>enemy.role??enemy.kind),
            room:this.roomOf?.(actor)})
        }
      }
    }
  }
  summary(){
    const players={}
    for(const [id,p] of this.players)players[id]={...p,lastCause:undefined}
    return {players,boss:{firstHit:this.firstBossHit,death:this.bossDeath,seconds:this.bossDeath&&this.firstBossHit?(this.bossDeath-this.firstBossHit)/60:undefined},
      stuck:this.stuckEvents,peakEngaged:this.peakEngaged}
  }
}

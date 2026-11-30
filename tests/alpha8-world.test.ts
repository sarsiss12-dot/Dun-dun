import test from 'node:test'
import assert from 'node:assert/strict'
import { compoundDetour } from '../shared/world/avoidance.js'
import { clipSegment } from '../shared/world/collision.js'
import { Simulation } from '../shared/combat/simulation.js'
import { party } from '../shared/combat/summons.js'
import { dungeonLab, generateDungeon, validateDungeon } from '../shared/world/dungeon.js'
import { BIOMES } from '../shared/world/dungeon-options.js'
import { generateLab } from '../shared/world/lab.js'
import { ITEMS, storeStack } from '../shared/rpg/items.js'

const wait=(sim:Simulation,ticks:number)=>{for(let i=0;i<ticks;i++)sim.step(new Map())}
test('bounded navigation returns reachable first waypoint for connected compound walls',()=>{
  const from={x:0,y:0,z:0}, goal={x:0,z:5}
  const walls=[{x:.1,z:2,width:2.2,depth:.6,height:3},{x:-1.18,z:3.1,width:.55,depth:2.5,height:3}]
  const next=compoundDetour(from,goal,walls,()=>true)!
  assert.ok(next)
  assert.notDeepEqual(next,goal)
  assert.equal(clipSegment({...from,y:.64},{...next,y:.64},walls,.34),1)
  assert.equal(compoundDetour(from,goal,walls,()=>false),undefined)
})

test('Rot King spawns bounded hostile minions on phase two and the checkpoint restores them',()=>{
  const lab=dungeonLab(31,{length:'normal',biome:'rot',floors:2})
  const sim=new Simulation(undefined,true,true,lab,true)
  const king=sim.actors.find(actor=>actor.role==='rot-king')!
  sim.addPlayer('hero')
  king.hp=Math.floor(king.maxHp*.48)
  wait(sim,1)
  assert.equal(king.phase,2)
  const children=sim.actors.filter(actor=>actor.summon?.owner===king.id)
  assert.equal(children.length,2)
  assert.ok(children.every(child=>!party(child)&&child.role==='rotter'&&Math.abs(child.y-king.y)<.35))
  assert.ok(sim.events.some(event=>event.type==='boss-phase'))
  const saved=sim.checkpoint(), recovery=new Simulation(undefined,true,true,lab,true)
  recovery.addPlayer('hero')
  assert.ok(recovery.restore(saved))
  assert.deepEqual(recovery.checkpoint(),saved)
  wait(sim,60)
  assert.equal(sim.actors.filter(actor=>actor.summon?.owner===king.id).length,2)
  king.hp=0;king.action='dead';wait(sim,1)
  assert.equal(sim.actors.filter(actor=>actor.summon).length,0)
  assert.equal(sim.drops.length,0)
})

test('world pickup merges a partial compatible stack at capacity and denies a second claim',()=>{
  const sim=new Simulation(undefined,false,false,{...generateLab(9),solids:[],props:[]})
  const a=sim.addPlayer('a',{x:0,z:0}),b=sim.addPlayer('b',{x:1,z:0})
  const first=[{id:'bundle-a',template:'arrow',durability:100,quantity:21}] as Parameters<typeof storeStack>[0]
  const second=[{id:'bundle-b',template:'arrow',durability:100,quantity:22}] as Parameters<typeof storeStack>[0]
  const item={id:'ground-arrows',template:'arrow' as keyof typeof ITEMS,durability:100,quantity:4}
  sim.drops.push({id:99,x:.5,z:0,amount:0,item:item.template,instance:item})
  sim.step(new Map([[b.id,{x:0,z:0,interact:true}],[a.id,{x:0,z:0,interact:true}]]),(actor,drop)=>
    storeStack(actor===a?first:second,drop.instance!,1))
  assert.equal(sim.drops.length,0)
  assert.equal(first[0].id,'bundle-a')
  assert.equal(first[0].quantity,25)
  assert.equal(second[0].quantity,22)
  assert.equal(sim.events.filter(event=>event.type==='item').length,1)
})

for(const floors of [1,2] as const)test('4,000 validated deterministic graphs across six biomes, floors '+floors,()=>{
  const biomes=BIOMES
  for(let seed=0;seed<4000;seed++){
    const length=(['short','normal','long'] as const)[seed%3]
    const options={length,floors,biome:biomes[seed%biomes.length]}
    const dungeon=generateDungeon(seed,options)
    assert.deepEqual(validateDungeon(dungeon),[],JSON.stringify({seed,options}))
    if(seed%125===0)assert.equal(generateDungeon(seed,options).checksum,dungeon.checksum)
  }
})

test('v6 uses six layout motifs and a safe scarlet bridge while the v5 journal checksum is unchanged',()=>{
  const seed=31, options={floors:2,length:'normal',biome:'rot'} as const
  assert.equal(generateDungeon(seed,options,5).checksum,'bbb18e4a')
  const generated=BIOMES.map(biome=>generateDungeon(seed,{...options,biome}))
  assert.ok(new Set(generated.map(d=>JSON.stringify(d.cells.map(cell=>[cell.x,cell.z])))).size>=5)
  const scarlet=generated.find(d=>d.options.biome==='scarlet')!, which=scarlet.links.findIndex(link=>link.bridge)
  assert.ok(which>=0)
  const bridge=scarlet.corridors[which], floor=scarlet.ground[scarlet.cells.length+which]
  assert.equal(floor.y,0)
  assert.ok(scarlet.walls.some(solid=>solid.height===.92&&Math.hypot(solid.x-bridge.x,solid.z-bridge.z)<2))
  assert.ok(validateDungeon(scarlet).length===0)
})

test('the High Priest finds a grounded retreat while keeping its phase locked',()=>{
  const lab=dungeonLab(91,{length:'normal',biome:'ritual',floors:2})
  const sim=new Simulation(undefined,true,false,lab)
  const priest=sim.actors.find(actor=>actor.role==='high-priest')!
  const before={x:priest.x,y:priest.y,z:priest.z}
  const player=sim.addPlayer('hero',{x:priest.x,z:priest.z+2.8,y:priest.y})
  priest.yaw=0;priest.cooldown=150;priest.hp=Math.floor(priest.maxHp*.44)
  wait(sim,12)
  assert.equal(priest.phase,2)
  assert.ok(priest.phaseActionAt!>sim.tick)
  assert.ok(Math.hypot(priest.x-before.x,priest.z-before.z)>1.0)
  assert.equal(priest.y,before.y)
  assert.ok(Math.hypot(priest.x-player.x,priest.z-player.z)>2.8)
})

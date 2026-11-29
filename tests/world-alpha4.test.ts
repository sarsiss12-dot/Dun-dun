import { DungeonNavigation } from '../shared/world/navigation.js'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Simulation } from '../shared/combat/simulation.js'
import { enemyRule } from '../shared/combat/enemies.js'
import { dungeonLab } from '../shared/world/dungeon.js'
import { support } from '../shared/world/ground.js'
import { clipSegment } from '../shared/world/collision.js'
import { Room } from '../server/sessions/room.js'
import { MemoryCharacters } from '../server/persistence/characters.js'

test('raised route traverses physical stairs and returns at the lower height', () => {
  const lab = dungeonLab(31,{floors:2})
  const sim = new Simulation(undefined,false,false,lab)
  const dungeon = lab.dungeon!
  const ramp = dungeon.ground.find(floor => floor.sx || floor.sz)!
  assert.ok(ramp)
  assert.equal(ramp.steps,8)
  assert.ok(dungeon.stairs.length >= 8)
  for (const e of dungeon.entities) sim.open.add(e.id)
  const x = Math.sign(ramp.sx ?? 0), z = Math.sign(ramp.sz ?? 0)
  const distance = 1.43
  const p = sim.addPlayer('player',{x:ramp.x-x*distance,z:ramp.z-z*distance})
  assert.equal(p.y,0)
  for (let t=0;t<71;t++) sim.step(new Map([[p.id,{x,z}]]))
  assert.ok(Math.abs(p.y-1.1) < .01)
  assert.equal(support(dungeon.ground,p.x,p.z),p.y)
  assert.ok(clipSegment({x:p.x,z:p.z,y:p.y+1.66},{x:p.x,z:p.z,y:p.y+8},sim.cameraSolids) < 1)
  for (let t=0;t<71;t++) sim.step(new Map([[p.id,{x:-x,z:-z}]]))
  assert.equal(p.y,0)
})
test('weak wall has collision, ignores interaction and opens from a heavy sweep', () => {
  const lab = dungeonLab(31)
  const sim = new Simulation(undefined,false,false,lab)
  const wall = lab.dungeon!.entities.find(e => e.kind === 'secretWall')!
  const byX = wall.solid!.width < .5
  const p = sim.addPlayer('p',{ x:wall.x+(byX?1.09:0), z:wall.z+(byX?0:1.09) })
  assert.ok(sim.walls.includes(wall.solid!))
  sim.step(new Map([[p.id,{x:0,z:0,interact:true}]]))
  assert.equal(sim.open.has(wall.id),false)
  sim.step(new Map([[p.id,{x:0,z:0,attack:'heavy',facingYaw:byX?-Math.PI/2:Math.PI}]]))
  for (let i=0;i<48;i++) sim.step(new Map())
  assert.ok(sim.open.has(wall.id))
  assert.ok(!sim.walls.includes(wall.solid!))
})
test('boss has three patterns, gates exit, and the authoritative party result is applied once', () => {
  const lab = dungeonLab(31,{ length:'normal', biome:'ritual' },4)
  const room = new Room(true,true,lab)
  room.add('p')
  const dungeon = lab.dungeon!, exit = dungeon.entities.find(e => e.kind === 'exit')!
  const p = room.simulation.actors.find(a => a.id === 'p')!
  const boss = room.simulation.actors.find(a => a.role === 'boss')!
  assert.ok(new Set([0,1,2].map(i => enemyRule('boss',i).windup)).size === 3)
  p.x=exit.x; p.z=exit.z+.42; p.y=exit.y ?? 0
  const interact = (sequence: number) => room.input('p',{ type:'input',sequence,x:0,z:0,interact:true })
  interact(1); room.step()
  assert.equal(room.snapshot('R').result,'active')
  boss.hp=0
  interact(2); room.step()
  assert.equal(room.snapshot('R').result,'success')
  assert.equal(room.snapshot('R').members[0].xp,90)
  room.step()
  assert.equal(room.snapshot('R').members[0].xp,90)
})
test('online character repository enforces ownership and one session lock', () => {
  const r = new MemoryCharacters()
  r.put({id:'character',ownerId:'player',xp:10})
  assert.equal(r.acquire('character','other','other-session'),false)
  assert.equal(r.acquire('character','player','first'),true)
  r.release('character','other-session')
  assert.equal(r.acquire('character','player','second'),false)
  r.release('character','first')
  assert.equal(r.acquire('character','player','second'),true)
})

test('safe disarm is shared by all actors and prevents the next trap strike', () => {
  const lab = dungeonLab(31,{ traps:2 })
  const sim = new Simulation(undefined,false,false,lab)
  const trap = lab.dungeon!.entities.find(entity => entity.kind === 'trap')!
  const player = sim.addPlayer('disarmer',{x:trap.x,z:trap.z+1.0})
  const witness = sim.addPlayer('witness',{x:trap.x,z:trap.z})
  const initial = witness.hp
  sim.step(new Map([[player.id,{x:0,z:0,interact:true}]]))
  assert.ok(sim.open.has(trap.id))
  assert.ok(sim.events.some(event=>event.type === 'disarm'))
  for(let i=0;i<400;i++) sim.step(new Map())
  assert.equal(witness.hp,initial)
})

test('shared Abyss disables combat, gates portal by distance, and resets ready when a new route is proposed', () => {
  const room = new Room(false,true,dungeonLab(31),true)
  room.add('host')
  room.add('friend')
  const spawn = room.simulation.actors[0]
  assert.equal(room.stage,'camp')
  room.input('host',{type:'input', sequence:1,epoch:0,x:0,z:.3,attack:'heavy',interact:true})
  room.step()
  assert.equal(spawn.action,'idle')
  room.ready('host',true)
  room.ready('friend',true)
  assert.equal(room.start('host'),'ready')
  spawn.x = 0
  spawn.z = -9.9
  assert.equal(room.start('friend'),'host')
  assert.equal(room.start('host'),undefined)
  assert.equal(room.start('host',true),'ready')
  room.simulation.escaped.add('host')
  room.step()
  assert.equal(room.returnCamp('friend'),'host')
  assert.equal(room.returnCamp('host'),undefined)
  const after = room.snapshot('TEST')
  assert.equal(after.stage,'camp')
  assert.equal(after.camp?.depth,1)
  assert.equal(after.camp?.options.length,3)
  room.ready('host',true)
  room.ready('friend',true)
  assert.equal(room.chooseRoute('host',2),undefined)
  assert.ok(room.snapshot('TEST').members.every(member=>!member.ready))
})

test('room waypoint is absent behind a closed gate and points at the same passage when opened', () => {
  const dungeon = dungeonLab(31).dungeon!
  const gate = dungeon.entities.find(entity => entity.kind === 'door')!
  const index = gate.id - 100
  const link = dungeon.links[index]
  const { from, to } = link
  const passage = dungeon.corridors[index]
  const path = new DungeonNavigation({ ...dungeon,
    links:[link], corridors:[passage], entities:[{...gate,id:100}] })
  assert.equal(path.waypoint(dungeon.cells[from],dungeon.cells[to],new Set()),undefined)
  assert.equal(path.waypoint(dungeon.cells[from],dungeon.cells[to],new Set([100])),passage)
})

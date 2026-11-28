import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Simulation } from '../shared/combat/simulation.js'
import { enemyRule } from '../shared/combat/enemies.js'
import { dungeonLab } from '../shared/world/dungeon.js'
import { support } from '../shared/world/ground.js'
import { clipSegment } from '../shared/world/collision.js'
import { Room } from '../server/sessions/room.js'
import { MemoryCharacters } from '../server/persistence/characters.js'

test('raised route traverses a physical ramp and returns at the lower height', () => {
  const lab = dungeonLab(31,{floors:2})
  const sim = new Simulation(undefined,false,false,lab)
  const dungeon = lab.dungeon!
  const ramp = dungeon.ground.find(floor => floor.sx || floor.sz)!
  assert.ok(ramp)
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
  const lab = dungeonLab(31,{ length:'normal', biome:'ritual' })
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

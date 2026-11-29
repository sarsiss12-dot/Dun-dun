import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dungeonLab, generateDungeon, validateDungeon, roomAt } from '../shared/world/dungeon.js'
import { Simulation } from '../shared/combat/simulation.js'
import { clipSegment } from '../shared/world/collision.js'

test('4000 seeds have stable topology, reachable exit, and spawn points outside walls', () => {
  const checksums = new Set<string>()
  for (let seed = 0; seed < 4000; seed++) {
    const world = generateDungeon(seed)
    assert.deepEqual(validateDungeon(world), [], 'seed ' + seed)
    assert.equal(world.checksum, generateDungeon(seed).checksum)
    for (const spawn of [...world.props, ...world.enemies]) assert.ok(!world.walls.some(wall =>
      Math.abs(spawn.x - wall.x) < wall.width / 2 && Math.abs(spawn.z - wall.z) < wall.depth / 2), 'seed ' + seed)
    checksums.add(world.checksum)
  }
  assert.equal(checksums.size, 4000)
})
test('locked door blocks camera, key unlocks, shared chest emits a single drop', () => {
  const lab = dungeonLab(99)
  const sim = new Simulation(lab.seed, false, true, lab)
  const door = lab.dungeon!.entities.find(entity => entity.kind === 'door' && entity.lock)!
  const key = lab.dungeon!.entities.find(entity => entity.kind === 'key')!
  const chest = lab.dungeon!.entities.find(entity => entity.kind === 'chest')!
  const player = sim.addPlayer('a', { x: door.x + (door.solid!.width < 1 ? .9 : 0), z: door.z + (door.solid!.depth < 1 ? .9 : 0) })
  const peer = sim.addPlayer('b')
  const activate = new Map([[player.id, { x: 0, z: 0, interact: true }]])
  const shutter = () => clipSegment({ ...player, y: 1.6 }, { ...door, y: 1.6 }, sim.cameraSolids)
  assert.ok(shutter() < 1)
  sim.step(activate)
  assert.equal(sim.open.has(door.id), false)
  player.x = key.x; player.z = key.z + .6
  sim.step(activate)
  assert.ok(sim.keys.has(1))
  player.x = door.x + (door.solid!.width < 1 ? .9 : 0); player.z = door.z + (door.solid!.depth < 1 ? .9 : 0)
  sim.step(activate)
  assert.equal(shutter(), 1)
  player.x = chest.x; player.z = chest.z + .65
  sim.step(activate)
  assert.equal(sim.drops.length, 1)
  peer.x = chest.x; peer.z = chest.z - .65
  sim.step(new Map([[player.id, { x: 0, z: 0, interact: true }], [peer.id, { x: 0, z: 0, interact: true }]]))
  assert.equal(sim.drops.length, 0)
  assert.equal(player.gold + peer.gold, 21)
})
test('an active spike pulse is authoritative and changes player health once', () => {
  const lab = dungeonLab(874)
  const trap = lab.dungeon!.entities.find(entity => entity.kind === 'trap')!
  const sim = new Simulation(lab.seed, false, false, lab)
  const player = sim.addPlayer('p', trap)
  for (let i = 0; i < 150; i++) sim.step(new Map())
  assert.equal(player.hp, player.maxHp - 23)
})

test('two-level rooms share XZ while preserving floor collision, stairs and cross-floor isolation', () => {
  const lab=dungeonLab(31,{floors:2,length:'normal'})
  const dungeon=lab.dungeon!
  const stair=dungeon.ground.find(g=>g.steps===27)!
  const sim=new Simulation(undefined,false,false,lab)
  assert.ok(stair)
  assert.deepEqual(validateDungeon(dungeon),[])
  const lower=sim.addPlayer('lower',{x:0,z:0})
  assert.equal(lower.y,0)
  assert.equal(roomAt(dungeon,lower)?.floor,0)
  const upper=sim.addPlayer('upper',{x:0,z:0,y:5.4})
  assert.equal(upper.y,5.4)
  assert.equal(roomAt(dungeon,upper)?.floor,1)
  assert.ok(clipSegment({x:0,y:1.65,z:0},{x:0,y:6.9,z:0},sim.cameraSolids,.16)<1)
  for(let i=0;i<52;i++)sim.step(new Map([[lower.id,{x:.75,z:0}]]))
  assert.ok(lower.x>.9)
  assert.equal(lower.y,0)
  const climber=sim.addPlayer('climber',{x:-19.7,z:0})
  assert.equal(climber.y,0)
  for(let i=0;i<350;i++)sim.step(new Map([[climber.id,{x:1,z:0}]]))
  assert.ok(climber.x>-4.8)
  assert.equal(climber.y,5.4)
  for(let i=0;i<350;i++)sim.step(new Map([[climber.id,{x:-1,z:0}]]))
  assert.ok(climber.x<-18.8)
  assert.ok(climber.y<.41)
})

test('version 3 keeps Alpha.5 graph checksums, version 5 generates 4000 stacked maps across six biomes',()=>{
  assert.equal(generateDungeon(31,{floors:2,length:'normal',biome:'rot'},3).checksum,'23a3bcda')
  assert.equal(generateDungeon(99,{},3).checksum,'65998fbd')
  assert.equal(generateDungeon(874,{floors:2},3).checksum,'bc55dd3d')
  assert.equal(generateDungeon(31,{floors:2,length:'normal',biome:'rot'},4).checksum,'a4d25239')
  assert.equal(generateDungeon(99,{},4).checksum,'7d268fac')
  assert.equal(generateDungeon(874,{floors:2},4).checksum,'3c6710f1')
  const biomes=['ash','rot','ritual','frost','mine','scarlet'] as const,lengths=['short','normal','long'] as const
  for(let seed=0;seed<4000;seed++){
    const d=generateDungeon(seed,{floors:2,length:lengths[seed%3],biome:biomes[Math.floor(seed/3)%biomes.length]})
    assert.deepEqual(validateDungeon(d),[],'seed '+seed)
    assert.ok(d.cells.some(cell=>cell.x===0&&cell.z===0&&cell.floor===1),'annex '+seed)
    assert.equal(d.ground.filter(surface=>surface.steps===27).length,1,'stair '+seed)
  }
})

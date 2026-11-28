import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CLASSES, canAdvance } from '../shared/rpg/classes.js'
import { RACE_IDS, DEFAULT_LOOK } from '../shared/rpg/races.js'
import { blankSave, newCharacter, decodeSave, readArchive, settle, transferStash, validName } from '../shared/rpg/save.js'
import { dungeonOptions } from '../shared/world/dungeon-options.js'
import { BAG_CAPACITY, equipItem, unequipItem, type Item } from '../shared/rpg/items.js'
import { statsFor, levelForXp, xpForLevel } from '../shared/rpg/progression.js'
import { generateDungeon, validateDungeon } from '../shared/world/dungeon.js'

const make = () => newCharacter('character-a', 'profile-a', 'Şule', 'elf', 'farmer', DEFAULT_LOOK, 0)
test('all six races can enter all roots and the 66 class nodes enforce parent and tier', () => {
  assert.equal(RACE_IDS.length, 6)
  assert.deepEqual([1,5,15,30].map(level => CLASSES.filter(n => n.level === level).length), [3,9,18,36])
  assert.equal(new Set(CLASSES.map(node => node.id)).size, 66)
  for (const node of CLASSES.filter(node => node.parent)) {
    assert.equal(canAdvance(node.parent!,node.id,node.level - 1), false)
    assert.equal(canAdvance(node.parent!,node.id,node.level), true)
    assert.equal(canAdvance(node.id,node.id,100), false)
  }
  for (const race of RACE_IDS) for (const root of ['farmer','drifter','student'] as const) {
    const c = newCharacter('a','b','Alp',race,root,DEFAULT_LOOK)
    assert.equal(c.classId, root)
  }
})
test('save migration validates names, slots, scope, duplicate instances and world separation', () => {
  assert.ok(validName('Şule'))
  assert.equal(validName('<img src=1>'), false)
  assert.equal(validName('  '), false)
  const save = blankSave('profile-a')
  const c = make()
  c.bag.push(c.gear.right!)
  save.slots[0] = c
  save.worlds.push({ v:1, id:'world-a', name:'Kül Kapısı', seed:12, generator:2, options:dungeonOptions({}), depth:0, wins:0 })
  const decoded = decodeSave({ ...save, v:0 })!
  assert.equal(decoded.v,2)
  assert.deepEqual(decoded.slots[0]?.bag,[])
  assert.equal(decoded.worlds[0].id,'world-a')
  assert.equal(decodeSave({ ...save, slots: [...save.slots,make()] }),undefined)
  assert.equal(readArchive('{'),undefined)
  assert.equal(readArchive('x'.repeat(192001)),undefined)
  assert.equal(decodeSave({ ...save,slots:[{ ...c,profileId:'stranger' }] })?.slots[0],null)
})
test('earned gold settlement is idempotent, dimensions of character and world are separate', () => {
  const save = blankSave('profile-a')
  const c = make()
  c.gold = 90
  save.slots[0] = c
  save.worlds.push({ v:1,id:'world-a',name:'Kül',seed:3,generator:2,options:dungeonOptions({}),depth:0,wins:0 })
  const result = { id:'run-1', character:c.id, world:'world-a', won:false, xp:100, gold:41, seconds:30, loot:[] }
  assert.equal(settle(save,result),true)
  assert.equal(settle(save,result),false)
  assert.equal(c.gold,110)
  assert.equal(c.sp,2)
  assert.equal(c.xp,xpForLevel(2))
  assert.equal(levelForXp(c.xp),2)
  assert.equal(save.worlds[0].depth,0)
  assert.equal(settle(save,{ ...result,id:'run-2',won:true }),true)
  assert.equal(c.gold,151)
  assert.equal(save.worlds[0].depth,1)
})
test('equipment swaps preserve instance IDs, carry slots and racial derived stats', () => {
  const c = make()
  const sword = { id:'old-1',template:'sword',durability:70 } as const
  const fill = Array.from({ length:BAG_CAPACITY-1 },(_,i): Item => ({ id:'cloth-'+i,template:'bandage',durability:100 }))
  c.bag.push(sword,...fill)
  assert.equal(unequipItem(c.gear,c.bag,'right'),false)
  assert.equal(equipItem(c.gear,c.bag,sword.id),true)
  assert.equal(c.gear.right?.id,sword.id)
  assert.equal(c.bag.length,BAG_CAPACITY)
  assert.ok(c.bag.some(item => item.id === c.id+':weapon'))
  assert.ok(statsFor(c.stats,'elf',c.gear).hp < statsFor(c.stats,'human',c.gear).hp)
})
test('a shared stash preserves IDs and refuses duplicate or over-capacity transfers', () => {
  const save = blankSave('profile-a')
  const first = make()
  const second = newCharacter('character-b','profile-a','Oya','dwarf','student',DEFAULT_LOOK)
  save.slots[0] = first; save.slots[1] = second
  const item = { id:'loot-1', template:'buckler',durability:72 } as const
  first.bag.push(item)
  assert.equal(transferStash(save,first.id,item.id,true),true)
  assert.equal(transferStash(save,first.id,item.id,true),false)
  for (let n=0;n<BAG_CAPACITY;n++) second.bag.push({id:'filler-'+n,template:'bandage',durability:100})
  assert.equal(transferStash(save,second.id,item.id,false),false)
  assert.deepEqual(save.stash,[item])
  second.bag.pop()
  assert.equal(transferStash(save,second.id,item.id,false),true)
  assert.equal(transferStash(save,first.id,item.id,false),false)
  assert.deepEqual(second.bag.at(-1),item)
})
test('default options and explicitly serialized defaults produce the same checksum', () => {
  const implicit = generateDungeon(31)
  const explicit = generateDungeon(31, JSON.parse(JSON.stringify(implicit.options)))
  assert.equal(explicit.checksum, implicit.checksum)
})
test('1000 configurable V3 graphs are valid across biomes, lengths and branch settings', () => {
  for (let seed = 1000; seed < 2000; seed++) {
    const biome = (['ash','rot','ritual'] as const)[seed % 3]
    const length = (['short','normal','long'] as const)[Math.floor(seed / 3) % 3]
    const options = { biome, length, traps:2 as const, treasure: 2 as const, secrets: seed % 2 === 0 }
    const world = generateDungeon(seed,options)
    assert.deepEqual(validateDungeon(world),[],String(seed))
    assert.equal(world.options.biome,biome)
    assert.ok(world.cells.length <= 25)
    assert.equal(world.checksum,generateDungeon(seed,options).checksum,String(seed))
  }
})

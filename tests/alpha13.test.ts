import assert from 'node:assert/strict'
import test from 'node:test'
import { sculptHead } from '../client/assets/portrait.js'
import { ROOT_KITS } from '../shared/characters/kit.js'
import { guestTemplate } from '../shared/rpg/guest.js'
import { randomAppearance, raceAppearance, DEFAULT_LOOK, RACE_IDS } from '../shared/rpg/races.js'
import { newCharacter } from '../shared/rpg/save.js'
import { statsFor } from '../shared/rpg/progression.js'
import { decode, PROTOCOL } from '../shared/protocol/messages.js'
import { CAMP_POINTS } from '../shared/rpg/camp.js'
import { dungeonLab } from '../shared/world/dungeon.js'
import { Room } from '../server/sessions/room.js'

const setup={name:'Taş Ekibi',worldName:'Taş Yolu',capacity:2}
const seed=31
const createRoom=()=>new Room(false,true,dungeonLab(seed),true,undefined,setup)

function open(room:Room,id:string){
  room.ready(id,true)
  assert.equal(room.start(id),undefined)
  assert.equal(room.stage,'camp')
  const player=room.position(id)!
  player.x=CAMP_POINTS[0].x;player.z=CAMP_POINTS[0].z
  room.ready(id,true)
  assert.equal(room.start(id),undefined)
  assert.equal(room.stage,'playing')
}

test('fresh temporary guests spawn with all 18 authored race and root combinations',()=>{
  for(const race of RACE_IDS)for(const root of ROOT_KITS){
    const draft=guestTemplate({name:'Taş Gezgin',race,root,look:DEFAULT_LOOK})!
    const character=newCharacter('character','profile',draft.name,draft.race,draft.root,draft.look,0)
    const room=createRoom()
    room.add('owner',character.name,root,'token',undefined,character)
    open(room,'owner')
    const snapshot=room.snapshot('ABCDEFGH'), actor=room.position('owner')!
    assert.equal(room.character('owner'),undefined,'temporary character does not enter verified inventory routes')
    assert.equal(snapshot.durable,false)
    assert.equal(snapshot.temporaryRpg,true)
    assert.equal(snapshot.world.seed,seed)
    assert.deepEqual(snapshot.members[0].avatar?.look,raceAppearance(race,DEFAULT_LOOK))
    assert.equal(actor.hp,statsFor(character.stats,race,character.gear).hp)
    assert.equal(actor.rpg?.race,race)
    assert.equal(snapshot.members[0].avatar?.gear.right?.template,character.gear.right?.template)
    assert.ok(room.expeditionView('owner'))
  }
})

test('temporary run settles once, preserves previous gold, and advances only after success',()=>{
  const c=newCharacter('character','profile','Taş Gezgin','dwarf','farmer',DEFAULT_LOOK,0)
  c.gold=10
  const room=createRoom()
  room.add('owner',c.name,c.root,'token',undefined,c)
  open(room,'owner')
  assert.equal(room.changeAccess('guest',false),false)
  assert.equal(room.changeAccess('owner',false),true)
  assert.equal(room.snapshot('ABCDEFGH').roomInfo?.accepting,false)
  room.position('owner')!.gold=19
  room.position('owner')!.hp=0
  room.step();room.step()
  assert.equal(room.outcome,'failed')
  assert.equal(c.gold,19)
  assert.equal(room.returnCamp('owner'),undefined)
  assert.equal(room.currentDepth,0)
  assert.equal(room.position('owner')!.gold,19)
  room.position('owner')!.x=CAMP_POINTS[0].x;room.position('owner')!.z=CAMP_POINTS[0].z
  room.ready('owner',true);room.start('owner')
  room.position('owner')!.gold=6
  room.simulation.escaped.add('owner')
  room.step();room.step()
  assert.equal(room.outcome,'success')
  assert.equal(c.gold,25)
  assert.ok(c.xp>0)
  assert.equal(room.returnCamp('owner'),undefined)
  assert.equal(room.currentDepth,1)
  assert.equal(room.snapshot('ABCDEFGH').camp?.options.length,3)
})

test('room template decoding copies only identity, visual options and bounded setup',()=>{
  const guest={name:'Taş Gezgin',race:'elf',root:'farmer',look:DEFAULT_LOOK}
  const input={type:'join',v:PROTOCOL,mode:'create',room:'',name:guest.name,kit:guest.root,world:'camp',guest,setup}
  const command=decode(JSON.stringify(input))
  assert.equal(command?.type,'join')
  if(command?.type!=='join')return
  assert.equal(command.guest?.look.beard,0)
  assert.equal(decode(JSON.stringify({...input,guest:{...guest,xp:100}})),undefined)
  assert.equal(decode(JSON.stringify({...input,guest:{...guest,look:{...DEFAULT_LOOK,skin:42}}})),undefined)
  assert.equal(decode(JSON.stringify({...input,setup:{...setup,capacity:5}})),undefined)
  assert.equal(decode(JSON.stringify({...input,guest:{...guest,name:'<script>'}})),undefined)
})

test('180 cosmetic rolls preserve gameplay fields and six distinct continuous head surfaces',()=>{
  let n=4351
  const random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/0x100000000)
  const surfaces=new Set<string>()
  for(const race of RACE_IDS){
    const character=newCharacter('character','profile','Taş Gezgin',race,'student',DEFAULT_LOOK,0)
    const original=structuredClone(character)
    for(let i=0;i<30;i++){
      const prior=character.look
      character.look=randomAppearance(race,prior,random)
      assert.notDeepEqual(character.look,prior)
      assert.deepEqual({...character,look:original.look},original)
      assert.deepEqual(character.look,raceAppearance(race,character.look))
    }
    const geometry=sculptHead(race,DEFAULT_LOOK)
    assert.ok(geometry.index&&geometry.index.count>4000)
    assert.ok(geometry.getAttribute('normal').array.every(Number.isFinite))
    surfaces.add(Array.from(geometry.getAttribute('position').array).join(','))
    geometry.dispose()
  }
  assert.equal(surfaces.size,6)
})

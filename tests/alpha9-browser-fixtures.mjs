import { blankSave, newCharacter } from '../dist/server/shared/rpg/save.js'
import { DEFAULT_LOOK } from '../dist/server/shared/rpg/races.js'
import { dungeonOptions } from '../dist/server/shared/world/dungeon-options.js'
import { xpForLevel } from '../dist/server/shared/rpg/progression.js'

export function archiveFixture() {
  const archive=blankSave('alpha9-archive')
  const character=newCharacter('gezgin-a',archive.profileId,'Aren','dwarf','farmer',DEFAULT_LOOK,0)
  Object.assign(character,{ xp:xpForLevel(15),gold:600,sp:12 })
  character.gear.left={id:'shield-1',template:'buckler',durability:92}
  character.bag=[
    {id:'bag-weapon-1',template:'sword',rarity:'rare',affixes:{physical:2,guard:1},durability:66},
    {id:'bag-supply-1',template:'bandage',quantity:3,durability:100},
    {id:'bag-ammo-1',template:'arrow',quantity:21,durability:100}
  ]
  archive.slots[0]=character
  archive.active=character.id
  archive.stash=Array.from({length:97},(_,i)=>({id:'stash-'+i,template:i%3===0?'sword':i%3===1?'longsword':'buckler',durability:100}))
  const cases=[
    ['ash',3478812265,5],['rot',3565602227,5],['ritual',3478812265,6],
    ['frost',3478812265,6],['mine',3565602227,6],['scarlet',3565602227,6]
  ]
  for (const [biome,seed,generator] of cases) archive.worlds.push({
    v:1,id:'world-'+biome,name:'Keşif '+biome,seed,generator,depth:0,wins:0,
    options:dungeonOptions({biome,floors:2,length:'normal'})
  })
  return {archive,character}
}

export async function putArchive(page,archive) {
  await page.evaluate(payload=>new Promise((resolve,reject)=>{
    const open=indexedDB.open('abyss-rpg',1)
    open.onerror=()=>reject(open.error)
    open.onsuccess=()=>{
      const db=open.result
      const tx=db.transaction('archives','readwrite')
      tx.objectStore('archives').put(payload,'current')
      tx.oncomplete=()=>{db.close();resolve()}
      tx.onerror=()=>reject(tx.error)
    }
  }),archive)
  await page.reload()
  await page.waitForFunction(()=>Boolean(window.abyss))
}

export async function readArchive(page) {
  return page.evaluate(()=>new Promise((resolve,reject)=>{
    const open=indexedDB.open('abyss-rpg',1)
    open.onerror=()=>reject(open.error)
    open.onsuccess=()=>{
      const db=open.result
      const tx=db.transaction('archives')
      const get=tx.objectStore('archives').get('current')
      get.onsuccess=()=>resolve(get.result)
      get.onerror=()=>reject(get.error)
      tx.oncomplete=()=>db.close()
    }
  }))
}

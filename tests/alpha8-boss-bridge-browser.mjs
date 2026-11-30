import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { browser, production } from './browser-support.mjs'
import { newCharacter, blankSave } from '../dist/server/shared/rpg/save.js'
import { DEFAULT_LOOK } from '../dist/server/shared/rpg/races.js'
import { dungeonLab } from '../dist/server/shared/world/dungeon.js'
import { configureCharacter } from '../dist/server/shared/combat/character.js'
import { Simulation } from '../dist/server/shared/combat/simulation.js'

const app=await production(), chrome=await browser()
const page=await chrome.newPage({viewport:{width:844,height:390},deviceScaleFactor:1})
const directory=new URL('../reports/screenshots-alpha9/',import.meta.url)
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:60_000})
const errors=[]
page.on('pageerror',error=>errors.push(error.message))
async function playFixture(biome,stage) {
  const archive=blankSave('stage-test')
  const traveler=newCharacter('stage-hero',archive.profileId,'Aren','human','farmer',DEFAULT_LOOK,0)
  const level=dungeonLab(31,{length:'normal',biome,floors:2}), dungeon=level.dungeon
  const sim=new Simulation(undefined,true,true,level,true)
  const player=sim.addPlayer('local',level.spawn)
  configureCharacter(player,traveler)
  stage(player,sim,dungeon)
  archive.slots[0]=traveler
  archive.active=traveler.id
  archive.worlds.push({v:1,id:'world',name:'Saha Mahzeni',seed:31,generator:dungeon.version,depth:0,wins:0,options:dungeon.options})
  archive.runs.push({id:'screenshot-'+biome,owner:'capture',character:traveler.id,world:'world',depth:0,seed:31,
    options:dungeon.options,generator:dungeon.version,checksum:dungeon.checksum,state:sim.checkpoint(),xp:0,claimed:[],loot:[],spent:[],wear:0})
  await page.evaluate(payload=>new Promise((resolve,reject)=>{
    const open=indexedDB.open('abyss-rpg',1)
    open.onerror=()=>reject(open.error)
    open.onsuccess=()=>{
      const db=open.result, tx=db.transaction('archives','readwrite')
      tx.objectStore('archives').put(payload,'current')
      tx.oncomplete=()=>{db.close();resolve()}
      tx.onerror=()=>reject(tx.error)
    }
  }),archive)
  await page.reload()
  await wait(()=>Boolean(window.abyss))
  await page.locator('[data-enter=game]').click()
  await page.locator('[data-rpg=load]').first().click()
  await wait(()=>window.abyss.state().mode==='dungeon')
  return dungeon.checksum
}
try{
  await page.goto(app.url+'/?capture&persist')
  await wait(()=>Boolean(window.abyss))
  await page.locator('[data-page=settings]').first().click()
  await page.locator('.settings [data-setting=profile]').selectOption('low')
  await page.locator('.settings [data-close]').click()
  let bridgePosition
  const bridge=await playFixture('scarlet',(player,_,dungeon)=>{
    const index=dungeon.links.findIndex(link=>link.bridge), hall=dungeon.corridors[index]
    assert.ok(hall)
    bridgePosition={x:hall.x,z:hall.z,y:dungeon.ground[dungeon.cells.length+index].y}
    Object.assign(player,bridgePosition)
    player.yaw=hall.width>hall.depth?Math.PI/2:Math.PI
  })
  await page.keyboard.press('v')
  await wait(()=>window.abyss.state().cameraMode==='fps'&&window.abyss.state().cameraBlend>.95)
  await page.screenshot({path:new URL('scarlet-bridge.png',directory).pathname})
  const surface=await page.evaluate(()=>window.abyss.state().player)
  assert.ok(Math.hypot(surface.x-bridgePosition.x,surface.z-bridgePosition.z)<.5)
  assert.equal(surface.y,bridgePosition.y)
  await page.locator('.hud [data-action=menu]').click()
  const boss=await playFixture('rot',(player,sim)=>{
    const king=sim.actors.find(actor=>actor.role==='rot-king')
    king.hp=Math.floor(king.maxHp*.48)
    Object.assign(player,{x:king.x,y:king.y,z:king.z+3.2,yaw:Math.PI})
  })
  await wait(()=>window.abyss.state().actors.filter(actor=>actor.id.startsWith('summon-')).length===2)
  await page.screenshot({path:new URL('rot-king-phase.png',directory).pathname})
  await page.evaluate(()=>{
    const stream=document.querySelector('.viewport canvas').captureStream(14)
    const recorder=new MediaRecorder(stream,{mimeType:'video/webm'})
    const pieces=[]
    window.abyssEnd=()=>new Promise(resolve=>{
      recorder.onstop=()=>{
        const reader=new FileReader()
        reader.onload=()=>resolve(reader.result)
        reader.readAsDataURL(new Blob(pieces,{type:'video/webm'}))
        stream.getTracks().forEach(track=>track.stop())
      }
      recorder.stop()
    })
    recorder.ondataavailable=event=>pieces.push(event.data)
    recorder.start()
  })
  await page.keyboard.press('Space')
  await page.keyboard.down('a');await page.waitForTimeout(2000);await page.keyboard.up('a')
  await page.keyboard.press('f');await page.waitForTimeout(1500)
  await page.keyboard.down('d');await page.waitForTimeout(1400);await page.keyboard.up('d')
  await page.keyboard.press('Space');await page.waitForTimeout(2500)
  const video=await page.evaluate(()=>window.abyssEnd())
  const clip=Buffer.from(video.split(',')[1],'base64')
  assert.ok(clip.length>24_000,'multiple rendered frames in the boss clip')
  await writeFile(new URL('../reports/alpha9-rot-king.webm',import.meta.url),clip)
  assert.deepEqual(errors,[])
  const result={bridge,boss,checks:['restored player stays on real rift bridge at floor height in FPS','two hostile minions appear through shared simulation'],
    fixture:'Seed 31 checkpoint prepositions player on bridge and lowers Rot King to 48% HP. Gameplay inputs from production build.'}
  await writeFile(new URL('../reports/alpha9-boss-bridge.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
  console.log(result)
}finally{await chrome.close();await app.stop()}

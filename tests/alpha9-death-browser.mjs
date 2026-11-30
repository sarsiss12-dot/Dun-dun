import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { browser,production } from './browser-support.mjs'
import { archiveFixture,putArchive } from './alpha9-browser-fixtures.mjs'
import { Simulation } from '../dist/server/shared/combat/simulation.js'
import { configureCharacter } from '../dist/server/shared/combat/character.js'
import { dungeonLab } from '../dist/server/shared/world/dungeon.js'

const app=await production(), chrome=await browser()
const page=await chrome.newPage({viewport:{width:844,height:390},deviceScaleFactor:1,isMobile:true,hasTouch:true})
const out=new URL('../reports/screenshots-alpha9/death/',import.meta.url)
await mkdir(out,{recursive:true})
const errors=[]
page.on('pageerror',error=>errors.push(error.message))
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:65_000})
const state=()=>page.evaluate(()=>window.abyss.state())
const screenshot=name=>page.screenshot({path:new URL(name+'.png',out).pathname})
try{
  await page.goto(app.url+'/?capture&persist')
  await wait(()=>Boolean(window.abyss))
  const {archive,character}=archiveFixture()
  const world=archive.worlds[1]
  character.gear.right={id:'fixture-active-sword',template:'sword',durability:100}
  const lab=dungeonLab(world.seed,world.options,world.generator)
  const sim=new Simulation(undefined,true,true,lab,true)
  const player=sim.addPlayer('local')
  configureCharacter(player,character)
  const skeleton=sim.actors.find(actor=>actor.kind==='skeleton')
  assert.ok(skeleton)
  Object.assign(skeleton,{x:player.x,z:player.z-1.12,y:player.y,hp:7,cooldown:999})
  const fixtureId=skeleton.id
  archive.runs=[{id:'corpse-r1',owner:'browser-fixture',character:character.id,world:world.id,depth:world.depth,seed:world.seed,
    options:world.options,generator:world.generator,checksum:lab.dungeon.checksum,state:sim.checkpoint(),xp:0,claimed:[],loot:[],spent:[],wear:0}]
  await putArchive(page,archive)
  await page.locator('[data-enter=game]').click()
  await page.locator('[data-rpg=load][data-id="'+world.id+'"]').click()
  await wait(()=>window.abyss.state().mode==='dungeon')
  await page.evaluate(()=>{
    const stream=document.querySelector('.viewport canvas').captureStream(15)
    const recorder=new MediaRecorder(stream,{mimeType:'video/webm'})
    const chunks=[]
    window.finishClip=()=>new Promise(resolve=>{
      recorder.onstop=()=>{
        const reader=new FileReader()
        reader.onload=()=>resolve(reader.result)
        reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}))
        stream.getTracks().forEach(track=>track.stop())
      }
      recorder.stop()
    })
    recorder.ondataavailable=event=>chunks.push(event.data)
    recorder.start()
  })
  await page.keyboard.press('f')
  await wait(id=>window.abyss.state().actors.find(a=>a.id===id)?.hp===0,fixtureId)
  const earned=await state()
  assert.ok(earned.drops>=1)
  assert.ok(earned.run.xp>0)
  await screenshot('01-fall')
  await wait(id=>window.abyss.state().actors.find(a=>a.id===id)?.elapsed>=165,fixtureId)
  await screenshot('02-grounded')
  const body=await state()
  assert.equal(body.drops,earned.drops)
  await wait(id=>window.abyss.state().actors.find(a=>a.id===id)?.elapsed>=1090,fixtureId)
  await screenshot('03-corpse-hidden-loot-remains')
  const retired=await state()
  assert.equal(retired.drops,earned.drops)
  assert.equal(retired.run.xp,earned.run.xp)
  assert.ok(retired.memory.geometries<body.memory.geometries,'retired figure released geometry')
  await page.keyboard.press('e')
  await wait(n=>window.abyss.state().drops<n,earned.drops)
  assert.equal((await state()).run.xp,earned.run.xp)
  await screenshot('04-loot-collected')
  const clip=Buffer.from((await page.evaluate(()=>window.finishClip())).split(',')[1],'base64')
  assert.ok(clip.length>30_000)
  await writeFile(new URL('../reports/alpha9-death-loot.webm',import.meta.url),clip)
  const result={fixture:'v5 field seed 3565602227, one vulnerable skeleton in a saved expedition. Normal heavy attack and pickup input.',
    checksum:earned.world.checksum,xp:earned.run.xp,lootBefore:earned.drops,lootAfterRetirement:retired.drops,
    geometriesWhileVisible:body.memory.geometries,geometriesAfter:retired.memory.geometries,videoBytes:clip.length,errors}
  assert.deepEqual(errors,[])
  await writeFile(new URL('../reports/alpha9-death-loot.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
  console.log(result)
}finally{await chrome.close();await app.stop()}

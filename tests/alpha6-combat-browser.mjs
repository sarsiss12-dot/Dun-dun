import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { browser, production } from './browser-support.mjs'
import { blankSave, newCharacter } from '../dist/server/shared/rpg/save.js'
import { DEFAULT_LOOK } from '../dist/server/shared/rpg/races.js'
import { dungeonLab } from '../dist/server/shared/world/dungeon.js'
import { Simulation } from '../dist/server/shared/combat/simulation.js'
import { configureCharacter } from '../dist/server/shared/combat/character.js'
import { xpForLevel } from '../dist/server/shared/rpg/progression.js'

const app=await production(),chrome=await browser()
const folder=new URL('../reports/screenshots-alpha7/combat/',import.meta.url)
await mkdir(folder,{recursive:true})
const page=await chrome.newPage({viewport:{width:960,height:540},deviceScaleFactor:1})
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:40_000})
const state=()=>page.evaluate(()=>window.abyss.state())
const take=async(name)=>page.screenshot({path:new URL(name+'.png',folder).pathname,timeout:45_000})
const checks=[]
async function persistArchive(archive){
  return page.evaluate(payload=>new Promise((resolve,reject)=>{
    const open=indexedDB.open('abyss-rpg',1)
    open.onerror=()=>reject(open.error)
    open.onsuccess=()=>{
      const db=open.result,tx=db.transaction('archives','readwrite')
      tx.objectStore('archives').put(payload,'current')
      tx.oncomplete=()=>{db.close();resolve()}
      tx.onerror=()=>reject(tx.error)
    }
  }),archive)
}
try{
  await page.goto(app.url+'/?capture&persist')
  await wait(()=>Boolean(window.abyss))
  const options=dungeonLab(31).dungeon.options
  const save=blankSave('evidence-profile')
  const character=newCharacter('archer','evidence-profile','Aren','human','drifter',DEFAULT_LOOK)
  character.classId='drifter-2'
  character.xp=xpForLevel(5)
  character.skills.push('aim','power-shot','quick-shot')
  character.gear.right={id:'bow-instance',template:'bow',durability:95}
  character.bag=[1,2,3,4].map(turn=>({id:'arrow-'+turn,template:'arrow',durability:100}))
  character.gear.head={id:'helmet-instance',template:'helm',durability:100}
  character.gear.torso={id:'chain-instance',template:'chain',durability:94}
  save.slots[0]=character
  save.active=character.id
  const world={v:1,id:'legacy-solo',name:'Kayıtlı Av',seed:31,generator:3,depth:0,wins:0,options}
  save.worlds.push(world)
  const layout=dungeonLab(world.seed,options,world.generator)
  const legacy=new Simulation(world.seed,true,true,layout,true)
  const actor=legacy.addPlayer('local',layout.spawn,'drifter')
  configureCharacter(actor,character)
  const exported=legacy.checkpoint()
  delete exported.projectiles
  delete exported.nextProjectile
  save.runs.push({id:'existing-run',owner:'older-tab',character:character.id,world:world.id,depth:0,seed:world.seed,
    options,generator:world.generator,checksum:layout.dungeon.checksum,state:exported,xp:0,claimed:[],loot:[]})
  await persistArchive(save)
  await page.reload()
  await wait(()=>Boolean(window.abyss))
  await page.locator('[data-enter=game]').click()
  const resume=page.locator('[data-rpg=load]').filter({visible:true}).first()
  assert.match(await resume.textContent(),/Sefere devam/)
  await resume.evaluate(el=>el.click())
  await wait(()=>window.abyss.state().mode==='dungeon')
  assert.equal((await state()).world.checksum,layout.dungeon.checksum)
  assert.equal((await state()).player.ammo.arrow,4)
  checks.push('IndexedDB read + visible resume for a staged Alpha.5 version 3 graph with original checksum')
  await page.evaluate(()=>window.abyss.freeze('cast'))
  await page.keyboard.press('f')
  await wait(()=>window.abyss.state().frozen)
  await take('01-tps-bow')
  await page.evaluate(()=>window.abyss.freeze())
  await wait(()=>window.abyss.state().player.action==='idle'&&window.abyss.state().player.ammo.arrow===3)
  await page.keyboard.press('v')
  await wait(()=>window.abyss.state().cameraMode==='fps'&&window.abyss.state().cameraBlend>.96)
  await page.evaluate(()=>window.abyss.freeze('cast'))
  await page.keyboard.press('x')
  await wait(()=>window.abyss.state().frozen)
  await take('02-fps-bow')
  await page.evaluate(()=>window.abyss.freeze('projectile'))
  await wait(()=>window.abyss.state().frozen)
  assert.ok((await state()).projectiles.some(p=>p.shot==='arrow'))
  assert.equal((await state()).player.ammo.arrow,2)
  await take('03-physical-arrow')
  checks.push('TPS base draw and FPS quick-shot consume authorized physical arrows using the production UI')
  await page.evaluate(()=>window.abyss.freeze())
  if(process.env.ABYSS_RECORD_COMBAT==='1'){
    await wait(()=>window.abyss.state().player.action==='idle')
    await page.evaluate(()=>{
      const canvas=document.querySelector('.viewport canvas')
      const stream=canvas.captureStream(15)
      const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:1_500_000})
      const data=[]
      recorder.ondataavailable=event=>data.push(event.data)
      window.finishCombatRecording=()=>new Promise(resolve=>{
        recorder.onstop=()=>{
          stream.getTracks().forEach(track=>track.stop())
          const reader=new FileReader()
          reader.onload=()=>resolve(reader.result)
          reader.readAsDataURL(new Blob(data,{type:'video/webm'}))
        }
        recorder.stop()
      })
      recorder.start()
    })
    await page.keyboard.press('f')
    await wait(()=>window.abyss.state().player.ammo.arrow===1)
    await page.keyboard.press('v')
    await wait(()=>window.abyss.state().cameraMode==='tps'&&window.abyss.state().cameraBlend<.02)
    await wait(()=>window.abyss.state().player.action==='idle')
    await page.keyboard.press('x')
    await wait(()=>window.abyss.state().player.ammo.arrow===0)
    await page.waitForTimeout(1200)
    const encoded=await page.evaluate(()=>window.finishCombatRecording())
    assert.ok(encoded.startsWith('data:video/webm;base64,'))
    await writeFile(new URL('../reports/alpha7-ranged-gameplay.webm',import.meta.url),Buffer.from(encoded.split(',')[1],'base64'))
    checks.push('Production canvas WebM with uninterrupted FPS and TPS shots and a camera transition')
  }
  await page.locator('.hud [data-action=menu]').evaluate(el=>el.click())
  await page.locator('[data-page=settings]').filter({visible:true}).first().click()
  await page.locator('[data-setting=musicVolume]').selectOption('0.25')
  await page.locator('[data-setting=ambientVolume]').selectOption('0.75')
  await page.locator('[data-setting=effectsVolume]').selectOption('0.5')
  await page.locator('[data-setting=uiVolume]').selectOption('0')
  await take('04-audio-mix')
  await page.waitForTimeout(600)
  await page.reload()
  await wait(()=>Boolean(window.abyss))
  const {prefs}=await state()
  assert.deepEqual([prefs.musicVolume,prefs.ambientVolume,prefs.effectsVolume,prefs.uiVolume],[.25,.75,.5,0])
  checks.push('independent Web Audio preferences persisted across reload')
  if (process.env.ABYSS_REGION_EVIDENCE==='1'||process.env.ABYSS_RECORD_COMBAT==='1') {
    const archive=blankSave('region-evidence')
    const cleric=newCharacter('region-cleric','region-evidence','Elvan','human','student',DEFAULT_LOOK)
    cleric.classId='student-2'
    cleric.xp=xpForLevel(5)
    cleric.skills=['faith','mend']
    archive.active=cleric.id;archive.slots[0]=cleric
    const world={v:1,id:'region-world',name:'Yara Sınaması',seed:31,generator:4,depth:0,wins:0,options}
    archive.worlds.push(world)
    const layout=dungeonLab(world.seed,options,world.generator)
    const stage=new Simulation(world.seed,true,true,layout,true)
    const character=stage.addPlayer('local',layout.spawn,'student')
    configureCharacter(character,cleric)
    character.body.rightArm.damage=74
    const initial=stage.checkpoint()
    initial.nextProjectile=1
    initial.projectiles=[{id:1,owner:stage.actors[0].id,human:false,shot:'bolt',x:character.x+.31,y:1.23,z:character.z+.76,
      vx:0,vy:0,vz:-39,ttl:18,damage:25,posture:10}]
    archive.runs.push({id:'regional-run',owner:'evidence-seed',character:cleric.id,world:world.id,depth:0,seed:world.seed,
      options,generator:world.generator,checksum:layout.dungeon.checksum,state:initial,xp:0,claimed:[],loot:[]})
    await persistArchive(archive)
    await page.reload()
    await wait(()=>Boolean(window.abyss))
    await page.locator('[data-enter=game]').click()
    await page.locator('[data-rpg=load]').filter({visible:true}).first().evaluate(el=>el.click())
    await wait(()=>window.abyss.state().player.limbs===1)
    await page.evaluate(()=>window.abyss.view('hero-full'))
    await take('05-actual-limb-loss')
    await wait(()=>window.abyss.state().player.action==='idle')
    await page.keyboard.press('z')
    await wait(()=>window.abyss.state().player.limbs===0)
    await take('06-cleric-regeneration')
    checks.push('A staged checkpoint with an incoming authoritative bolt causes a visible lost arm and playing the cleric restores it')
  }
  await writeFile(new URL('../reports/alpha7-combat-browser.json',import.meta.url),JSON.stringify({checks,fixture:'staged local archer, ammunition and old generator archive, capture freezes only visual evidence',viewport:page.viewportSize()},null,2)+'\n')
  console.log(checks)
}finally{
  await chrome.close()
  await app.stop()
}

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
const folder=new URL('../reports/screenshots-alpha6/combat/',import.meta.url)
await mkdir(folder,{recursive:true})
const page=await chrome.newPage({viewport:{width:960,height:540},deviceScaleFactor:1})
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:40_000})
const state=()=>page.evaluate(()=>window.abyss.state())
const take=async(name)=>page.screenshot({path:new URL(name+'.png',folder).pathname,timeout:45_000})
const checks=[]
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
  await page.evaluate(payload=>new Promise((resolve,reject)=>{
    const open=indexedDB.open('abyss-rpg',1)
    open.onerror=()=>reject(open.error)
    open.onsuccess=()=>{
      const db=open.result,tx=db.transaction('archives','readwrite')
      tx.objectStore('archives').put(payload,'current')
      tx.oncomplete=()=>{db.close();resolve()}
      tx.onerror=()=>reject(tx.error)
    }
  }),save)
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
  await writeFile(new URL('../reports/alpha6-combat-browser.json',import.meta.url),JSON.stringify({checks,fixture:'staged local archer, ammunition and old generator archive, capture freezes only visual evidence',viewport:page.viewportSize()},null,2)+'\n')
  console.log(checks)
}finally{
  await chrome.close()
  await app.stop()
}

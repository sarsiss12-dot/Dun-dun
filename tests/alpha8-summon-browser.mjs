import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { browser, production } from './browser-support.mjs'
import { blankSave, newCharacter } from '../dist/server/shared/rpg/save.js'
import { DEFAULT_LOOK } from '../dist/server/shared/rpg/races.js'
import { dungeonLab } from '../dist/server/shared/world/dungeon.js'
import { configureCharacter } from '../dist/server/shared/combat/character.js'
import { Simulation } from '../dist/server/shared/combat/simulation.js'
import { ABILITIES } from '../dist/server/shared/rpg/class-abilities.js'
import { xpForLevel } from '../dist/server/shared/rpg/progression.js'
import { bindSkill, learnSkill, skillsFor } from '../dist/server/shared/rpg/skills.js'

const app=await production(), chrome=await browser()
const out=new URL('../reports/screenshots-alpha9/summons/',import.meta.url)
await mkdir(out,{recursive:true})
const page=await chrome.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1})
const attempts=[]
const errors=[]
page.on('pageerror',error=>errors.push(error.message))
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:45_000})
const state=()=>page.evaluate(()=>window.abyss.state())
const click=selector=>page.locator(selector).first().click()
try {
  await page.goto(app.url+'/?capture&persist')
  await wait(()=>Boolean(window.abyss))
  for(const [index,id,count] of [[0,'bone-sigil',1],[1,'grave-champion',1],[2,'marrow-host',3],[3,'call-hound',1]]){
    const ability=ABILITIES.find(entry=>entry.id===id)
    const root=id==='call-hound'?'drifter':'student'
    const save=blankSave('summon-test')
    const character=newCharacter('tester','summon-test','Aren','human',root,DEFAULT_LOOK,0)
    character.xp=xpForLevel(34);character.sp=45;character.classId=ability.branch
    const skill=skillsFor(character).find(entry=>entry.id===id)
    assert.ok(learnSkill(character,skill.prerequisite,true))
    assert.ok(learnSkill(character,id,true))
    assert.ok(bindSkill(character,'1:'+id,true))
    save.slots[0]=character
    save.active=character.id
    const lab=dungeonLab(31,{length:'normal',biome:'rot',floors:2})
    const d=lab.dungeon
    save.worlds.push({v:1,id:'world',name:'Kayıtlı Çağırma',seed:31,generator:d.version,depth:0,wins:0,options:d.options})
    const sim=new Simulation(undefined,true,true,lab,true)
    const actor=sim.addPlayer('local',lab.spawn,root)
    configureCharacter(actor,character)
    actor.rpg.souls=5
    save.runs.push({id:'capture-'+index,owner:'other-tab',character:character.id,world:'world',depth:0,seed:31,
      options:d.options,generator:d.version,checksum:d.checksum,state:sim.checkpoint(),xp:0,claimed:[],loot:[],spent:[],wear:0})
    await page.evaluate(payload=>new Promise((resolve,reject)=>{
      const open=indexedDB.open('abyss-rpg',1)
      open.onerror=()=>reject(open.error)
      open.onsuccess=()=>{
        const db=open.result, tx=db.transaction('archives','readwrite')
        tx.objectStore('archives').put(payload,'current')
        tx.oncomplete=()=>{db.close();resolve()}
        tx.onerror=()=>reject(tx.error)
      }
    }),save)
    await page.reload()
    await wait(()=>Boolean(window.abyss))
    await click('[data-enter=game]')
    await click('[data-rpg=load]')
    await wait(()=>window.abyss.state().mode==='dungeon')
    if(index===0){
      // Alpha.11: the skill bar is always visible (no palette to open); its toggle reports expanded.
      assert.equal(await page.locator('.skill-bar [data-skill-toggle]').getAttribute('aria-expanded'),'true')
      await page.locator('.skill-bar [data-technique=primary]').waitFor({state:'visible'})
      assert.match(await page.locator('.skill-bar [data-technique=primary]').getAttribute('aria-label'),/Kemik Mührü/)
      await page.screenshot({path:new URL('skill-palette.png',out).pathname})
    }
    if(index===3){
      await page.evaluate(()=>{
        const stream=document.querySelector('.viewport canvas').captureStream(14)
        const recorder=new MediaRecorder(stream,{mimeType:'video/webm'})
        const chunks=[]
        window.abyssVideo=new Promise(resolve=>{
          recorder.ondataavailable=event=>chunks.push(event.data)
          recorder.onstop=()=>{
            const reader=new FileReader()
            reader.onload=()=>resolve(reader.result)
            reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}))
            stream.getTracks().forEach(track=>track.stop())
          }
        })
        window.abyssStop=()=>recorder.stop()
        recorder.start()
      })
    }
    if(index===0)await click('.skill-bar [data-technique=primary]')
    else await page.keyboard.press('z')
    await wait(expected=>window.abyss.state().actors.filter(actor=>actor.id.startsWith('summon-')).length===expected,count)
    const live=await state()
    await page.screenshot({path:new URL(id+'.png',out).pathname})
    if(index===3){
      await page.keyboard.down('w');await page.waitForTimeout(1900);await page.keyboard.up('w')
      const video=await page.evaluate(()=>{window.abyssStop();return window.abyssVideo})
      await writeFile(new URL('../reports/alpha9-summon-hound.webm',import.meta.url),Buffer.from(video.split(',')[1],'base64'))
    }
    attempts.push({ability:id,spawned:live.actors.filter(actor=>actor.id.startsWith('summon-')).length,health:live.player.hp,checksum:live.world.checksum})
    await click('.hud [data-action=menu]')
  }
  assert.deepEqual(errors,[])
  await writeFile(new URL('../reports/alpha9-summon-browser.json',import.meta.url),JSON.stringify({attempts,
    fixture:'Level 34 and five available souls seeded in IndexedDB checkpoint. Opened via normal resume UI and used the equipped ability.',viewport:page.viewportSize()},null,2)+'\n')
  console.log(attempts)
}finally{await chrome.close();await app.stop()}

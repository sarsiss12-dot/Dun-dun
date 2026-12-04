import { multiplayerWizard, openAbyss } from './alpha13-ui-support.mjs'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { browser, production } from './browser-support.mjs'
import { until, wire } from './coop-support.mjs'

import { Database } from '../dist/server/server/persistence/database.js'

const temp = await mkdtemp(join(tmpdir(),'abyss-profile-ui-'))
const app = await production(process.cwd(),{ABYSS_DB_PATH:join(temp,'worlds.db')})
const chromium = await browser()
const page = await chromium.newPage({viewport:{width:1000,height:560}})
const base = new URL('../reports/screenshots-alpha13/expedition/',import.meta.url)
await mkdir(base,{recursive:true})
const click = selector => page.locator(selector).filter({ visible:true }).first().evaluate(el=>el.click())
const wait = (fn,arg) => page.waitForFunction(fn,arg,{timeout:30_000})
const results = []
let companion, worker
async function walkTo(x,z){
  const keys=['KeyW','KeyA','KeyS','KeyD']
  const prior=new Set()
  const deadline=performance.now()+25_000
  try{
    while(performance.now()<deadline){
      const {player,yaw}=await page.evaluate(()=>window.abyss.state())
      const dx=x-player.x,dz=z-player.z
      if(Math.hypot(dx,dz)<1.1)return
      const horizontal=-dx*Math.cos(yaw)+dz*Math.sin(yaw),vertical=dx*Math.sin(yaw)+dz*Math.cos(yaw)
      const next=new Set([Math.abs(vertical)>.28&&(vertical>0?'KeyW':'KeyS'),Math.abs(horizontal)>.28&&(horizontal>0?'KeyD':'KeyA')].filter(Boolean))
      for(const key of keys)if(prior.has(key)!==next.has(key)){
        if(next.has(key))await page.keyboard.down(key)
        else await page.keyboard.up(key)
      }
      prior.clear()
      for(const key of next)prior.add(key)
      await new Promise(resolve=>setTimeout(resolve,120))
    }
    assert.fail('Abyss station navigation timeout '+[x,z])
  }finally{for(const key of prior)await page.keyboard.up(key)}
}

try {
  let health = false
  await until(() => {
    if (health) return true
    void fetch(app.url+'/health').then(r=>r.json()).then(payload=>{health=payload.persistence==='ready'})
    return false
  },'SQLite ready in browser test')
  await page.goto(app.url+'/?capture')
  await wait(()=>Boolean(window.abyss))
  await multiplayerWizard(page,'create',true)
  await click('[data-profile=signup]')
  await wait(()=>Boolean(document.querySelector('[data-profile=character]')))
  const recovery = await page.locator('.online-profile code').textContent()
  assert.equal(recovery.length,43)
  await click('[data-profile=character]')
  const creator=page.locator('.online-creator')
  await creator.locator('[name=name]').fill('Ayça')
  await creator.locator('[name=root]').selectOption('drifter')
  await creator.locator('[name=race]').selectOption('elf')
  await creator.locator('[name=hair]').selectOption('3')
  await creator.locator('[name=eyes]').selectOption('3')
  await creator.locator('[name=beard]').waitFor({state:'hidden'})
  await creator.locator('[data-rpg=portrait]').click()
  if(process.env.ABYSS_CREATOR_SHOT)await creator.screenshot({path:process.env.ABYSS_CREATOR_SHOT})
  await creator.locator('[data-rpg=create]').click()
  await wait(()=>document.querySelector('[name=online-character]')?.value.length===36)
  const traveler = await page.locator('[name=online-character]').inputValue()
  const recorded=await page.evaluate(async()=> (await (await fetch('/api/profile')).json()).characters[0].character)
  assert.equal(recorded.look.hair,3)
  assert.equal(recorded.look.eyes,3)
  assert.equal(recorded.race,'elf')
  await page.locator('[name=online-world-name]').fill('Kuzgun Geçidi')
  await click('[data-profile=world]')
  await wait(()=>document.querySelector('[name=online-world]')?.value.length===36)
  const world = await page.locator('[name=online-world]').inputValue()
  await click('[data-profile=logout]')
  await wait(()=>Boolean(document.querySelector('[name=recovery]')))
  await page.locator('[name=recovery]').fill(recovery)
  await click('[data-profile=login]')
  await wait(()=>Boolean(document.querySelector('[name=online-character]')))
  assert.equal(await page.locator('.online-profile code').isVisible(),false)
  await page.locator('[name=online-character]').selectOption(traveler)
  await page.locator('[name=online-world]').selectOption(world)
  await page.screenshot({path:new URL('13-verified-traveler.png',base).pathname})
  results.push('Profile creation, key use, logout, cookie renewal, character and separate world from production UI.')
  await click('[data-action=create-room]')
  await wait(()=>window.abyss.state()?.members?.[0]?.name==='Ayça')
  await openAbyss(page)
  assert.match(await page.locator('.rpg-progress').textContent(),/Doğrulanmış/)
  assert.equal(await page.locator('.room-lobby').evaluate(el=>el.classList.contains('shared-camp')),true)
  await page.screenshot({path:new URL('14-verified-solo-abyss.png',base).pathname})
  results.push('Chosen character and owned world arrive in a shared-camp room with server avatar.')
  await page.locator('.hud [data-page=settings]').click()
  await page.locator('.settings [data-action=fullscreen]').click()
  await wait(()=>Boolean(document.fullscreenElement))
  await page.locator('.settings [data-close]').click()
  results.push('Verified online stations open while the application is fullscreen.')
  for(const [x,z,label,expected,file] of [
    [-2.65,4.2,'Ortak depo','Ortak depo','15-online-stash'],
    [-5.1,-.7,'Tüccar','Tüylü ok','16-online-merchant'],
    [5.1,-.7,'Demirci','Paslı hançer','17-online-smith'],
    [2.65,4.2,'Eğitim ve SP','Haydut','18-online-training'],
    [5.2,5.5,'Büyü öğretmeni','Mira','21-online-teacher'],
  ]){
    await walkTo(x,z)
    if(label==='Tüccar')await page.screenshot({path:new URL('19-abyss-merchant-resident.png',base).pathname,timeout:30_000})
    await page.keyboard.press('e')
    const dialog=page.locator('dialog.online-economy[open]')
    await dialog.getByRole('heading',{ name:label,exact:true }).waitFor({timeout:15_000})
    assert.match(await dialog.textContent(),new RegExp(expected))
    await page.screenshot({path:new URL(file+'.png',base).pathname,timeout:30_000})
    await dialog.getByRole('button',{name:'Kapat',exact:true}).click()
    results.push('Server proximity and real production panel '+label)
  }
  const registered=await fetch(app.url+'/api/profile',{method:'POST'})
  const cookie=registered.headers.get('set-cookie').split(';')[0]
  const friend=await fetch(app.url+'/api/characters',{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/json'},
    body:JSON.stringify({name:'Eren',race:'human',root:'farmer'})}).then(response=>response.json())
  worker=new Database(join(temp,'worlds.db'))
  await worker.ready
  await worker.call('award',friend.character.id,'fixture:trade',0,30)
  const room=(await page.evaluate(()=>window.abyss.state())).room
  companion=await wire(app.url,{room,characterId:friend.character.id},undefined,{Cookie:cookie})
  await until(()=>companion.latest?.members.length===2,'verified party in shared camp')
  const position=companion.latest.peers.find(peer=>peer.id===companion.welcome.id)
  await walkTo(position.x,position.z)
  await click('[data-action=trade-nearby]')
  const trade=page.locator('dialog.online-economy[open]')
  await trade.getByRole('button',{name:'Takas daveti',exact:true}).click()
  await until(()=>companion.trade?.view?.phase==='invite','browser trade invitation')
  companion.send({type:'trade',action:{kind:'accept',id:companion.trade.view.id}})
  await until(()=>companion.trade?.view?.phase==='open','friend accepts')
  companion.send({type:'trade',action:{kind:'offer',id:companion.trade.view.id,offer:{gold:5,items:[]}}})
  await trade.getByText(/Karşı teklif 5 altın/).waitFor()
  await trade.getByRole('button',{name:'Bu teklifi onayla',exact:true}).click()
  await trade.getByText(/Onayladın/).waitFor()
  await page.screenshot({path:new URL('20-two-sided-offer.png',base).pathname})
  companion.send({type:'trade',action:{kind:'confirm',id:companion.trade.view.id,revision:companion.trade.view.revision}})
  await until(()=>companion.trade?.message?.includes('tamamlandı'),'second confirmation')
  assert.equal((await worker.call('inventory',traveler,0)).character.gold,5)
  assert.equal((await worker.call('inventory',friend.character.id,0)).character.gold,25)
  results.push('Verified trade from production Chromium with a protocol companion and durable balance on both sides.')
  await writeFile(new URL('../reports/alpha13-profile-browser.json',import.meta.url),JSON.stringify({results},null,2)+'\n')
  console.log(results.join(' '))
} finally { companion?.socket.terminate(); await worker?.close(); await chromium.close(); await app.stop(); await rm(temp,{recursive:true,force:true}) }

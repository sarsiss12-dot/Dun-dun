import assert from 'node:assert/strict'
import { mkdir,writeFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { devices } from 'playwright-core'
import { browser,production } from './browser-support.mjs'
import { draftGuest, openAbyss, multiplayerWizard } from './alpha13-ui-support.mjs'

const out=new URL('../reports/screenshots-alpha13/invite/',import.meta.url)
await mkdir(out,{recursive:true})
const room=await production(process.cwd(),{ABYSS_DB_PATH:'',DATABASE_URL:''})
const chrome=await browser()
const host=await chrome.newPage({...devices['Pixel 7'],viewport:{width:844,height:390},deviceScaleFactor:1})
const guest=await chrome.newPage({...devices['Pixel 7'],viewport:{width:915,height:412},deviceScaleFactor:1})
const errors=[]
const checks=[]
const scratch=process.env.ABYSS_CAPTURE_INVITE==='1'?await mkdtemp(join(tmpdir(),'abyss13-invite-')):undefined
const cdp=scratch?await host.context().newCDPSession(host):undefined
const frames=[]
if(cdp)cdp.on('Page.screencastFrame',({data,sessionId})=>{
  void cdp.send('Page.screencastFrameAck',{sessionId})
  if(frames.length<540)frames.push(Buffer.from(data,'base64'))
})
for(const page of [host,guest])page.on('pageerror',e=>errors.push(e.message))
const state=page=>page.evaluate(()=>window.abyss.state())
const stage=(page,mode)=>page.waitForFunction(mode=>window.abyss.state().mode===mode,mode)
const shot=(page,name)=>page.screenshot({path:new URL(name+'.png',out).pathname})
const friends=page=>page.locator('.hud [data-page=multiplayer]').click()
const hostModal=host.locator('dialog.multiplayer-dialog[open]')
const slots=host.locator('dialog.rpg-dialog[open]')
let rejectFirst=true
try{
  await host.routeWebSocket('**/ws',socket=>{
    if(rejectFirst){rejectFirst=false;socket.close()}
    else socket.connectToServer()
  })
  await host.goto(room.url+'/?capture&persist')
  await guest.goto(room.url+'/?capture&persist')
  if(cdp)await cdp.send('Page.startScreencast',{format:'jpeg',quality:75,maxWidth:844,maxHeight:390,everyNthFrame:2})
  await host.locator('.menu [data-page=characters]').click()
  await slots.locator('[data-rpg=new]').first().click()
  await slots.locator('[name=name]').fill('Köz Yürüyen')
  await slots.locator('[name=race]').selectOption('elf')
  await slots.locator('[name=root]').selectOption('drifter')
  await slots.locator('[data-rpg=random-look]').click()
  const changed=await slots.locator('[name=face]').inputValue()
  await slots.locator('[data-rpg=undo-look]').click()
  assert.equal(await slots.locator('[name=face]').inputValue(),'0')
  await slots.locator('[data-rpg=random-look]').click()
  const actual=await slots.locator('[name=face]').inputValue()
  await slots.locator('[data-rpg=save]').click()
  await slots.locator('[data-rpg=worlds]').click()
  await slots.locator('[name=world-name]').fill('Köz Dünyası')
  await slots.locator('[name=seed]').fill('134')
  await slots.locator('[name=length]').selectOption('short')
  await slots.locator('[name=biome]').selectOption('rot')
  await slots.locator('[data-rpg=world-save]').click()
  await slots.locator('[data-rpg=slots]').click()
  await slots.locator('[data-rpg=camp]').click()
  await stage(host,'abyss')
  await shot(host,'01-solo-abyss')
  const before=await state(host)
  await friends(host)
  await hostModal.locator('[data-mp=create]').click()
  assert.match(await hostModal.locator('[name=local-character] option:checked').innerText(),/Köz Yürüyen/)
  await hostModal.locator('[name=local-world]').selectOption({label:'Köz Dünyası · Yeni sefer'})
  assert.equal(await hostModal.locator('[name=seed]').inputValue(),'134')
  assert.equal(await hostModal.locator('[name=length]').inputValue(),'short')
  assert.equal(await hostModal.locator('[name=biome]').inputValue(),'rot')
  await shot(host,'02-in-game-world')
  await hostModal.locator('[data-action=create-room]').click()
  await hostModal.getByText('Sunucuya bağlanılamadı. Tekrar deneyebilirsin.').waitFor()
  const after=await state(host)
  assert.equal(after.mode,'abyss')
  assert.deepEqual([after.player.x,after.player.z,after.player.hp,after.player.gold],[before.player.x,before.player.z,before.player.hp,before.player.gold])
  await shot(host,'03-offline-rollback')
  checks.push('Connection failure leaves the selected solo character and position in Abyss')
  await hostModal.locator('[data-action=create-room]').click()
  await stage(host,'lobby')
  await host.waitForFunction(()=>Boolean(window.abyss.state().room))
  const first=await state(host), code=first.room
  assert.equal(first.members[0].avatar.race,'elf')
  assert.equal(first.members[0].avatar.root,'drifter')
  assert.equal(first.members[0].avatar.look.face,Number(actual))
  await multiplayerWizard(guest,'join')
  await draftGuest(guest,'İkinci Gezgin')
  await guest.locator('[name=room]').fill(code)
  await guest.locator('[data-action=connect]').click()
  await stage(guest,'lobby')
  await host.waitForFunction(()=>window.abyss.state().members?.length===2)
  await openAbyss(host,guest)
  await friends(host)
  assert.equal(await hostModal.locator('.mp-code').innerText(),code)
  await shot(host,'04-shared-abyss-invite')
  await hostModal.locator('[data-mp=access]').click()
  await hostModal.locator('[data-mp=access]').getByText('Davetle katılımı aç').waitFor()
  await guest.evaluate(()=>window.abyss.interrupt())
  await guest.waitForFunction(()=>document.querySelector('.screen-status').textContent.includes('Yeniden bağlandı'))
  assert.equal((await state(guest)).room,code)
  checks.push('Second guest joins, host locks invites, existing guest reconnects, chosen appearance reaches the peer')
  await hostModal.locator('[data-mp=solo]').click()
  await hostModal.locator('[data-mp=confirm]').click()
  await stage(host,'abyss')
  assert.equal((await state(host)).player.gold,before.player.gold)
  await shot(host,'05-return-to-solo')
  await host.locator('.hud [data-action=menu]').click()
  await host.locator('.menu [data-page=characters]').click()
  await slots.locator('[data-rpg=worlds]').click()
  await slots.locator('[data-rpg=load]').first().click()
  await stage(host,'dungeon')
  await friends(host)
  await hostModal.locator('[data-mp=save-wait]').click()
  await hostModal.locator('[data-mp=close]').click()
  await stage(host,'dungeon')
  await shot(host,'06-active-solo-resumes')
  checks.push('Return to local Abyss and open Friends during an active local run without leaving it')
  assert.deepEqual(errors,[])
  if(cdp&&scratch){
    await cdp.send('Page.stopScreencast')
    assert.ok(frames.length>=12)
    await Promise.all(frames.map((buffer,i)=>writeFile(join(scratch,String(i).padStart(4,'0')+'.jpg'),buffer)))
    await promisify(execFile)('ffmpeg',['-loglevel','error','-framerate','12','-i',join(scratch,'%04d.jpg'),'-c:v','libvpx-vp9','-b:v','0','-crf','31','-y',new URL('../reports/alpha13-invite.webm',import.meta.url).pathname])
  }
  const result={checks,seed:134,draftAfterFirstRoll:Number(changed),savedFace:Number(actual),frames:frames.length}
  await writeFile(new URL('../reports/alpha13-in-game-invite.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
  console.log(result)
}finally{await chrome.close();await room.stop();if(scratch)await rm(scratch,{recursive:true,force:true})}

import assert from 'node:assert/strict'
import { mkdtemp,mkdir,rm,writeFile } from 'node:fs/promises'
import { promisify } from 'node:util'
import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { browser,production } from './browser-support.mjs'

const exec=promisify(execFile)
const app=await production(), engine=await browser()
const out=new URL('../reports/screenshots-alpha9/touch/',import.meta.url)
await mkdir(out,{recursive:true})
const page=await engine.newPage({viewport:{width:844,height:390},deviceScaleFactor:1,isMobile:true,hasTouch:true})
const cdp=await page.context().newCDPSession(page)
const errors=[]
page.on('pageerror',error=>errors.push(error.message))
const stick=page.locator('.hud .joystick')
const state=()=>page.evaluate(()=>window.abyss.state())
const active=()=>stick.evaluate(node=>node.classList.contains('stick-dragging'))
const center=async selector=>{
  const rect=await page.locator(selector).boundingBox()
  assert.ok(rect,selector)
  return {x:rect.x+rect.width/2,y:rect.y+rect.height/2}
}
const point=(id,x,y)=>({id,x:Math.round(x),y:Math.round(y),radiusX:5,radiusY:5})
const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
const click=selector=>page.locator(selector).click({timeout:15000})
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)

async function mode(value){
  await click('.hud [data-page=settings]')
  await click('.settings [data-action=hud-edit]')
  const editor=page.locator('.hud-editor-dialog')
  await editor.locator('select[data-joystick-mode]').selectOption(value)
  if(value==='hybrid')await editor.screenshot({path:new URL('hybrid-editor.png',out).pathname})
  await click('.hud-editor-dialog [data-layout-save]')
  await page.locator('.settings:modal').waitFor()
  await click('.settings [data-close]')
}
const frames=[]
let recording=false
let clipFrames=0
const capture=entry=>{
  if(recording&&frames.length<180)frames.push(Buffer.from(entry.data,'base64'))
  void cdp.send('Page.screencastFrameAck',{sessionId:entry.sessionId}).catch(()=>{})
}
cdp.on('Page.screencastFrame',capture)
try{
  await page.goto(app.url+'/?capture&persist')
  await page.waitForFunction(()=>Boolean(window.abyss))
  await click('[data-enter=lab]')
  const start=await center('.hud .joystick')
  const player=(await state()).player
  for(let i=0;i<20;i++){
    const radians=i*Math.PI/10
    const tap=point(1,start.x+Math.cos(radians)*53,start.y+Math.sin(radians)*53)
    await touch('touchStart',tap)
    await page.waitForFunction(()=>document.querySelector('.joystick').classList.contains('stick-dragging'))
    await touch('touchEnd')
    assert.equal(await active(),false)
  }
  assert.ok(distance(player,(await state()).player)<.03,'first touch remains neutral')
  await mode('fixed')
  await touch('touchStart',point(1,start.x+54,start.y))
  assert.equal(await active(),false)
  await touch('touchCancel')
  await mode('dynamic')
  await touch('touchStart',point(1,230,331))
  assert.equal(await active(),true)
  await touch('touchEnd')
  assert.equal(await active(),false)
  await mode('hybrid')
  await click('.lab-tools [data-action=restart]')
  await page.waitForFunction(()=>window.abyss.state().player.hp>0&&window.abyss.state().tick<90)

  if(process.env.ABYSS_TOUCH_DEBUG==='1')await page.evaluate(()=>{
    window.touchDebug=[]
    const sink=event=>window.touchDebug.push([event.type,event.pointerId,event.clientX,event.clientY,String(event.target.className?.baseVal??event.target.className)])
    for(const name of ['pointerdown','pointermove','pointerup','pointercancel','gotpointercapture','lostpointercapture'])
      window.addEventListener(name,sink,true)
  })
  const still=await state(), strike=await center('.hud [data-control=attack]')
  const first=point(1,start.x+52,start.y-12), look=point(2,528,234), attack=point(3,strike.x,strike.y)
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:70,maxWidth:720,maxHeight:420,everyNthFrame:2})
  recording=true
  await touch('touchStart',first)
  assert.equal(await active(),true)
  await touch('touchStart',first,look)
  const moved=point(1,first.x+16,first.y-36), rotated=point(2,look.x+56,look.y+12)
  await touch('touchMove',moved,rotated)
  await page.waitForFunction(prior=>{
    const now=window.abyss.state()
    return Math.hypot(now.player.x-prior.player.x,now.player.z-prior.player.z)>.06&&now.yaw!==prior.yaw
  },still,{timeout:8000}).catch(async error=>{
    console.log('touch-before',still.player,still.yaw,'touch-after',(await state()).player,(await state()).yaw,
      'stick',await active(),await page.evaluate(()=>window.touchDebug??[]))
    await page.screenshot({path:'/tmp/alpha9/touch-debug.png'})
    throw error
  })
  const beforeAttack=await state()
  await touch('touchStart',moved,rotated,attack)
  await touch('touchMove',point(1,moved.x+5,moved.y-3),point(2,rotated.x+21,rotated.y),attack)
  await page.waitForFunction(prior=>{
    const now=window.abyss.state()
    return now.player.stamina<prior.player.stamina&&now.yaw!==prior.yaw
  },beforeAttack)
  assert.ok(['heavy','idle','hit'].includes((await state()).player.action))
  assert.equal(await active(),true)
  await page.screenshot({path:new URL('three-pointers.png',out).pathname})
  await touch('touchCancel')
  await page.waitForTimeout(190)
  assert.equal(await active(),false)
  const second=point(1,start.x+49,start.y+10)
  await touch('touchStart',second)
  await touch('touchMove',point(1,second.x+43,second.y+1))
  assert.equal(await active(),true)
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
  assert.equal(await active(),false)
  await touch('touchCancel')
  await page.waitForTimeout(210)
  const ended=(await state()).player
  await page.waitForTimeout(260)
  assert.ok(distance(ended,(await state()).player)<.06)
  recording=false
  await cdp.send('Page.stopScreencast')
  assert.ok(frames.length>=6)
  const tmp=await mkdtemp(join(tmpdir(),'abyss-touch-'))
  try{
    for(const [i,frame] of frames.entries())await writeFile(join(tmp,String(i).padStart(4,'0')+'.jpg'),frame)
    await exec('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','12','-i',join(tmp,'%04d.jpg'),'-c:v','libvpx-vp9','-crf','34',
      '-b:v','0','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-pix_fmt','yuv420p',new URL('../reports/alpha9-joystick.webm',import.meta.url).pathname])
    clipFrames=frames.length
  }finally{await rm(tmp,{recursive:true,force:true})}

  await page.reload()
  await page.waitForFunction(()=>Boolean(window.abyss))
  const stored=(await state()).prefs
  assert.equal(stored.hud.joystickMode,'hybrid')
  const previous={...stored,version:4}
  for(const layout of [previous.hud,previous.fpsHud]){delete layout.joystickMode;delete layout.catchRadius}
  await page.evaluate(data=>new Promise((resolve,reject)=>{
    const open=indexedDB.open('dun-abyss',1)
    open.onerror=()=>reject(open.error)
    open.onsuccess=()=>{
      const db=open.result
      const tx=db.transaction('preferences','readwrite')
      tx.objectStore('preferences').put(data,'current')
      tx.oncomplete=()=>{db.close();resolve()}
      tx.onerror=()=>reject(tx.error)
    }
  }),previous)
  await page.reload()
  await page.waitForFunction(()=>Boolean(window.abyss))
  const migrated=(await state()).prefs
  assert.equal(migrated.version,5)
  assert.equal(migrated.hud.joystickMode,'fixed')
  assert.deepEqual(migrated.hud.positions,previous.hud.positions)
  assert.deepEqual(errors,[])
  const result={viewport:page.viewportSize(),emulatedTouch:true,neutralRetouches:20,modes:['fixed','dynamic','hybrid'],
    threeConcurrentPointers:true,cancelAndBlurClear:true,layoutSaved:true,legacyLayoutKeepsFixed:true,frames:clipFrames,clipPlaybackFps:12}
  await writeFile(new URL('../reports/alpha9-joystick.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
  console.log(result)
}finally{await engine.close();await app.stop()}

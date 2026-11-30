import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { browser,production } from './browser-support.mjs'

const engine=await browser()
const out=new URL('../reports/screenshots-alpha9/camera/',import.meta.url)
await mkdir(out,{recursive:true})
const recordings=[]
async function scenario(tag,root){
  const server=await production(root)
  const page=await engine.newPage({viewport:{width:844,height:390},deviceScaleFactor:1})
  const state=()=>page.evaluate(()=>window.abyss.state())
  const open=()=>page.locator('[data-enter=lab]').click()
  const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:30_000})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  try{
    await page.goto(server.url+'/?capture')
    await wait(()=>Boolean(window.abyss))
    await open()
    await page.locator('.hud [data-page=settings]').click()
    await page.locator('.settings [data-setting=profile]').selectOption('low')
    await page.locator('.settings [data-close]').click()
    await page.locator('.lab-tools [data-action=restart]').click()
    await page.evaluate(()=>{
      const stream=document.querySelector('.viewport canvas').captureStream(18)
      const recorder=new MediaRecorder(stream,{mimeType:'video/webm'})
      const parts=[]
      recorder.ondataavailable=e=>parts.push(e.data)
      window.cameraClip=()=>new Promise(resolve=>{
        recorder.onstop=()=>{
          const reader=new FileReader()
          reader.onload=()=>resolve(reader.result)
          reader.readAsDataURL(new Blob(parts,{type:'video/webm'}))
          stream.getTracks().forEach(track=>track.stop())
        }
        recorder.stop()
      })
      recorder.start()
    })
    const start=await state()
    await page.keyboard.down('w')
    await page.waitForTimeout(500)
    await page.keyboard.press('v')
    await wait(()=>window.abyss.state().cameraMode==='fps'&&window.abyss.state().cameraBlend>.98)
    const firstPerson=await state()
    assert.ok(Math.hypot(firstPerson.player.x-start.player.x,firstPerson.player.z-start.player.z)>.1)
    await page.screenshot({path:new URL(tag+'-walking-fps.png',out).pathname})
    await page.keyboard.up('w')
    await page.keyboard.press('f')
    await page.waitForTimeout(800)
    await page.keyboard.press('v')
    await wait(()=>window.abyss.state().cameraMode==='tps'&&window.abyss.state().cameraBlend<.02)
    await page.keyboard.press('Space')
    await page.waitForTimeout(1200)
    const sample=await state()
    await page.screenshot({path:new URL(tag+'-combat-tps.png',out).pathname})
    const clip=Buffer.from((await page.evaluate(()=>window.cameraClip())).split(',')[1],'base64')
    assert.ok(clip.length>22_000)
    await writeFile(new URL(tag==='alpha9'?'../reports/alpha9-camera-motion.webm':'../reports/alpha9-camera-reference.webm',import.meta.url),clip)
    if(tag==='alpha9'){
      await page.locator('.lab-tools [data-action=restart]').click()
      for(let i=0;i<100;i++)await page.keyboard.press('v')
      await wait(()=>window.abyss.state().cameraMode==='tps'&&window.abyss.state().cameraBlend<.02)
    }
    assert.deepEqual(errors,[])
    recordings.push({tag,bytes:clip.length,cameraFirstPerson:firstPerson.camera,cameraThirdPerson:sample.camera,
      distance:Math.hypot(firstPerson.player.x-start.player.x,firstPerson.player.z-start.player.z),rapidTransitions:tag==='alpha9'?100:0})
  }finally{await page.close();await server.stop()}
}
try{
  if(process.env.ABYSS_BASELINE_DIR)await scenario('alpha8-comparison',process.env.ABYSS_BASELINE_DIR)
  await scenario('alpha9',process.cwd())
  await writeFile(new URL('../reports/alpha9-camera-motion.json',import.meta.url),JSON.stringify(recordings,null,2)+'\n')
  console.log(recordings)
}finally{await engine.close()}

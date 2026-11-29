import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { browser, production } from './browser-support.mjs'

const alpha6 = process.env.ALPHA6_REFERENCE
const chrome = await browser()
const out = new URL('../reports/screenshots-alpha7/', import.meta.url)
await mkdir(out,{recursive:true})
const races = ['human','elf','dwarf','orc','ashborn','reptile']

async function inspect(root, reference) {
  const app = await production(root)
  const page = await chrome.newPage({ viewport:{width:844,height:390},hasTouch:true,isMobile:true })
  try {
    await page.goto(app.url, { waitUntil:'domcontentloaded' })
    await page.locator('[data-page=characters]').click()
    await page.locator('[data-rpg=new]').first().click()
    const creator = page.locator('.rpg-dialog')
    const preview = creator.locator('.rpg-preview')
    if(!reference&&process.env.ABYSS_CREATOR_VIDEO==='1'){
      await preview.locator('canvas').waitFor()
      await preview.locator('canvas').evaluate(canvas=>{
        const stream=canvas.captureStream(15)
        const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:840000})
        const pieces=[]
        recorder.ondataavailable=event=>pieces.push(event.data)
        window.stopCreatorVideo=()=>new Promise(resolve=>{
          recorder.onstop=()=>{
            stream.getTracks().forEach(track=>track.stop())
            const reader=new FileReader()
            reader.onload=()=>resolve(reader.result)
            reader.readAsDataURL(new Blob(pieces,{type:'video/webm'}))
          }
          recorder.stop()
        })
        recorder.start()
      })
    }
    for (const race of races) {
      await creator.locator('[name=race]').selectOption(race)
      await preview.locator('canvas').waitFor()
      await page.waitForTimeout(150)
      await preview.screenshot({path:new URL((reference?'alpha6-':'')+race+'-front.png',out).pathname})
      if (!reference) {
        await creator.locator('[data-rpg=turn]').click()
        await creator.locator('[data-rpg=turn]').click()
        await preview.screenshot({path:new URL(race+'-back.png',out).pathname})
        await creator.locator('[data-rpg=angle]').click()
        await creator.locator('[data-rpg=portrait]').click()
        await preview.screenshot({path:new URL(race+'-face.png',out).pathname})
        if(process.env.ABYSS_CREATOR_VIDEO==='1')await page.waitForTimeout(1900)
        await creator.locator('[data-rpg=angle]').click()
      }
    }
    if (reference) return
    if(process.env.ABYSS_CREATOR_VIDEO==='1'){
      const video=await page.evaluate(()=>window.stopCreatorVideo())
      assert.match(video,/^data:video\/webm/)
      await writeFile(new URL('../reports/alpha7-creator-idle.webm',import.meta.url),Buffer.from(video.split(',')[1],'base64'))
    }
    await creator.locator('[name=race]').selectOption('dwarf')
    await creator.locator('[name=beard]').selectOption('2')
    await creator.locator('[name=name]').fill('Demir Torun')
    for (const width of [740,844,915]) {
      const height = {740:360,844:390,915:412}[width]
      await page.setViewportSize({width,height})
      await preview.locator('canvas').waitFor()
      const box=await preview.boundingBox(), footer=await creator.locator('[data-rpg=save]').boundingBox()
      assert.ok(box.width >= 220 && box.height >= 180)
      assert.ok(footer.y+footer.height <= height+1,JSON.stringify({width,height,footer}))
      await page.screenshot({path:new URL('creator-'+width+'.png',out).pathname})
    }
    await page.setViewportSize({width:390,height:844})
    await page.setViewportSize({width:844,height:390})
    assert.equal(await creator.locator('[name=name]').inputValue(),'Demir Torun')
    assert.equal(await creator.locator('[name=beard]').inputValue(),'2')
    await creator.locator('[data-rpg=save]').click()
    await creator.getByText('Demir Torun · Cüce', { exact:false }).waitFor()
    console.log(JSON.stringify({ races, landscapes:[740,844,915], draftSurvivedRotation:true, characterSaved:true }))
  } finally { await page.close(); await app.stop() }
}
try {
  if (alpha6) await inspect(alpha6,true)
  await inspect(process.cwd(),false)
} finally { await chrome.close() }

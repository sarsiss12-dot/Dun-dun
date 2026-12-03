// Alpha.12 WORLD-007: biome corridor motifs are render-only. Six production biomes, the same seed as Alpha.9,
// a corridor capture each, and the generated dungeon checksum must equal the unchanged generator's checksum.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { browser, production } from './browser-support.mjs'
import { generateDungeon } from '../dist/server/shared/world/dungeon.js'

const app=await production()
const chromium=await browser()
const out=new URL('../reports/screenshots-alpha12/dungeon/',import.meta.url)
await mkdir(out,{recursive:true})
const page=await chromium.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
const errors=[], rows=[]
const click=selector=>page.locator(selector).first().evaluate(element=>element.click())
try{
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto(app.url+'/?capture',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>Boolean(window.abyss))
  for(const biome of ['ash','rot','ritual','frost','mine','scarlet']){
    await click('.menu [data-page=worlds]')
    await page.locator('input[name=seed]').fill('31')
    await page.locator('select[name=biome]').selectOption(biome)
    await page.locator('select[name=length]').selectOption('normal')
    await page.locator('select[name=floors]').selectOption('2')
    await click('[data-action=explore]')
    await page.waitForFunction(()=>window.abyss.state().mode==='dungeon')
    const state=await page.evaluate(()=>window.abyss.state())
    const expected=generateDungeon(31,{biome,length:'normal',floors:2}).checksum
    assert.equal(state.world.checksum,expected,'graph and checksum unchanged for '+biome)
    await page.evaluate(()=>window.abyss.compare(true))
    await page.evaluate(()=>window.abyss.dungeonLocation('corridor'))
    await page.waitForTimeout(400)
    await page.screenshot({path:new URL('corridor-'+biome+'.png',out).pathname})
    const metrics=await page.evaluate(()=>JSON.parse(document.documentElement.dataset.metrics??document.body.dataset.metrics??'{}'))
    await page.evaluate(()=>window.abyss.compare(false))
    await click('.hud [data-action=menu]')
    await page.waitForFunction(()=>window.abyss.state().mode==='menu')
    rows.push({biome,checksum:state.world.checksum,expected,metrics})
  }
  assert.deepEqual(errors,[])
  await writeFile(new URL('result.json',out),JSON.stringify({rows,renderer:'SwiftShader (not a physical GPU)',fixture:'seed 31, normal, 2 floors, capture corridor location'},null,2)+'\n')
  console.log('Six biome corridors rendered with unchanged generator checksums.')
}finally{
  await chromium.close()
  await app.stop()
}

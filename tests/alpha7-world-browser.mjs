import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { browser, production } from './browser-support.mjs'
import { generateDungeon } from '../dist/server/shared/world/dungeon.js'

const app=await production()
const chromium=await browser()
const out=new URL('../reports/screenshots-alpha8/',import.meta.url)
await mkdir(out,{recursive:true})
const page=await chromium.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
const errors=[]
const rows=[]
const shot=name=>page.screenshot({path:new URL(name+'.png',out).pathname})
const evalState=()=>page.evaluate(()=>window.abyss.state())
const click=selector=>page.locator(selector).first().evaluate(element=>element.click())
try{
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto(app.url+'/?capture',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>Boolean(window.abyss))
  await shot('ana-menu')
  for(const biome of ['ash','rot','ritual','frost','mine','scarlet']){
    await click('.menu [data-page=worlds]')
    await page.locator('input[name=seed]').fill('31')
    await page.locator('select[name=biome]').selectOption(biome)
    await page.locator('select[name=length]').selectOption('normal')
    await page.locator('select[name=floors]').selectOption('2')
    await click('[data-action=explore]')
    await page.waitForFunction(()=>window.abyss.state().mode==='dungeon')
    const before=await evalState()
    assert.equal(before.world.checksum,generateDungeon(31,{biome,length:'normal',floors:2}).checksum)
    await page.evaluate(()=>window.abyss.compare(true))
    const position=biome==='rot'||biome==='ritual'?'boss':biome==='ash'?'upper-room':'trap'
    await page.evaluate(position=>window.abyss.dungeonLocation(position),position)
    await shot('dungeon-'+biome)
    await page.evaluate(()=>window.abyss.compare(false))
    await click('.hud [data-action=menu]')
    await page.waitForFunction(()=>window.abyss.state().mode==='menu')
    rows.push({biome,checksum:before.world.checksum,active:before.memory,after:(await evalState()).memory,position})
  }
  assert.deepEqual(errors,[])
  await writeFile(new URL('../reports/alpha8-world-browser.json',import.meta.url),JSON.stringify({rows,renderer:'SwiftShader',fixture:'seed 31, capture location and freeze'},null,2)+'\n')
  console.log('Six real production biome scenes rendered and returned to the main menu.')
}finally{
  await chromium.close()
  await app.stop()
}

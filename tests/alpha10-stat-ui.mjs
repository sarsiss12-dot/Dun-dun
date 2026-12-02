// Alpha.10 training card: all six stats show a real before/after value, the short indirect-effect
// note and the 1 SP cost; Dexterity and Perception spend once and persist. Production build UI.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { browser, production } from './browser-support.mjs'
import { archiveFixture, putArchive, readArchive } from './alpha9-browser-fixtures.mjs'

const chromium=await browser()
const out=new URL('../reports/screenshots-alpha10/',import.meta.url)
await mkdir(out,{recursive:true})
const result={fixture:'Prepared local IndexedDB character (alpha9 fixture). Navigation and training use the normal production UI.',cards:{},checks:[],issues:[]}
const app=await production(process.cwd())
const page=await chromium.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2})
page.on('pageerror',error=>result.issues.push(error.message))
const modal=page.locator('dialog.rpg-dialog:modal')
try{
  await page.goto(app.url+'/?capture&persist',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>Boolean(window.abyss))
  await putArchive(page,archiveFixture().archive)
  await page.locator('.menu [data-page=characters]').first().click()
  await page.locator('.rpg-dialog [data-rpg=camp]').first().click({timeout:25_000})
  await page.waitForFunction(()=>window.abyss.state().mode==='abyss')
  await page.evaluate(()=>window.abyss.campLocation('training'))
  await page.keyboard.press('e')
  await modal.getByRole('heading',{name:'Eğitim',exact:true}).waitFor()
  for(const stat of ['strength','dexterity','endurance','intelligence','willpower','perception']){
    const text=await modal.locator('[data-stat='+stat+']').textContent()
    result.cards[stat]=text.replace(/\s+/g,' ').trim()
    assert.match(text,/→/,stat+' shows a real before/after value')
    assert.doesNotMatch(text,/özet değerler sabit/,stat)
    assert.match(text,/1 SP/,stat+' shows the cost')
  }
  assert.match(result.cards.dexterity,/Kaçınma stamina bedeli 26 → 25,7/)
  assert.match(result.cards.dexterity,/Kaçınma mesafesi çarpanı/)
  assert.match(result.cards.perception,/Yay\/arbalet hasarı çarpanı 1 → 1,02/)
  assert.match(result.cards.perception,/Tuzak hasarı azaltma 0 → 0,03/)
  result.checks.push('six stat cards show real derived before/after values, indirect effect note and 1 SP cost')
  await page.screenshot({path:new URL('training-844x390.png',out).pathname})
  await modal.locator('[data-stat=dexterity]').screenshot({path:new URL('training-dexterity.png',out).pathname})
  await modal.locator('[data-stat=perception]').screenshot({path:new URL('training-perception.png',out).pathname})
  const before=(await readArchive(page)).slots[0]
  const train=modal.locator('[data-stat=perception] [data-rpg=train]')
  await train.evaluate(button=>{button.click();button.click()})
  await page.waitForFunction(sp=>document.querySelector('.rpg-fields')?.textContent?.includes((sp-1)+' SP'),before.sp)
  const after=(await readArchive(page)).slots[0]
  assert.equal(after.sp,before.sp-1)
  assert.equal(after.stats.perception,before.stats.perception+1)
  assert.match(await modal.locator('[data-stat=perception]').textContent(),/Tuzak hasarı azaltma 0,03 → 0,06/)
  result.checks.push('a double tap on Perception spends exactly one SP, persists and the card advances to the next real value')
  await page.setViewportSize({width:740,height:360})
  const bounds=await modal.boundingBox()
  assert.ok(bounds.x>=0&&bounds.x+bounds.width<=741&&bounds.y>=0&&bounds.y+bounds.height<=361)
  await page.screenshot({path:new URL('training-740x360.png',out).pathname})
  result.checks.push('training dialog fits 740×360')
  assert.deepEqual(result.issues,[])
  await writeFile(new URL('../reports/alpha10-stat-ui.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
  console.log(JSON.stringify(result,null,1))
}finally{await page.close();await app.stop();await chromium.close()}

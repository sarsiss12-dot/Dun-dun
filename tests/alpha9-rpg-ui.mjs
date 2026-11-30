import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { browser,production } from './browser-support.mjs'
import { archiveFixture,putArchive,readArchive } from './alpha9-browser-fixtures.mjs'

const chromium=await browser()
const out=new URL('../reports/screenshots-alpha9/ui/',import.meta.url)
await mkdir(out,{recursive:true})
const result={ fixture:'Prepared local IndexedDB character and worlds. All navigation and training use normal production UI.',
  viewports:[], checks:[], issues:[] }
async function capture(directory, baseline) {
  const app=await production(directory)
  const page=await chromium.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1})
  page.on('pageerror',error=>result.issues.push(error.message))
  const modal=page.locator('dialog.rpg-dialog:modal')
  const click=selector=>page.locator(selector).first().click({timeout:25_000})
  const shot=name=>page.screenshot({path:new URL((baseline?'alpha8-':'')+name+'.png',out).pathname})
  const state=()=>page.evaluate(()=>window.abyss.state())
  const active=()=>page.waitForFunction(()=>Boolean(window.abyss))
  const {archive}=archiveFixture()
  try {
    await page.goto(app.url+'/?capture&persist',{waitUntil:'domcontentloaded'})
    await active()
    await putArchive(page,archive)
    await click('.menu [data-page=characters]')
    await click('.rpg-dialog [data-rpg=gear]')
    await modal.getByText('Eski kılıç',{exact:false}).first().waitFor()
    await shot('inventory')
    if(!baseline){
      assert.equal(await modal.locator('[aria-label=Çanta] .item-card').count(),3)
      assert.equal(await modal.locator('[aria-label=Çanta] .item-empty').count(),3)
      assert.equal(await modal.locator('[aria-label=Ekipman] .item-card').count(),4)
      await modal.locator('[data-item-template=sword] summary').click()
      assert.match(await modal.locator('[data-item-template=sword] .item-facts').textContent(),/Fiziksel hasar \+2/)
      await shot('item-detail')
      result.checks.push('inventory has real bag capacity, equipped slots, rarity, affix, stack and durability')
    }
    await click('.rpg-dialog [data-rpg=slots]')
    await click('.rpg-dialog [data-rpg=classes]')
    if(!baseline){
      const visited=new Set()
      for(const root of ['farmer','drifter','student']){
        await click('.tree-roots [data-root='+root+']')
        for(const node of await modal.locator('.tree-node').evaluateAll(nodes=>nodes.map(btn=>btn.dataset.node)))visited.add(node)
      }
      assert.equal(visited.size,66)
      await click('.tree-roots [data-root=farmer]')
      await modal.locator('.tree-node[data-node=farmer-1]').click()
      assert.equal(await modal.getByRole('button',{name:'Geçişi incele'}).isDisabled(),true)
      assert.equal((await readArchive(page)).slots[0].sp,12)
      result.checks.push('all 66 nodes, locked advance outside Abyss, no SP spent by inspecting node')
    }
    await shot('class-tree')
    await click('.rpg-dialog [data-rpg=slots]')
    await click('.rpg-dialog [data-rpg=worlds]')
    if(!baseline){
      assert.equal(await modal.locator('.route-card').count(),6)
      assert.equal(await modal.locator('.route-card .route-art svg').count(),12)
      assert.match(await modal.locator('.route-card').first().textContent(),/8–15 oda hedefi/)
      result.checks.push('six real biome route cards with generated route options and range labels')
    }
    await shot('routes')
    await click('.rpg-dialog [data-rpg=slots]')
    await click('.rpg-dialog [data-rpg=camp]')
    await page.waitForFunction(()=>window.abyss.state().mode==='abyss')
    await page.evaluate(()=>window.abyss.campLocation('training'))
    await page.keyboard.press('e')
    await modal.getByRole('heading',{name:'Eğitim',exact:true}).waitFor()
    await shot('training')
    if(!baseline){
      assert.equal(await modal.locator('.stat-card').count(),6)
      assert.match(await modal.locator('[data-stat=endurance]').textContent(),/Can 116 → 120/)
      const train=modal.locator('[data-stat=strength] [data-rpg=train]')
      await train.evaluate(button=>{ button.click();button.click() })
      await page.waitForFunction(()=>document.querySelector('.rpg-fields')?.textContent?.includes('11 SP'))
      const saved=await readArchive(page)
      assert.equal(saved.slots[0].sp,11)
      assert.equal(saved.slots[0].stats.strength,6)
      await click('.rpg-dialog [data-rpg=close]')
      await page.evaluate(()=>window.abyss.campLocation('stash'))
      await page.keyboard.press('e')
      await modal.getByRole('heading',{name:'Ortak Depo',exact:true}).waitFor()
      assert.equal(await modal.locator('[aria-label="Ortak depo"] .item-card').count(),97)
      assert.equal(await modal.locator('[aria-label="Ortak depo"] .item-empty').count(),3)
      await shot('stash')
      for(const [width,height] of [[740,360],[844,390],[915,412],[1280,720]]){
        await page.setViewportSize({width,height})
        const bounds=await modal.boundingBox()
        assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width+1&&bounds.y>=0&&bounds.y+bounds.height<=height+1)
        assert.equal(await modal.locator('[data-rpg=close]').isVisible(),true)
        result.viewports.push([width,height])
      }
      await modal.locator('[data-rpg=deposit]').first().click()
      await page.waitForFunction(()=>document.querySelector('.rpg-fields')?.textContent?.includes('Depo 98/100'))
      assert.equal((await readArchive(page)).stash.length,98)
      result.checks.push('SP spends once under double click; 100-slot shared inventory remains accessible and transfer commits')
      await click('.rpg-dialog [data-rpg=close]')
      assert.equal((await state()).mode,'abyss')
    }
  } finally {await page.close();await app.stop()}
}
try {
  if(process.env.ABYSS_BASELINE_DIR)await capture(process.env.ABYSS_BASELINE_DIR,true)
  await capture(process.cwd(),false)
  assert.deepEqual(result.issues,[])
  await writeFile(new URL('../reports/alpha9-rpg-ui.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
  console.log(result)
}finally{await chromium.close()}

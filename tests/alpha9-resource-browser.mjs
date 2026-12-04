import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { browser, production } from './browser-support.mjs'
import { archiveFixture, putArchive, readArchive } from './alpha9-browser-fixtures.mjs'

const server = await production()
const engine = await browser()
const page = await engine.newPage({ viewport:{width:844,height:390}, isMobile:true, hasTouch:true })
const cdp = await page.context().newCDPSession(page)
const modal = page.locator('dialog.rpg-dialog:modal')
const preview = modal.locator('.rpg-preview canvas')
const errors = []
const samples = []
let releases = 0
page.on('pageerror', error => errors.push(error.message))
const activate = (scope, selector) => scope.locator(selector).first().evaluate(button => button.click())
const click = selector => activate(modal, selector)
async function sample(cycle) {
  await cdp.send('HeapProfiler.collectGarbage')
  const [{usedSize}, counts, renderer] = await Promise.all([
    cdp.send('Runtime.getHeapUsage'), cdp.send('Memory.getDOMCounters'),
    page.evaluate(() => ({canvases:document.querySelectorAll('canvas').length, ...window.abyss.state().memory}))
  ])
  samples.push({cycle,heapBytes:usedSize,...counts,...renderer})
}
async function expectReleased(canvas) {
  await page.waitForFunction(el => el.getContext('webgl2')?.isContextLost() === true, canvas, {timeout:5_000})
  assert.equal(await canvas.evaluate(el => el.isConnected),false)
  await canvas.dispose()
  releases++
}
try {
  await page.goto(server.url+'/?capture&persist')
  await page.waitForFunction(() => Boolean(window.abyss))
  const {archive,character} = archiveFixture()
  await putArchive(page,archive)
  await sample(0)
  const races = ['human','elf','dwarf','orc','ashborn','reptile']
  const original = character.gear.right.id
  for (let cycle=0; cycle<20; cycle++) {
    await activate(page,'.menu [data-page=characters]')
    await click('[data-rpg=new]')
    await modal.locator('[name=race]').selectOption(races[cycle%races.length])
    await preview.waitFor()
    await click('[data-rpg=portrait]')
    const creator = await preview.elementHandle()
    await click('[data-rpg=close]')
    await expectReleased(creator)
    await activate(page,'.menu [data-page=characters]')
    await preview.waitFor()
    const slot = await preview.elementHandle()
    await click('[data-rpg=gear]')
    await expectReleased(slot)
    const id = cycle%2 ? original : 'bag-weapon-1'
    await click('[data-rpg=equip][data-id="'+id+'"]')
    await page.waitForFunction(id => !document.querySelector('[data-rpg=equip][data-id="'+id+'"]'),id)
    assert.equal((await readArchive(page)).slots[0].gear.right.id,id)
    await click('[data-rpg=close]')
    if ((cycle+1)%5===0) await sample(cycle+1)
  }
  assert.equal(releases,40)
  assert.ok(samples.every(entry => entry.canvases===samples[0].canvases))
  assert.deepEqual(errors,[])
  const result = { cycles:20, releasedPreviewContexts:releases, samples,
    method:'Production Chromium, prepared local save, six Creator races, alternating real equipment. CDP GC after every five closed panels. GPU memory excluded.' }
  await writeFile(new URL('../reports/alpha13-raw/creator-resources.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
  console.log(result)
} finally { await engine.close(); await server.stop() }

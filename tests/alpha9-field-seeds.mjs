import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { browser,production } from './browser-support.mjs'
import { archiveFixture,putArchive } from './alpha9-browser-fixtures.mjs'
import { dungeonLab } from '../dist/server/shared/world/dungeon.js'

const out=new URL('../reports/screenshots-alpha9/field/',import.meta.url)
await mkdir(out,{recursive:true})
const engine=await browser()
const shots=[]
const versions=process.env.ABYSS_BASELINE_DIR?[['alpha8',process.env.ABYSS_BASELINE_DIR],['alpha9',process.cwd()]]:[['alpha9',process.cwd()]]
try{
  for (const [version,root] of versions){
    const server=await production(root)
    const page=await engine.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1})
    const click=selector=>page.locator(selector).first().click({timeout:25000})
    const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:60_000})
    try{
      await page.goto(server.url+'/?capture&persist')
      await wait(()=>Boolean(window.abyss))
      for(const [seed,biome] of [[3478812265,'ash'],[3565602227,'rot']])for(const generator of [5,6]){
        const {archive}=archiveFixture()
        const world=archive.worlds.find(world=>world.options.biome===biome)
        Object.assign(world,{seed,generator})
        await putArchive(page,archive)
        await click('[data-enter=game]')
        await click('[data-rpg=load][data-id="'+world.id+'"]')
        const expected=dungeonLab(seed,world.options,generator).dungeon.checksum
        await wait(checksum=>window.abyss.state().world?.checksum===checksum,expected)
        await page.evaluate(()=>window.abyss.dungeonLocation('corridor'))
        await click('.hud [data-page=settings]')
        await page.locator('.settings [data-setting=profile]').selectOption('low')
        await page.locator('.settings [data-setting=cameraDistance]').selectOption('3.45')
        await page.locator('.settings [data-setting=shoulderOffset]').selectOption('0.53')
        await click('.settings [data-close]')
        await page.evaluate(()=>window.abyss.compare(true))
        await page.waitForTimeout(500)
        const image=version+'-'+seed+'-v'+generator+'.png'
        await page.screenshot({path:new URL(image,out).pathname})
        const state=await page.evaluate(()=>window.abyss.state())
        assert.equal(state.world.seed,seed)
        assert.equal(state.world.checksum,expected)
        shots.push({version,seed,biome,generator,checksum:expected,preset:'low',camera:state.camera,image})
        await click('.hud [data-action=menu]')
      }
    }finally{await page.close();await server.stop()}
  }
  await writeFile(new URL('../reports/alpha9-field-seeds.json',import.meta.url),JSON.stringify({
    method:'Archived field seeds only. Prepared worlds, same low profile and normal two-floor options. Capture-only placement into the first corridor.',
    shots
  },null,2)+'\n')
  console.log(shots.map(({version,seed,generator,checksum})=>({version,seed,generator,checksum})))
}finally{await engine.close()}

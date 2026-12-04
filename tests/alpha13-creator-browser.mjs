import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { browser, production } from './browser-support.mjs'

const shots=new URL('../reports/screenshots-alpha13/portrait/',import.meta.url)
await mkdir(shots,{recursive:true})
const chrome=await browser()
const races=['human','elf','dwarf','orc','ashborn','reptile']
const result={coverage:[],rolls:0,viewports:[]}
async function capture(dir,reference){
  const server=await production(dir)
  const page=await chrome.newPage({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const creator=page.locator('dialog.creator')
  const field=key=>creator.locator('[name="'+key+'"]')
  const click=key=>creator.locator('[data-rpg='+key+']').click()
  const preview=creator.locator('.rpg-preview canvas')
  const wait=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  const drag=async delta=>{
    const box=await preview.boundingBox(),x=box.x+box.width*.42,y=box.y+box.height*.55
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+delta,y);await page.mouse.up()
  }
  const capture=async (race,angle)=>{
    await wait()
    const id=(reference?'alpha12':'alpha13')+'-'+race+'-'+angle
    await preview.screenshot({path:new URL(id+'.png',shots).pathname})
    result.coverage.push(id)
  }
  try{
    await page.goto(server.url+'/?capture&persist')
    await page.locator('.menu [data-page=characters]').click()
    await page.locator('dialog [data-rpg=new]').first().click()
    await field('name').fill('Köz Gezgin')
    await preview.waitFor()
    await click('preview-scale')
    for(const race of races){
      await field('race').selectOption(race)
      await field('root').selectOption('farmer')
      await wait()
      for(const [key,value] of Object.entries({face:'0',skin:'0',eyes:'3',build:'0',hair:'1',hairColor:'0',beard:race==='dwarf'?'2':'0'})){
        if(await field(key).isVisible()&&await field(key).isEnabled()) await field(key).selectOption(value)
      }
      await preview.waitFor()
      await click('angle');await capture(race,'body')
      await click('portrait');await drag(-17);await capture(race,'front')
      await drag(52);await capture(race,'three-quarter')
      await drag(52);await capture(race,'profile')
      if(reference)continue
      result.rolls+=await creator.evaluate(dialog=>{
        const identity=()=>['race','root','name'].map(key=>dialog.querySelector('[name='+key+']').value).join('/')
        const variables=()=>[...dialog.querySelectorAll('.creator-choice select')].filter(el=>!['race','root'].includes(el.name)&&!el.disabled).map(el=>el.value).join('/')
        const key=identity(), after=new Set(), random=dialog.querySelector('[data-rpg=random-look]')
        for(let i=0;i<30;i++){
          const before=variables();random.click();const look=variables()
          if(before===look||identity()!==key)throw new Error('Random appearance changed identity or repeated prior combination.')
          after.add(look)
        }
        if(after.size<10)throw new Error('Low variation')
        return 30
      })
      await wait()
      const rolled=await field('face').inputValue()
      const pre=await creator.evaluate(dialog=>[...dialog.querySelectorAll('.creator-choice select:not(:disabled)')].map(el=>el.value).join('/'))
      await click('random-look');await wait();await click('undo-look');await wait()
      assert.equal(await field('face').inputValue(),rolled)
      assert.equal(await creator.evaluate(dialog=>[...dialog.querySelectorAll('.creator-choice select:not(:disabled)')].map(el=>el.value).join('/')),pre)
    }
    if(!reference){
      for(const [width,height] of [[740,360],[844,390],[915,412],[1280,720]]){
        await page.setViewportSize({width,height})
        await wait()
        const canvas=await preview.boundingBox(), save=await creator.locator('[data-rpg=save]').boundingBox()
        const orbit=await creator.locator('.rpg-orbit').boundingBox()
        assert.ok(canvas.y+canvas.height<=orbit.y+1 && save.y+save.height<=height+1)
        result.viewports.push({width,height,preview:[canvas.width,canvas.height]})
      }
      await page.setViewportSize({width:740,height:360})
      await page.screenshot({path:new URL('creator-random.png',shots).pathname})
      await click('save')
      await creator.waitFor({state:'hidden'})
      assert.match(await page.locator('dialog.rpg-dialog[open]').innerText(),/Köz Gezgin/)
    }
    assert.deepEqual(errors,[])
  }finally{await page.close();await server.stop()}
}
try{
  if(process.env.ABYSS_ALPHA13_REFERENCE)await capture(process.env.ABYSS_ALPHA13_REFERENCE,true)
  await capture(process.cwd(),false)
  await writeFile(new URL('../reports/alpha13-creator.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
  console.log(result)
}finally{await chrome.close()}

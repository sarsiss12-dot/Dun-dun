import assert from 'node:assert/strict'
import { mkdir, writeFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { devices } from 'playwright-core'
import { browser, production } from './browser-support.mjs'

const shots = new URL('../reports/screenshots-alpha13/multiplayer/',import.meta.url)
await mkdir(shots,{recursive:true})
const engine = await browser()
const initial = process.env.ABYSS_ALPHA13_REFERENCE
const verified=process.env.ABYSS_ALPHA13_VERIFIED==='1'
const path=verified?await mkdtemp(join(tmpdir(),'abyss-alpha13-')):undefined
async function pageFor(viewport) {
  return engine.newPage({...devices['Pixel 7'],viewport,deviceScaleFactor:1})
}
const state = page=>page.evaluate(()=>window.abyss.state())
const ready = page=>page.locator('.room-lobby [data-action=ready]').click()
const check = (page, fn, arg)=>page.waitForFunction(fn,arg,{timeout:35_000})
const shot = (page,name)=>page.screenshot({path:new URL(name+'.png',shots).pathname,scale:'css'})
const mainMenu = page=>page.locator('.menu [data-page=multiplayer]').click()
const errors=[]
async function stage(page, name){await check(page,m=>window.abyss.state().mode===m,name)}

async function baseline(root){
  const server=await production(root,{DATABASE_URL:'',ABYSS_DB_PATH:''})
  const page=await pageFor({width:740,height:360})
  try{
    await page.goto(server.url+'/?capture')
    await mainMenu(page)
    await check(page,()=>document.querySelector('.online-profile output')?.textContent.includes('geçici misafir'))
    assert.equal(await page.locator('[name=online-character]').count(),0)
    assert.equal(await page.locator('[name=online-world]').count(),0)
    await shot(page,'alpha12-initial')
    await page.locator('[data-action=create-room]').click()
    await stage(page,'lobby')
    await check(page,()=>window.abyss.state().members?.length===1)
    const old=(await state(page)).members[0]
    assert.equal(old.avatar,undefined)
    return {foundNoCharacterOrWorld:true,avatarMissing:true,version:(await (await fetch(server.url+'/health')).json()).version}
  }finally{await page.close();await server.stop()}
}
async function createCharacter(page,name,race,root){
  const creator=page.locator('dialog.online-creator')
  await creator.locator('[name=race]').selectOption(race)
  await creator.locator('[name=root]').selectOption(root)
  await creator.locator('[name=name]').fill(name)
  await creator.locator('[name=eyes]').selectOption('3')
  await creator.locator('[name=skin]').selectOption('2')
  await creator.locator('[data-rpg=create]').click()
  await creator.waitFor({state:'hidden'})
}

async function enroll(page,name,race,root){
  if(!verified){
    await page.locator('[data-mp=creator]').click()
    await createCharacter(page,name,race,root)
    return
  }
  const mode=page.locator('[name=account-mode]')
  await check(page,()=>!document.querySelector('[value=verified]').disabled)
  await mode.selectOption('verified')
  await check(page,()=>document.querySelector('.online-profile details').open)
  await page.locator('[data-profile=signup]').click()
  await page.locator('[data-profile=character]').click()
  await createCharacter(page,name,race,root)
  await check(page,()=>Boolean(document.querySelector('[name=online-character]')?.value))
}

const before=initial?await baseline(initial):undefined
const server=await production(process.cwd(),{DATABASE_URL:'',ABYSS_DB_PATH:path?join(path,'rpg.sqlite'):''})
const [host,guest]=await Promise.all([pageFor({width:740,height:360}),pageFor({width:844,height:390})])
const prefix=verified?'verified-':'temporary-'
for(const page of [host,guest])page.on('pageerror',e=>errors.push(e.message))
try{
  const health=await (await fetch(server.url+'/health')).json()
  assert.equal(health.version,'0.1.0-alpha.13')
  assert.equal(health.persistence,verified?'ready':'temporary')
  for(const page of [host,guest])await page.goto(server.url+'/?capture')
  await mainMenu(host)
  await shot(host,prefix+'entry')
  await host.locator('[data-mp=create]').click()
  await enroll(host,'Taş Gezgin','dwarf','farmer')
  if(verified){
    await host.locator('[name=online-world-name]').fill('Taş Yolu')
    await host.locator('[data-profile=world]').click()
    await check(host,()=>Boolean(document.querySelector('[name=online-world]')?.value))
  }else {
    await host.locator('[name=world-name]').fill('Taş Yolu')
    await host.locator('[name=seed]').fill('31')
    await host.locator('[name=length]').selectOption('short')
  }
  await host.locator('[name=room-name]').fill('Taş Ekibi')
  await host.locator('[name=capacity]').selectOption('2')
  await shot(host,prefix+'host')
  await host.locator('[data-action=create-room]').click()
  await stage(host,'lobby')
  const code=(await host.locator('.room-code').innerText()).match(/[A-F0-9]{8}/)?.[0]
  assert.ok(code)
  await mainMenu(guest)
  await guest.locator('[data-mp=join]').click()
  await enroll(guest,'Pul Gezgin','reptile','student')
  await guest.locator('[name=room]').fill('00000000')
  await guest.locator('[data-action=connect]').click()
  await check(guest,()=>/oda|kod/i.test(document.querySelector('.mp-status')?.textContent??''))
  await check(guest,()=>!document.querySelector('[data-action=connect]').disabled)
  await guest.locator('[name=room]').fill(code)
  await guest.locator('[data-action=connect]').click()
  await stage(guest,'lobby')
  await check(host,()=>window.abyss.state().members?.length===2)
  for(const page of [host,guest]){
    const roster=(await state(page)).members
    assert.deepEqual(roster.map(({name,avatar,level,xp})=>[name,avatar.race,avatar.root,avatar.look.eyes,avatar.look.skin,avatar.gear.right.template,level,xp]),[
      ['Taş Gezgin','dwarf','farmer',3,2,'pitchfork',1,0],['Pul Gezgin','reptile','student',3,2,'staff',1,0]])
  }
  await shot(guest,prefix+'lobby')
  await ready(host);await ready(guest)
  await host.locator('.room-lobby [data-action=start]').click()
  await Promise.all([stage(host,'online'),stage(guest,'online')])
  assert.match(await host.locator('.mp-world-summary').innerText(),/Taş Yolu/)
  await guest.locator('.hud [data-page=multiplayer]').click()
  await guest.locator('[data-mp=copy]').click()
  await guest.locator('.mp-status').getByText(/kopyalandı|Oda kodu/).waitFor()
  await shot(guest,prefix+'invite')
  await guest.locator('[data-mp=close]').click()
  await ready(host);await ready(guest)
  await host.keyboard.down('w')
  try{await check(host,()=>!document.querySelector('.room-lobby [data-action=start]').disabled)}
  finally{await host.keyboard.up('w')}
  await host.locator('.room-lobby [data-action=start]').click()
  await Promise.all([host,guest].map(page=>check(page,()=>Boolean(window.abyss.state().world?.checksum))))
  const [first,second]=await Promise.all([state(host),state(guest)])
  assert.equal(first.world.checksum,second.world.checksum)
  assert.ok(first.player.hp>0&&second.player.hp>0)
  if(await guest.locator('[data-skill-toggle]').getAttribute('aria-expanded')==='false')await guest.locator('[data-skill-toggle]').click()
  await guest.locator('[data-technique=race]').click()
  await check(guest,()=>document.querySelector('[data-technique=race]').classList.contains('waiting'))
  await shot(guest,prefix+'expedition')
  const rectangles=await host.evaluate(()=>{
    const box=selector=>document.querySelector(selector).getBoundingClientRect().toJSON()
    return {map:box('.dungeon-map'),joystick:box('.joystick')}
  })
  const {map,joystick}=rectangles
  assert.ok(map.width>0&&joystick.width>0)
  assert.ok(map.bottom<=joystick.top||map.right<=joystick.left||map.left>=joystick.right||map.top>=joystick.bottom,JSON.stringify(rectangles))
  await shot(host,prefix+'740-minimap')
  assert.deepEqual(errors,[])
  const result={before,verified,health,viewports:[[740,360],[844,390]],world:first.world,avatars:first.members.map(({name,avatar})=>({name,race:avatar.race,root:avatar.root,look:avatar.look,weapon:avatar.gear.right.template})),
    checks:['wrong code and retry','lobby readiness','copied invite','shared Abyss','walked portal','matching graph','race action','740px HUD clearance','no page errors']}
  await writeFile(new URL('../reports/alpha13-'+prefix+'flow.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
  console.log(result)
}finally{await engine.close();await server.stop();if(path)await rm(path,{recursive:true,force:true})}

import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { browser, production } from './browser-support.mjs'
import { until } from './coop-support.mjs'

const temp = await mkdtemp(join(tmpdir(),'abyss-profile-ui-'))
const app = await production(process.cwd(),{ABYSS_DB_PATH:join(temp,'worlds.db')})
const chromium = await browser()
const page = await chromium.newPage({viewport:{width:1000,height:560}})
const base = new URL('../reports/screenshots-alpha6/expedition/',import.meta.url)
await mkdir(base,{recursive:true})
const click = selector => page.locator(selector).filter({ visible:true }).first().evaluate(el=>el.click())
const wait = (fn,arg) => page.waitForFunction(fn,arg,{timeout:30_000})
const results = []
try {
  let health = false
  await until(() => {
    if (health) return true
    void fetch(app.url+'/health').then(r=>r.json()).then(payload=>{health=payload.persistence==='ready'})
    return false
  },'SQLite ready in browser test')
  await page.goto(app.url+'/?capture')
  await wait(()=>Boolean(window.abyss))
  await click('[data-page=multiplayer]')
  await page.locator('.online-profile details summary').click()
  await click('[data-profile=signup]')
  await wait(()=>Boolean(document.querySelector('[name=online-name]')))
  const recovery = await page.locator('.online-profile code').textContent()
  assert.equal(recovery.length,43)
  await page.locator('[name=online-name]').fill('Ayça')
  await page.locator('[name=online-root]').selectOption('drifter')
  await page.locator('[name=online-race]').selectOption('elf')
  await click('[data-profile=character]')
  await wait(()=>document.querySelector('[name=online-character]')?.value.length===36)
  const traveler = await page.locator('[name=online-character]').inputValue()
  await page.locator('[name=online-world-name]').fill('Kuzgun Geçidi')
  await click('[data-profile=world]')
  await wait(()=>document.querySelector('[name=online-world]')?.value.length===36)
  const world = await page.locator('[name=online-world]').inputValue()
  await click('[data-profile=logout]')
  await wait(()=>Boolean(document.querySelector('[name=recovery]')))
  await page.locator('[name=recovery]').fill(recovery)
  await click('[data-profile=login]')
  await wait(()=>Boolean(document.querySelector('[name=online-character]')))
  assert.equal(await page.locator('.online-profile code').isVisible(),false)
  await page.locator('[name=online-character]').selectOption(traveler)
  await page.locator('[name=online-world]').selectOption(world)
  await page.screenshot({path:new URL('13-verified-traveler.png',base).pathname})
  results.push('Profile creation, key use, logout, cookie renewal, character and separate world from production UI.')
  await click('[data-action=create-room]')
  await wait(()=>window.abyss.state()?.members?.[0]?.name==='Ayça')
  assert.match(await page.locator('.rpg-progress').textContent(),/Doğrulanmış/)
  assert.equal(await page.locator('.room-lobby').evaluate(el=>el.classList.contains('shared-camp')),true)
  await page.screenshot({path:new URL('14-verified-solo-abyss.png',base).pathname})
  results.push('Chosen character and owned world arrive in a shared-camp room with server avatar.')
  await writeFile(new URL('../reports/alpha6-profile-browser.json',import.meta.url),JSON.stringify({results},null,2)+'\n')
  console.log(results.join(' '))
} finally { await chromium.close(); await app.stop(); await rm(temp,{recursive:true,force:true}) }

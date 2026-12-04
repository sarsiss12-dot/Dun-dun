import { temporaryGuest, multiplayerWizard, draftGuest } from './alpha13-ui-support.mjs'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { writeFile } from 'node:fs/promises'
import { production, browser } from './browser-support.mjs'
import { wire, until } from './coop-support.mjs'
const app = await production(), chrome = await browser()
const pages = [], wires = [], errors = [], phases = []
const started=performance.now()
const checkpoint=stage=>phases.push({stage,ms:Math.round(performance.now()-started)})
const label=process.env.ALPHA7_LOBBY_RUN??'1'
const startup=[]
const evidence = new URL('../reports/screenshots-alpha13/', import.meta.url)
const state = page => page.evaluate(() => window.abyss.state())
const wait = (page, fn, input) => page.waitForFunction(fn, input, { timeout: 35_000, polling: 100 })
async function open() {
  const began=performance.now()
  const page = await chrome.newPage({ viewport: {width:620,height:360}, hasTouch: true, isMobile:true })
  pages.push(page)
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(app.url + '/?capture',{waitUntil:'domcontentloaded',timeout:60_000})
  await wait(page, () => Boolean(window.abyss))
  checkpoint('client-'+pages.length+'-initialised')
  startup.push({ client: pages.length, endToEndMs:Math.round(performance.now()-began),
    ...await page.evaluate(()=>({
      marks:Object.fromEntries(performance.getEntriesByType('mark').filter(mark=>mark.name.startsWith('abyss:')).map(mark=>[mark.name,Math.round(mark.startTime)])),
      assetRequests:performance.getEntriesByType('resource').filter(r=>r.name.includes('/assets/')).map(r=>({
        type:r.initiatorType,durationMs:Math.round(r.duration),transferBytes:r.transferSize
      })),
    })) })
  await wait(page,()=>window.abyss.state().mode==='menu')
  return page
}
const click = (page, query) => page.locator(query).first().evaluate(el => el.click())
const shot = (page,name) => page.screenshot({ path: fileURLToPath(new URL(name + '.png', evidence)) })
try {
  const p1 = await open()
  const p2 = await open()
  await p1.bringToFront()
  await multiplayerWizard(p1,'create')
  await draftGuest(p1,'Taş Sınama')
  await shot(p1,'05-oda-ac-katil')
  await click(p1,'[data-action=create-room]')
  await wait(p1, () => Boolean(window.abyss.state().room))
  const code = (await state(p1)).room
  checkpoint('host-room-created')
  await p2.bringToFront()
  await multiplayerWizard(p2,'join')
  await draftGuest(p2,'Köz Sınama')
  await p2.locator('[name=room]').fill(code)
  await click(p2,'[data-action=connect]')
  await wait(p2, () => Boolean(window.abyss.state().room)).catch(async error => {
    console.error(await p2.locator('.screen-status').textContent(), errors, await p2.locator('input[name=room]').inputValue())
    throw error
  })
  checkpoint('second-browser-joined')
  for (const name of ['Mira','Eren']) wires.push(await wire(app.url,{room:code,name,guest:temporaryGuest(name)}))
  await wait(p1, () => window.abyss.state().members.length === 4)
  await shot(p1,'06-dort-kisilik-lobi')
  for (const page of pages) {
    await page.bringToFront()
    await click(page,'[data-action=ready]')
    await wait(page, () => document.querySelector('[data-action=ready]').textContent === 'Hazır değilim')
  }
  for (const peer of wires) peer.send({type:'ready',ready:true})
  await until(() => wires[0].latest?.members.every(m => m.ready && m.connected), 'all four ready')
  await p1.bringToFront()
  await wait(p1, () => !document.querySelector('[data-action=start]').disabled)
  await click(p1,'[data-action=start]')
  await wait(p2, () => window.abyss.state().mode === 'online')
  await until(() => wires[0].latest?.stage === 'camp','Abyss opened')
  for(const page of pages){await page.bringToFront();await click(page,'[data-action=ready]')}
  for(const peer of wires)peer.send({type:'ready',ready:true})
  await p1.bringToFront()
  await p1.keyboard.down('w')
  try {await wait(p1,()=>!document.querySelector('.room-lobby [data-action=start]').disabled)}
  finally {await p1.keyboard.up('w')}
  await click(p1,'[data-action=start]')
  await until(() => wires[0].latest?.stage === 'playing','room started')
  await shot(p1,'07-coop-savunma')
  await click(p1,'.hud [data-page=settings]')
  await click(p1,'.settings [data-action=perf]')
  await wait(p1, () => document.querySelector('.perf').textContent.includes('RTT'))
  await shot(p1,'08-ag-paneli')
  const download = p1.waitForEvent('download')
  await p1.locator('.download-diagnostics').click()
  const file = await (await download).createReadStream()
  const chunks=[]
  for await (const chunk of file) chunks.push(chunk)
  const diag=JSON.parse(Buffer.concat(chunks))
  assert.ok(diag.events.some(event=>event.stage==='first-snapshot'))
  assert.ok(diag.events.every(event=>Object.keys(event).join(',')==='stage,ms'))
  assert.equal(diag.persistence,'temporary-room')
  await p2.bringToFront()
  await p2.evaluate(() => window.abyss.interrupt())
  await wait(p2, () => document.querySelector('.screen-status').textContent.includes('Yeniden bağlandı'))
  await shot(p2,'09-yeniden-baglandi')
  assert.equal((await state(p1)).members.length,4)
  assert.deepEqual(errors,[])
  checkpoint('second-browser-reconnected')
  // The live participant sees the owner disconnect; the room remains active during the grace period.
  const hostMember=(await state(p1)).members[0]
  await p1.bringToFront()
  await p1.evaluate(()=>window.abyss.interrupt())
  await until(()=>wires[0].latest?.members.some(member=>member.id===hostMember.id&&!member.connected),'host offline during grace')
  assert.equal(wires[0].latest.stage,'playing')
  await wait(p1,()=>document.querySelector('.screen-status').textContent.includes('Yeniden bağlandı'))
  await until(()=>wires[0].latest?.members.some(member=>member.id===hostMember.id&&member.connected),'original host resumed')
  const older=await wire(app.url,{room:code,v:6})
  wires.push(older)
  assert.equal(older.error,'protocol')
  checkpoint('host-resumed-old-protocol-rejected')
  await writeFile(process.env.ABYSS_TEST_OUTPUT ?? new URL('../reports/alpha13-lobby-'+label+'.json', import.meta.url), JSON.stringify({
    chromium: chrome.version(), participants: 4, browserClients: 2, phases, startup, diagnosticsRedacted:true, hostGrace:true, oldProtocolRejected:true, connectedAfterResume: (await state(p1)).members.filter(m => m.connected).length
  }, null, 2) + '\n')
  console.log('Two Chromium clients plus two wire peers, lobby, start and automatic reconnect passed')
} finally {
  for (const peer of wires) peer.socket.terminate()
  await chrome.close(); await app.stop()
}

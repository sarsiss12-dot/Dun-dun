import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { browser, production } from './browser-support.mjs'

const server = await production()
const chrome = await browser()
const out = new URL('../reports/screenshots-alpha13/presentation/', import.meta.url)
await mkdir(out, { recursive: true })

async function layer(dialog, fullscreen) {
  await dialog.page().waitForFunction(({ selector, fullscreen }) => {
    const dialog = document.querySelector(selector)
    if (!dialog?.matches(':modal') || Boolean(document.fullscreenElement) !== fullscreen) return false
    const rect = dialog.getBoundingClientRect()
    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
    return dialog.contains(hit)
  }, { selector: await dialog.evaluate(el => '.' + el.classList[0]), fullscreen })
  // Screenshot below tests paint as well, as hit testing alone missed the reported bug.
}

try {
  const page = await chrome.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })
  await page.goto(server.url+'/?capture', { waitUntil: 'domcontentloaded' })
  await page.locator('[data-enter=lab]').click()
  await page.locator('.hud [data-page=settings]').click()
  const settings = page.locator('.settings')
  const button = settings.locator('[data-action=fullscreen]')
  await layer(settings, false)
  const before=await page.evaluate(()=>window.abyss.state())
  await page.keyboard.down('w')
  await page.waitForTimeout(170)
  await page.keyboard.up('w')
  assert.equal((await page.evaluate(()=>window.abyss.state())).tick,before.tick)
  const normal = await settings.screenshot({ animations: 'disabled' })
  for (let i = 0; i < 20; i++) {
    await button.click()
    await layer(settings, true)
    if (i === 0) {
      const png = await settings.screenshot({ path: new URL('fullscreen-settings.png', out).pathname, animations: 'disabled' })
      const difference = await page.evaluate(async encoded=>{
        const pixels=await Promise.all(encoded.map(async body=>{
          const img=await createImageBitmap(await (await fetch('data:image/png;base64,'+body)).blob())
          const canvas=new OffscreenCanvas(126,86), ctx=canvas.getContext('2d')
          ctx.drawImage(img,0,0,126,86)
          img.close()
          return ctx.getImageData(0,0,126,68).data
        }))
        let distance=0
        for(let i=0;i<pixels[0].length;i++)distance+=Math.abs(pixels[0][i]-pixels[1][i])
        return distance/(pixels[0].length/4*3)
      },[normal.toString('base64'),png.toString('base64')])
      assert.ok(difference<18,'settings painted consistently in fullscreen, RGB difference '+difference)
      await settings.locator('[data-action=hud-edit]').click()
      const editor = page.locator('.hud-editor-dialog')
      await layer(editor, true)
      await editor.screenshot({ path: new URL('fullscreen-hud-editor.png', out).pathname })
      await editor.evaluate(dialog => dialog.close())
      await layer(settings, true)
    }
    if (i === 8) {
      await page.setViewportSize({ width: 915, height: 412 })
      await layer(settings, true)
    }
    if (i === 10) {
      await page.setViewportSize({ width: 390, height: 844 })
      await layer(settings, true)
      await page.setViewportSize({ width: 740, height: 360 })
      await layer(settings, true)
    }
    await button.click()
    await layer(settings, false)
  }
  await settings.evaluate(dialog => dialog.close())
  assert.equal(await settings.isVisible(), false)
  const result={ fullscreenCycles:20, dialogs:['settings','HUD editor'], landscape:[[844,390],[915,412],[740,360]], portrait:true,
    chromium:chrome.version(), rgbComparison:true, inputBlocked:true }
  await writeFile(process.env.ABYSS_TEST_OUTPUT ?? new URL('../reports/alpha13-raw/fullscreen.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
  console.log(JSON.stringify(result))
} finally { await chrome.close(); await server.stop() }

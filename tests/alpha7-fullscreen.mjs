import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { browser, production } from './browser-support.mjs'

const server = await production()
const chrome = await browser()
const out = new URL('../reports/screenshots-alpha7/', import.meta.url)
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
  await page.goto(server.url, { waitUntil: 'domcontentloaded' })
  await page.locator('[data-enter=lab]').click()
  await page.locator('.hud [data-page=settings]').click()
  const settings = page.locator('.settings')
  const button = settings.locator('[data-action=fullscreen]')
  await layer(settings, false)
  const normal = await settings.screenshot({ animations: 'disabled' })
  for (let i = 0; i < 20; i++) {
    await button.click()
    await layer(settings, true)
    if (i === 0) {
      const png = await settings.screenshot({ path: new URL('fullscreen-settings.png', out).pathname, animations: 'disabled' })
      assert.ok(png.length > 5000 && normal.length > 5000)
      await settings.locator('[data-action=hud-edit]').click()
      const editor = page.locator('.hud-editor-dialog')
      await layer(editor, true)
      await editor.screenshot({ path: new URL('fullscreen-hud-editor.png', out).pathname })
      await editor.evaluate(dialog => dialog.close())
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
  console.log(JSON.stringify({ fullscreenCycles: 20, dialogs: ['settings', 'HUD editor'], landscape: [[844,390],[740,360]], portrait: true }))
} finally { await chrome.close(); await server.stop() }

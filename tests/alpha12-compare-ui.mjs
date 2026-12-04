// Alpha.12 item comparison in the production UI (local Abyss): bag items and merchant stock show
// selected vs equipped with real values. Prepared local IndexedDB character (alpha9 fixture + two bag items).
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { browser, production } from './browser-support.mjs'
import { archiveFixture, putArchive } from './alpha9-browser-fixtures.mjs'

const chromium = await browser()
const out = new URL('../reports/screenshots-alpha12/item-compare/', import.meta.url)
await mkdir(out, { recursive: true })
const result = { fixture: 'alpha9 archive fixture plus a longsword and plate armour in the bag', checks: [], issues: [] }
const app = await production(process.cwd())
const page = await chromium.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
page.on('pageerror', error => result.issues.push(error.message))
const modal = page.locator('dialog.rpg-dialog:modal')
try {
  await page.goto(app.url + '/?capture&persist', { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => Boolean(window.abyss))
  const { archive, character } = archiveFixture()
  character.bag.push({ id: 'bag-longsword', template: 'longsword', durability: 100 }, { id: 'bag-plate', template: 'plate', durability: 100 })
  await putArchive(page, archive)
  await page.locator('.menu [data-page=characters]').first().click()
  await modal.locator('[data-rpg=gear]').first().click({ timeout: 25_000 })
  const card = modal.locator('.item-card[data-item-template=longsword]').first()
  await card.locator('summary').click()
  const sword = await card.locator('.item-compare').textContent()
  assert.match(sword, /Hafif vuruş hasarı · \d+ → \d+/)
  assert.match(sword, /Menzil · [\d,]+ m → 1,92 m/)
  result.checks.push('bag longsword: ' + sword.replace(/\s+/g, ' ').trim())
  await card.screenshot({ path: new URL('bag-longsword.png', out).pathname })
  const plate = modal.locator('.item-card[data-item-template=plate]').first()
  await plate.locator('summary').click()
  const armour = await plate.locator('.item-compare').textContent()
  assert.match(armour, /Fiziksel savunma · [\d,]+ → [\d,]+ ▲/)
  result.checks.push('bag plate: ' + armour.replace(/\s+/g, ' ').trim())
  await plate.screenshot({ path: new URL('bag-plate.png', out).pathname })
  await page.screenshot({ path: new URL('bag-844x390.png', out).pathname })
  // Merchant stock compares against what is equipped too (Abyss camp station).
  await modal.locator('[data-rpg=camp]').first().click({ timeout: 25_000 }).catch(async () => {
    await page.keyboard.press('Escape'); await page.locator('.menu [data-page=characters]').first().click(); await modal.locator('[data-rpg=camp]').first().click()
  })
  await page.waitForFunction(() => window.abyss.state().mode === 'abyss')
  await page.evaluate(() => window.abyss.campLocation('merchant'))
  await page.keyboard.press('e')
  await modal.getByRole('heading', { name: /Tüccar/ }).first().waitFor()
  const stock = modal.locator('.item-card[data-compared]').first()
  await stock.locator('summary').click()
  const sale = (await stock.locator('.item-compare').textContent()).replace(/\s+/g, ' ').trim()
  assert.match(sale, /Kuşanılanla kıyas|Kıyas ·/)
  result.checks.push('merchant stock ' + await stock.getAttribute('data-item-template') + ': ' + sale)
  await stock.screenshot({ path: new URL('merchant-stock.png', out).pathname })
  assert.deepEqual(result.issues, [])
  await writeFile(new URL('result.json', out), JSON.stringify(result, null, 2) + '\n')
  console.log(JSON.stringify(result, null, 1))
} finally { await page.close(); await app.stop(); await chromium.close() }

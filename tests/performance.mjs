import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { devices } from 'playwright-core'
import { browser, production } from './browser-support.mjs'

const baseline = process.env.ABYSS_BASELINE_DIR
if (!baseline) throw new Error('Set ABYSS_BASELINE_DIR to the built alpha.1 checkout.')
const engine = await browser()
const result = { browser: engine.version(), driver: 'ANGLE SwiftShader', samples: [] }
try {
  for (const [name, directory, version] of [['alpha.1', resolve(baseline), '0.1.0-alpha.1'],
    ['alpha.2', process.cwd(), '0.1.0-alpha.2']]) {
    const server = await production(directory)
    try {
      assert.equal((await (await fetch(server.url + '/health')).json()).version, version)
      for (const spec of [
        { key: 'desktop-medium', viewport: { width: 1120, height: 630 }, mobile: false },
        { key: 'android-low', viewport: { width: 844, height: 390 }, mobile: true }
      ]) {
        const page = await engine.newPage({ ...(spec.mobile ? devices['Pixel 7'] : {}), viewport: spec.viewport, deviceScaleFactor: 1 })
        try {
          await page.goto(server.url + '/?capture')
          await page.waitForFunction(() => Boolean(window.abyss))
          await page.evaluate(() => {
            window.abyss.compare(true)
            document.querySelector('[data-enter="lab"]').click()
          })
          const collect = async () => {
            const values = []
            for (let i = 0; i < 4; i++) {
              await page.waitForTimeout(850)
              const snapshot = await page.locator('#app').getAttribute('data-metrics')
              if (snapshot) values.push(JSON.parse(snapshot))
            }
            return values
          }
          await page.waitForTimeout(1800)
          const steady = await collect()
          await page.evaluate(() => window.abyss.compare(false))
          const active = await collect()
          assert.ok(steady.length >= 3 && active.length >= 3)
          result.samples.push({ version: name, condition: spec.key, steady, active })
          console.log(name, spec.key, steady.at(-1), active.at(-1))
        } finally { await page.close() }
      }
    } finally { await server.stop() }
  }
  await writeFile(new URL('../reports/performance-p2.json', import.meta.url), JSON.stringify(result, null, 2) + '\n')
} finally { await engine.close() }

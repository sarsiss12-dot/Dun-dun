import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { devices } from 'playwright-core'
import { browser, production } from './browser-support.mjs'

const baseline = process.env.ABYSS_BASELINE_DIR
if (!baseline) throw new Error('Set ABYSS_BASELINE_DIR to the built Alpha.12 checkout.')
const engine = await browser()
const viewport = { width: 844, height: 390 }
const sampleMs = Math.min(60_000,Math.max(9_000,Number(process.env.ABYSS_PERF_SAMPLE_MS)||9_000))
const lowOnly = process.env.ABYSS_PERF_LOW_ONLY==='1'
const evidence = process.env.ABYSS_TEST_OUTPUT??new URL(lowOnly?'../reports/alpha13-raw/render-low.json':'../reports/alpha13-raw/render.json', import.meta.url)
const result = { browser: engine.version(), driver: 'ANGLE SwiftShader', viewport, deviceScaleFactor: 1,
  sampleMs, scene: 'Kül Mahzeni, frozen field state, same spawn, Painted Fantasy Grimdark B', samples: [] }

async function scenario(server, version, profile, camera) {
  const page = await engine.newPage({ ...devices['Pixel 7'], viewport, deviceScaleFactor: 1 })
  try {
    await page.goto(server.url + '/?capture',{waitUntil:'domcontentloaded',timeout:60_000})
    await page.waitForFunction(() => Boolean(window.abyss))
    await page.evaluate(() => {
      window.abyss.compare(true)
      document.querySelector('[data-enter=lab]').click()
      document.querySelector('.hud [data-page=settings]').click()
    })
    await page.evaluate(({profile,camera})=>{
      for(const [key,value] of [['profile',profile],['cameraDistance','3.45'],['shoulderOffset','0.53'],['cameraMode',camera.toLowerCase()]]){
        const control=document.querySelector('.settings [data-setting='+key+']')
        control.value=value
        control.dispatchEvent(new Event('change',{bubbles:true}))
      }
      document.querySelector('.settings [data-close]').click()
    },{profile,camera})
    if(camera==='FPS')await page.waitForFunction(()=>window.abyss.state().cameraBlend>=.96,null,{timeout:60_000})
    await page.waitForTimeout(1000)
    const values = await page.evaluate(async ms => {
      const frames = [], data = []
      const start = await new Promise(resolve => requestAnimationFrame(resolve))
      let old = start, previousMetrics
      const end = start + ms
      while (old < end || frames.length < 4) {
        const at = await new Promise(resolve => requestAnimationFrame(resolve))
        frames.push(at - old)
        old = at
        const values = document.querySelector('#app').dataset.metrics
        if (values && values !== previousMetrics) { data.push(JSON.parse(values)); previousMetrics = values }
      }
      const { memory,tick,camera } = window.abyss.state()
      return { frames,data,memory,tick,viewPosition:camera }
    }, sampleMs)
    const frameMs = values.frames.sort((a, b) => a - b)
    const median = frameMs[Math.floor(frameMs.length / 2)], p95 = frameMs[Math.ceil(frameMs.length * .95) - 1]
    const row = { version, profile, camera, medianMs: +median.toFixed(2), p95Ms: +p95.toFixed(2),
      fpsFromMedian: +(1000 / median).toFixed(2), p99Ms:+frameMs[Math.ceil(frameMs.length*.99)-1].toFixed(2),durationMs: +frameMs.reduce((a,b)=>a+b,0).toFixed(2), ...values, frames: frameMs }
    assert.ok(row.frames.length > 2 && row.frames.every(ms => ms > 0) && row.data.length > 0)
    result.samples.push(row)
    await writeFile(evidence, JSON.stringify(result,null,2)+'\n')
    console.log(version, profile, camera, row.fpsFromMedian, row.p95Ms, row.data.at(-1))
  } finally { await page.close() }
}

try {
  for (const [version, directory] of [['0.1.0-alpha.12', resolve(baseline)], ['0.1.0-alpha.13', process.cwd()]]) {
    const server = await production(directory)
    try {
      assert.equal((await (await fetch(server.url + '/health')).json()).version, version)
      for (const profile of lowOnly?['low']:['low','medium','high','ultra']) {
        await scenario(server, version, profile, 'TPS')
        await scenario(server, version, profile, 'FPS')
      }
    } finally { await server.stop() }
  }
  await writeFile(evidence, JSON.stringify(result, null, 2) + '\n')
} finally { await engine.close() }

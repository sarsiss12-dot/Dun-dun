import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { browser, production } from './browser-support.mjs'

const server = await production()
let engine
const fail = []
const state = page => page.evaluate(() => window.abyss.state())
const button = (page, name) => page.getByRole('button', { name, exact: true })
const wait = (page, predicate, arg) => page.waitForFunction(predicate, arg, { timeout: 35_000 })
async function open(width, height) {
  const page = await engine.newPage({ viewport: { width, height } })
  page.on('pageerror', e => fail.push(e.message))
  await page.goto(server.url + '/?capture')
  await wait(page, () => Boolean(window.abyss))
  await button(page, 'Ayarlar').click()
  await page.getByLabel('Grafik profili').selectOption('low')
  await button(page, 'Kapat').click()
  return page
}
async function lobby(page) {
  await button(page, 'Multiplayer').click()
  await button(page, 'Odaya katıl').click()
  await wait(page, () => window.abyss.state().mode === 'online')
}

try {
  engine = await browser()
  const p1 = await open(480, 270)
  const p2 = await open(480, 270)
  await lobby(p1)
  await lobby(p2)
  await wait(p1, () => window.abyss.state().actors.length === 2)
  await wait(p2, () => window.abyss.state().actors.length === 2)
  const moving = (await state(p1)).actors[0]
  await p1.keyboard.down('w')
  await wait(p2, ({ id, z }) => window.abyss.state().actors.some(a => a.id === id && a.z < z - .38), moving)
  await p1.keyboard.up('w')
  await p1.close()
  await wait(p2, () => window.abyss.state().actors.length === 1)
  await p2.close()
  console.log('Two Chromium clients saw same-room movement and the peer leave.')

  const page = await open(800, 450)
  await button(page, 'Grafik Laboratuvarı').click()
  await button(page, 'Arcane Fantasy').click()
  await page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    const stream = canvas.captureStream(15)
    const type = 'video/webm;codecs=vp8'
    const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 1_300_000 })
    const pieces = []
    recorder.ondataavailable = e => pieces.push(e.data)
    window.stopRecording = () => new Promise(resolve => {
      recorder.onstop = async () => {
        stream.getTracks().forEach(track => track.stop())
        const blob = new Blob(pieces, { type })
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.readAsDataURL(blob)
      }
      recorder.stop()
    })
    recorder.start()
  })
  await page.keyboard.press('q')
  await wait(page, () => {
    const { player, actors } = window.abyss.state()
    return Math.hypot(actors[0].x - player.x, actors[0].z - player.z) < 2.55
  })
  await page.keyboard.press('f')
  await wait(page, () => window.abyss.state().player.hp < 116 || window.abyss.state().actors[0].hp < 85)
  await wait(page, () => window.abyss.state().player.action === 'idle')
  await page.keyboard.press('Space')
  await wait(page, () => window.abyss.state().player.action === 'dodge')
  await page.waitForTimeout(2200)
  const video = await page.evaluate(() => window.stopRecording())
  assert.equal(video.slice(0, 15), 'data:video/webm')
  await writeFile(new URL('../reports/gameplay.webm', import.meta.url), Buffer.from(video.split(',')[1], 'base64'))
  assert.deepEqual(fail, [])
  console.log('Gameplay WebM recorded from the production WebGL canvas.')
} finally {
  await engine?.close()
  await server.stop()
}

import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { browser, production } from './browser-support.mjs'

const server = await production()
let engine
const fail = []
const state = page => page.evaluate(() => window.abyss.state())
const click = (page, name) => page.getByRole('button', { name, exact: true }).evaluate(el => el.click())
const wait = (page, predicate, arg) => page.waitForFunction(predicate, arg, { timeout: 35_000 })
async function open(width, height) {
  const page = await engine.newPage({ viewport: { width, height }, hasTouch: true })
  page.on('pageerror', e => fail.push(e.message))
  page.on('console', message => { if (message.type() === 'error') fail.push(message.text()) })
  await page.goto(server.url + '/?capture')
  await wait(page, () => Boolean(window.abyss))
  return page
}
async function lobby(page, room) {
  await click(page, 'Multiplayer')
  if (room) await page.locator('input[name=room]').fill(room)
  await click(page, room ? 'Odaya katıl' : 'Oda oluştur')
  await wait(page, () => Boolean(window.abyss.state().room))
}

try {
  engine = await browser()
  const p1 = await open(480, 270)
  const p2 = await open(480, 270)
  await lobby(p1)
  await lobby(p2, (await state(p1)).room)
  await wait(p1, () => window.abyss.state().members.length === 2)
  await click(p1, 'Hazırım')
  await click(p2, 'Hazırım')
  await wait(p1, () => !document.querySelector('[data-action=start]').disabled)
  await click(p1, 'Başlat')
  await wait(p1, () => window.abyss.state().mode === 'online')
  await wait(p2, () => window.abyss.state().mode === 'online')
  const first = await state(p1)
  const moving = first.actors.find(actor => actor.id === first.members[0].id)
  await p1.keyboard.down('w')
  await wait(p2, ({ id, z }) => window.abyss.state().actors.some(a => a.id === id && a.z < z - .38), moving)
  await p1.keyboard.up('w')
  await click(p1, 'Ana menü')
  await p1.close()
  await wait(p2, () => window.abyss.state().members.length === 1)
  await p2.close()
  console.log('Two Chromium clients saw same-room movement and the peer leave.')

  const page = await open(720, 405)
  await click(page, 'Grafik Laboratuvarı')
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
  await page.keyboard.press('v')
  await wait(page, () => window.abyss.state().cameraBlend > .99)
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
  await writeFile(new URL('../reports/gameplay-alpha5.webm', import.meta.url), Buffer.from(video.split(',')[1], 'base64'))
  assert.deepEqual(fail, [])
  console.log('Gameplay WebM recorded from the production WebGL canvas.')
} finally {
  await engine?.close()
  await server.stop()
}

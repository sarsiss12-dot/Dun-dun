import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'

export const screenshots = new URL('../reports/screenshots-alpha13/regression/', import.meta.url)
export async function production(cwd = process.cwd(), environment = {}) {
  const child = spawn(process.execPath, ['dist/server/server/index.js'], { cwd, env: { ...process.env, ...environment, PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit'] })
  let buffer = ''
  const port = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => { child.kill(); reject(new Error('Production server startup timeout')) }, 10_000)
    child.stdout.setEncoding('utf8').on('data', chunk => {
      buffer += chunk
      const match = buffer.match(/0\.0\.0\.0:(\d+)/)
      if (match) { clearTimeout(timeout); resolve(match[1]) }
    })
    child.once('error', error => { clearTimeout(timeout); reject(error) })
    child.once('exit', code => { clearTimeout(timeout); reject(new Error('Production server exited ' + code)) })
  })
  return { url: 'http://127.0.0.1:' + port, async stop(signal = 'SIGTERM') {
    if (child.exitCode !== null || child.signalCode !== null) return [child.exitCode, child.signalCode]
    const exit = once(child, 'exit')
    child.kill(signal)
    return exit
  } }
}
export async function browser() {
  await mkdir(screenshots, { recursive: true })
  return chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-webgl', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--enable-precise-memory-info'] })
}

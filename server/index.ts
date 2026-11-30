import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { extname, isAbsolute, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PROTOCOL } from '../shared/protocol/messages.js'
import { VERSION } from '../shared/configuration/version.js'
import { Database } from './persistence/database.js'
import { profileApi } from './persistence/profile-api.js'
import { sockets } from './networking/socket.js'

const persistentPath = process.env.ABYSS_DB_PATH
const postgresUrl = process.env.DATABASE_URL
if (postgresUrl && persistentPath) throw new Error('Yalnızca bir kalıcı depolama yapılandırın.')
if (persistentPath && !isAbsolute(persistentPath)) throw new Error('ABYSS_DB_PATH mutlak bir yol olmalı.')
const database = postgresUrl ? new Database(postgresUrl, 'postgres') : persistentPath ? new Database(persistentPath) : undefined
void database?.ready.catch(() => console.error('Kalıcı depolama kullanılamıyor.'))
const assets = fileURLToPath(new URL('../../client/', import.meta.url))
const MIME: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json; charset=utf-8' }
const server = createServer(async (request, response) => {
  response.setHeader('X-Content-Type-Options', 'nosniff')
  let pathname: string
  try { pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname) }
  catch { response.writeHead(400).end(); return }
  if (pathname.startsWith('/api/')) { await profile(pathname, request, response); return }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }
  if (pathname === '/health') {
    response.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      .end(request.method === 'HEAD' ? undefined : JSON.stringify({ status: 'ok', version: VERSION, protocol: PROTOCOL, persistence: database?.available ? 'ready' : database ? 'unavailable' : 'temporary' }))
    return
  }
  const path = resolve(assets, '.' + (pathname === '/' ? '/index.html' : pathname))
  if (!path.startsWith(resolve(assets) + sep) || !MIME[extname(path)]) { response.writeHead(404).end(); return }
  try {
    const metadata = await stat(path)
    if (!metadata.isFile()) { response.writeHead(404).end(); return }
    response.writeHead(200, { 'Content-Type': MIME[extname(path)], 'Content-Length': metadata.size,
      'Cache-Control': pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache' })
    if (request.method === 'HEAD') response.end()
    else createReadStream(path).on('error', () => response.destroy()).pipe(response)
  } catch { response.writeHead(404).end() }
})
const { stop, revoke } = sockets(server, database)
const profile = profileApi(database, revoke)
server.listen(Number(process.env.PORT ?? 3000), '0.0.0.0', () => {
  const address = server.address()
  console.log('Dun & Dun: Abyss listening on 0.0.0.0:' + (typeof address === 'object' ? address?.port : address))
})
function shutdown() {
  const parked=stop()
  server.close(error => { if (error) process.exitCode = 1; void parked.finally(()=>database?.close()) })
}
process.once('SIGTERM', shutdown)
process.once('SIGINT', shutdown)

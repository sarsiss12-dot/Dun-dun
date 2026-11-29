import { dungeonOptions } from '../../shared/world/dungeon-options.js'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { appearance, RACES, type Race } from '../../shared/rpg/races.js'
import { validName } from '../../shared/rpg/save.js'
import { isRootKit } from '../../shared/characters/kit.js'
import type { Database } from './database.js'

const token = (value: unknown): value is string => typeof value === 'string' && /^[\w-]{43}$/.test(value)
export function profileSession(request: IncomingMessage) {
  const value = /(?:^|;\s*)abyss_session=([^;]+)/.exec(request.headers.cookie ?? '')?.[1]
  return token(value) ? value : undefined
}
const sessionCookie = (request: IncomingMessage, session = '') =>
  'abyss_session=' + session + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + (session ? 2592000 : 0) +
    (request.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '')

async function body(request: IncomingMessage) {
  if (!request.headers['content-type']?.startsWith('application/json')) throw new Error('Invalid content type')
  let size = 0
  const chunks = []
  for await (const chunk of request) {
    size += chunk.length
    if (size > 2048) throw new Error('Payload too large')
    chunks.push(chunk)
  }
  const parsed = JSON.parse(Buffer.concat(chunks).toString())
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Invalid JSON')
  return parsed as Record<string, unknown>
}

export function profileApi(database: Database | undefined, revoke: (session: string) => void) {
  const limits = new Map<string, { until: number; count: number }>()
  return async (path: string, request: IncomingMessage, response: ServerResponse) => {
    const json = (code: number, value: object, cookie?: string) => response.writeHead(code, {
      'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...(cookie ? { 'Set-Cookie': cookie } : {})
    }).end(JSON.stringify(value))
    if (!database) { json(503, { error: 'temporary' }); return }
    const method = request.method
    const session = profileSession(request)
    const origin = request.headers.origin
    if (origin && origin !== 'https://' + request.headers.host && origin !== 'http://' + request.headers.host) {
      json(403, { error: 'origin' }); return
    }
    try {
      if (method === 'GET' && path === '/api/profile') {
        const records = session && await database.call('list', session)
        if (!records || !session) json(401, { error: 'session' })
        else json(200, { characters: records, worlds:await database.call('worlds',session), expeditions:await database.call('activeExpeditions',session) })
        return
      }
      const now = Date.now(), address = request.socket.remoteAddress ?? ''
      for (const [key,limit] of limits) if (limit.until <= now) limits.delete(key)
      const limit = limits.get(address) ?? { until: now + 60_000, count: 0 }
      limits.set(address, limit)
      if (++limit.count > 24) { json(429, { error: 'rate' }); return }
      if (method === 'POST' && path === '/api/profile') {
        if (session && await database.call('list', session)) { json(409, { error: 'session' }); return }
        const created = await database.call('signup')
        json(201, { recovery: created.recovery }, sessionCookie(request, created.session))
      } else if (method === 'POST' && path === '/api/session') {
        const input = await body(request).catch(() => undefined)
        if (!token(input?.recovery)) { json(400, { error: 'input' }); return }
        const renewed = await database.call('signIn', input.recovery, session)
        if (!renewed) { json(401, { error: 'session' }); return }
        if (session) revoke(session)
        json(200, { ok: true }, sessionCookie(request, renewed))
      } else if (method === 'DELETE' && path === '/api/session') {
        if (session) { await database.call('revoke', session); revoke(session) }
        json(200, { ok: true }, sessionCookie(request))
      } else if (method === 'POST' && path === '/api/worlds') {
        if (!session || !await database.call('list',session)) { json(401,{error:'session'}); return }
        const input = await body(request).catch(() => undefined)
        if (!input || !validName(input.name) || (input.seed !== undefined &&
            (typeof input.seed !== 'number' || !Number.isSafeInteger(input.seed) || input.seed < 0 || input.seed > 0xffffffff))) {
          json(400,{error:'input'}); return
        }
        const world = await database.call('createWorld',session,{ name:input.name, seed:input.seed as number | undefined, options:dungeonOptions(input.options) })
        if (!world) json(409,{error:'worlds'})
        else json(201,world)
      } else if (method === 'POST' && path === '/api/characters') {
        if (!session || !await database.call('list', session)) { json(401, { error: 'session' }); return }
        const input = await body(request).catch(() => undefined)
        if (!input || !validName(input.name) || !isRootKit(input.root) || typeof input.race !== 'string' || !Object.hasOwn(RACES, input.race)) {
          json(400, { error: 'input' }); return
        }
        const created = await database.call('create', session, { name: input.name, root: input.root, race: input.race as Race, look: appearance(input.look) })
        if (!created) json(409, { error: 'slots' })
        else json(201, created)
      } else json(404, { error: 'path' })
    } catch { if (!response.destroyed) json(503, { error: 'storage' }) }
  }
}

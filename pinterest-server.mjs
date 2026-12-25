import { randomBytes, randomUUID } from 'node:crypto'
import { createServer } from 'node:http'

try { process.loadEnvFile() } catch { /* Optional local .env file */ }

const port = Number(process.env.PINTEREST_SERVER_PORT || 8790)
const clientId = process.env.PINTEREST_CLIENT_ID || ''
const clientSecret = process.env.PINTEREST_CLIENT_SECRET || ''
const redirectUri = process.env.PINTEREST_REDIRECT_URI || `http://localhost:${port}/auth/pinterest/callback`
const appOrigin = process.env.LIFESYNC_APP_ORIGIN || 'http://localhost:5173'
const sessions = new Map()
const states = new Map()

const sendJson = (res, status, body) => {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(JSON.stringify(body))
}

function sessionFor(req, create = false) {
  const raw = req.headers.cookie || ''
  const match = raw.match(/(?:^|;\s*)lifesync_pinterest_session=([a-f0-9-]+)/)
  if (match && sessions.has(match[1])) return { id: match[1], value: sessions.get(match[1]) }
  if (!create) return null
  const id = randomUUID()
  const value = { accessToken: '', refreshToken: '', expiresAt: 0 }
  sessions.set(id, value)
  return { id, value }
}

async function tokenFor(session) {
  if (!session?.refreshToken) throw new Error('Connect Pinterest to continue.')
  if (session.expiresAt > Date.now() + 60_000) return session.accessToken
  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64')
  const form = new URLSearchParams({ grant_type: 'refresh_token', refresh_token: session.refreshToken, scope: 'boards:read,pins:read' })
  const response = await fetch('https://api.pinterest.com/v5/oauth/token', { method: 'POST', headers: { authorization: `Basic ${credentials}`, 'content-type': 'application/x-www-form-urlencoded' }, body: form })
  const data = await response.json()
  if (!response.ok || !data.access_token) throw new Error(data.message || 'Pinterest sign-in expired. Please connect again.')
  session.accessToken = data.access_token
  session.refreshToken = data.refresh_token || session.refreshToken
  session.expiresAt = Date.now() + Math.max(60, Number(data.expires_in || 2_592_000)) * 1000
  return session.accessToken
}

async function pinterestGet(session, path, query = {}) {
  const token = await tokenFor(session)
  const url = new URL(`https://api.pinterest.com/v5${path}`)
  for (const [key, value] of Object.entries(query)) if (value) url.searchParams.set(key, value)
  const response = await fetch(url, { headers: { authorization: `Bearer ${token}`, accept: 'application/json' } })
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || `Pinterest returned ${response.status}.`)
  return data
}

async function allItems(session, path) {
  const items = []
  let bookmark = ''
  do {
    const data = await pinterestGet(session, path, { page_size: '100', bookmark })
    items.push(...(Array.isArray(data.items) ? data.items : []))
    bookmark = data.bookmark || ''
  } while (bookmark && items.length < 5000)
  return items
}

const pruneExpiredStates = () => {
  const now = Date.now()
  for (const [key, expiry] of states.entries()) {
    if (expiry < now) states.delete(key)
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || `127.0.0.1:${port}`}`)
  pruneExpiredStates()
  try {
    if (req.method === 'GET' && url.pathname === '/health') return sendJson(res, 200, { ok: true })
    if (req.method === 'GET' && url.pathname === '/api/pinterest/status') {
      const current = sessionFor(req)
      return sendJson(res, 200, { configured: Boolean(clientId && clientSecret), connected: Boolean(current?.value.refreshToken) })
    }
    if (req.method === 'GET' && url.pathname === '/auth/pinterest') {
      if (!clientId || !clientSecret) return sendJson(res, 503, { error: 'Add Pinterest developer app credentials to the local .env file first.' })
      if (states.size > 100) pruneExpiredStates()
      const state = randomBytes(24).toString('hex')
      states.set(state, Date.now() + 10 * 60_000)
      const auth = new URL('https://www.pinterest.com/oauth/')
      auth.searchParams.set('client_id', clientId)
      auth.searchParams.set('redirect_uri', redirectUri)
      auth.searchParams.set('response_type', 'code')
      auth.searchParams.set('scope', 'boards:read,pins:read')
      auth.searchParams.set('state', state)
      res.writeHead(302, { location: auth.toString(), 'cache-control': 'no-store' })
      return res.end()
    }
    if (req.method === 'GET' && url.pathname === '/auth/pinterest/callback') {
      const state = url.searchParams.get('state') || ''
      const expiry = state ? states.get(state) : undefined
      if (state) states.delete(state)
      if (!expiry || expiry < Date.now()) return sendJson(res, 400, { error: 'Pinterest sign-in expired. Start the connection again.' })
      if (url.searchParams.has('error')) return res.writeHead(302, { location: `${appOrigin}/pinterest?pinterest=cancelled` }).end()
      const code = url.searchParams.get('code')
      if (!code || !clientId || !clientSecret) return sendJson(res, 400, { error: 'Pinterest did not return an authorization code.' })
      const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64')
      const form = new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirectUri })
      const response = await fetch('https://api.pinterest.com/v5/oauth/token', { method: 'POST', headers: { authorization: `Basic ${credentials}`, 'content-type': 'application/x-www-form-urlencoded' }, body: form })
      const data = await response.json()
      if (!response.ok || !data.access_token) return sendJson(res, 502, { error: data.message || 'Pinterest could not finish signing in.' })
      const current = sessionFor(req, true)
      current.value.accessToken = data.access_token
      current.value.refreshToken = data.refresh_token || ''
      current.value.expiresAt = Date.now() + Math.max(60, Number(data.expires_in || 2_592_000)) * 1000
      res.writeHead(302, { location: `${appOrigin}/pinterest?pinterest=connected`, 'set-cookie': `lifesync_pinterest_session=${current.id}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000`, 'cache-control': 'no-store' })
      return res.end()
    }
    if (req.method === 'POST' && url.pathname === '/api/pinterest/disconnect') {
      const current = sessionFor(req)
      if (current) sessions.delete(current.id)
      res.writeHead(200, { 'set-cookie': 'lifesync_pinterest_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0', 'cache-control': 'no-store' })
      return res.end(JSON.stringify({ connected: false }))
    }
    const current = sessionFor(req)
    if (req.method === 'GET' && url.pathname === '/api/pinterest/boards') {
      if (!current?.value.refreshToken) return sendJson(res, 401, { error: 'Connect Pinterest first.' })
      return sendJson(res, 200, { items: await allItems(current.value, '/boards') })
    }
    const boardMatch = url.pathname.match(/^\/api\/pinterest\/boards\/(\d+)\/pins$/)
    if (req.method === 'GET' && boardMatch) {
      if (!current?.value.refreshToken) return sendJson(res, 401, { error: 'Connect Pinterest first.' })
      return sendJson(res, 200, { items: await allItems(current.value, `/boards/${boardMatch[1]}/pins`) })
    }
    return sendJson(res, 404, { error: 'Not found.' })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Pinterest connection failed.'
    return sendJson(res, 500, { error: message })
  }
})

server.listen(port, '127.0.0.1', () => console.log(`LifeSync Pinterest bridge ready at http://127.0.0.1:${port}`))

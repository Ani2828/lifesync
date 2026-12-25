export type LifeSyncUser = { id: string; email?: string; user_metadata?: { username?: string; display_name?: string } }
export type LifeSyncSession = { access_token: string; refresh_token: string; expires_at: number; user: LifeSyncUser }
export type LifeSyncProfile = { id: string; username: string; display_name: string }
export type FriendRequest = { id: string; sender_id: string; recipient_id: string; created_at: string; status: string }
export type Friendship = { user_low: string; user_high: string }
type UserDataRecord = { data_key: string; data: unknown }

const sessionKey = 'lifesync-account-session'
const baseUrl = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '')
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''
export const isSupabaseConfigured = () => Boolean(baseUrl && anonKey)
export const readSession = (): LifeSyncSession | null => {
  try { return JSON.parse(localStorage.getItem(sessionKey) || 'null') as LifeSyncSession | null } catch { return null }
}
export const saveSession = (session: LifeSyncSession | null) => {
  if (session) localStorage.setItem(sessionKey, JSON.stringify(session))
  else localStorage.removeItem(sessionKey)
}

async function authRequest(path: string, body: Record<string, unknown>) {
  const response = await fetch(`${baseUrl}/auth/v1/${path}`, { method: 'POST', headers: { apikey: anonKey, 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const data = await response.json() as { access_token?: string; refresh_token?: string; expires_in?: number; user?: LifeSyncUser; msg?: string; message?: string; error_description?: string }
  if (!response.ok) throw new Error(data.msg || data.message || data.error_description || 'Account request failed.')
  if (!data.access_token || !data.user) return null
  const session = { access_token: data.access_token, refresh_token: data.refresh_token || '', expires_at: Date.now() + Number(data.expires_in || 3600) * 1000, user: data.user }
  saveSession(session)
  return session
}

export const signIn = (email: string, password: string) => authRequest('token?grant_type=password', { email, password })
export const signUp = (email: string, password: string, username: string, displayName: string) => authRequest('signup', { email, password, data: { username, display_name: displayName } })

async function liveAccessToken() {
  const session = readSession()
  if (!session) throw new Error('Please sign in to your LifeSync account.')
  if (session.expires_at > Date.now() + 60_000) return session.access_token
  const updated = await authRequest('token?grant_type=refresh_token', { refresh_token: session.refresh_token })
  if (!updated) { saveSession(null); throw new Error('Your LifeSync session expired. Please sign in again.') }
  return updated.access_token
}

export async function databaseRequest<T>(tablePath: string, options: { method?: string; body?: unknown; prefer?: string } = {}): Promise<T> {
  const token = await liveAccessToken()
  const headers: Record<string, string> = { apikey: anonKey, authorization: `Bearer ${token}`, accept: 'application/json' }
  if (options.body !== undefined) headers['content-type'] = 'application/json'
  if (options.prefer) headers.prefer = options.prefer
  const response = await fetch(`${baseUrl}/rest/v1/${tablePath}`, { method: options.method || 'GET', headers, body: options.body === undefined ? undefined : JSON.stringify(options.body) })
  const data = await response.json().catch(() => null) as { message?: string; details?: string; hint?: string } | T | null
  if (!response.ok) {
    const error = data && typeof data === 'object' && 'message' in data ? data as { message?: string; details?: string; hint?: string } : null
    throw new Error(error?.message || error?.details || 'Could not sync LifeSync data.')
  }
  return data as T
}

export const respondToFriendRequest = (requestId: string, response: 'accepted' | 'declined') =>
  databaseRequest<null>('rpc/lifesync_respond_friend_request', { method: 'POST', body: { request_id: requestId, response } })

const ownerKey = 'lifesync-cloud-owner-id'
const syncApprovalKey = 'lifesync-cloud-sync-approved'
const isAppDataKey = (key: string) => /^lifesync-[a-z0-9-]{1,80}$/.test(key) && key !== sessionKey && key !== ownerKey && key !== syncApprovalKey
let cloudStorageInstalled = false
let applyingCloudData = false
let flushTimer: ReturnType<typeof setTimeout> | undefined
let flushing: Promise<void> = Promise.resolve()

// These prefixes never match isAppDataKey, so they stay on this device.
const pendingName = (id: string) => `ls-pending:${id}`
const readPending = (id: string): string[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(pendingName(id)) || '[]')
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}
const writePending = (id: string, keys: string[]) => localStorage.setItem(pendingName(id), JSON.stringify(keys))
const appData = () => Object.fromEntries(Object.keys(localStorage).filter(isAppDataKey).map(key => [key, localStorage.getItem(key) as string]))

/** Sends unsent edits one at a time. A key stays queued until the server accepts it. */
function flush(userId: string) {
  if (!userId) return flushing
  flushing = flushing.then(async () => {
    for (const key of readPending(userId)) {
      if (readSession()?.user.id !== userId || localStorage.getItem(ownerKey) !== userId) return
      const raw = localStorage.getItem(key)
      try {
        if (raw === null) {
          await databaseRequest<null>(`user_data?data_key=eq.${encodeURIComponent(key)}`, { method: 'DELETE' })
        } else {
          let parsed: unknown
          try {
            parsed = JSON.parse(raw)
          } catch {
            // Remove unparseable entry from queue so it cannot block all other keys.
            writePending(userId, readPending(userId).filter(item => item !== key))
            console.warn(`Skipped invalid JSON for sync key ${key}`)
            continue
          }
          await databaseRequest<null>('user_data?on_conflict=user_id%2Cdata_key', {
            method: 'POST', body: { user_id: userId, data_key: key, data: parsed },
            prefer: 'resolution=merge-duplicates,return=minimal',
          })
        }
        if (localStorage.getItem(key) === raw) writePending(userId, readPending(userId).filter(item => item !== key))
      } catch (error) {
        console.error(`LifeSync cloud save failed for ${key}, will retry:`, error)
      }
    }
  }).catch(error => console.error('LifeSync cloud save failed, will retry:', error))
  return flushing
}

function queue(key: string) {
  const userId = readSession()?.user.id
  if (applyingCloudData || !userId || !isAppDataKey(key) || localStorage.getItem(ownerKey) !== userId) return
  writePending(userId, [...new Set([...readPending(userId), key])])
  clearTimeout(flushTimer)
  flushTimer = setTimeout(() => void flush(userId), 500)
}

function installCloudStorageSync() {
  if (cloudStorageInstalled) return
  cloudStorageInstalled = true
  const originalSetItem = Storage.prototype.setItem
  const originalRemoveItem = Storage.prototype.removeItem
  Storage.prototype.setItem = function (key: string, value: string) {
    const changed = this === window.localStorage && this.getItem(key) !== String(value)
    originalSetItem.call(this, key, value)
    if (changed) queue(key)
  }
  Storage.prototype.removeItem = function (key: string) {
    const existed = this === window.localStorage && this.getItem(key) !== null
    originalRemoveItem.call(this, key)
    if (existed) queue(key)
  }
  const flushCurrent = () => {
    const liveId = readSession()?.user.id
    if (liveId && localStorage.getItem(ownerKey) === liveId) void flush(liveId)
  }
  window.addEventListener('online', flushCurrent)
  setInterval(flushCurrent, 30_000)
}

/** Gives each account its own local data: the previous account's is set aside, not deleted. */
function switchLocalAccount(userId: string) {
  const previous = localStorage.getItem(ownerKey)
  if (previous && previous !== userId) {
    const old = appData()
    localStorage.setItem(`ls-stash:${previous}`, JSON.stringify(old))
    Object.keys(old).forEach(key => localStorage.removeItem(key))
    try {
      const mine = JSON.parse(localStorage.getItem(`ls-stash:${userId}`) || '{}') as Record<string, string>
      Object.entries(mine).forEach(([key, value]) => localStorage.setItem(key, value))
    } catch { /* ignore malformed stash */ }
  }
  localStorage.setItem(ownerKey, userId)
}

/** Stashes the current account's data and clears active lifesync-* keys on sign-out for privacy. */
export function clearLocalAccountData(userId?: string) {
  const owner = userId || localStorage.getItem(ownerKey) || ''
  const snapshot = appData()
  if (owner && Object.keys(snapshot).length > 0) {
    try {
      localStorage.setItem(`ls-stash:${owner}`, JSON.stringify(snapshot))
    } catch { /* ignore quota errors when stashing on sign-out */ }
  }
  applyingCloudData = true
  try {
    Object.keys(snapshot).forEach(key => localStorage.removeItem(key))
    localStorage.removeItem(ownerKey)
  } finally {
    applyingCloudData = false
  }
}

export const hasSyncConsent = (userId: string) => localStorage.getItem(syncApprovalKey) === userId || localStorage.getItem(`ls-consent:${userId}`) === 'true'
export const giveSyncConsent = (userId: string) => localStorage.setItem(`ls-consent:${userId}`, 'true')

/** Runs before React reads localStorage. */
export async function initializeCloudData() {
  const session = readSession()
  if (!session || typeof window === 'undefined') return
  const userId = session.user.id
  // Older versions stored 'true' for the whole browser; it counts only for the data's owner.
  if (localStorage.getItem(syncApprovalKey) === 'true' && localStorage.getItem(ownerKey) === userId) giveSyncConsent(userId)
  switchLocalAccount(userId)
  if (!isSupabaseConfigured() || !hasSyncConsent(userId)) return

  const loadedName = `ls-loaded:${userId}`
  const loadedBefore = localStorage.getItem(loadedName) === 'true'
  // Don't queue screen defaults on a device that has never loaded this account.
  if (loadedBefore) installCloudStorageSync()
  await flush(userId)

  const remote = await databaseRequest<UserDataRecord[]>('user_data?select=data_key,data')
  const unsent = new Set(readPending(userId))
  if (!loadedBefore) localStorage.setItem(`ls-backup:${userId}`, JSON.stringify(appData()))
  applyingCloudData = true
  for (const row of remote) if (!unsent.has(row.data_key)) localStorage.setItem(row.data_key, JSON.stringify(row.data))
  applyingCloudData = false

  const remoteKeys = new Set(remote.map(row => row.data_key))
  writePending(userId, [...new Set([...unsent, ...Object.keys(appData()).filter(key => !remoteKeys.has(key))])])
  localStorage.setItem(loadedName, 'true')
  installCloudStorageSync()
  await flush(userId)
}

export type LifeSyncUser = {
  id: string
  email?: string
  user_metadata?: {
    username?: string
    display_name?: string
    full_name?: string
    name?: string
    avatar_url?: string
  }
}
export type LifeSyncSession = { access_token: string; refresh_token: string; expires_at: number; user: LifeSyncUser }
export type LifeSyncProfile = { id: string; username: string; display_name: string }
export type FriendRequest = { id: string; sender_id: string; recipient_id: string; created_at: string; status: string }
export type Friendship = { user_low: string; user_high: string }
export type SyncState = 'local' | 'syncing' | 'synced' | 'offline' | 'error'
type UserDataRecord = { data_key: string; data: unknown }

const sessionKey = 'lifesync-account-session'
const oauthErrorKey = 'ls-oauth-error'
const baseUrl = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '')
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''
const syncListeners = new Set<(state: SyncState) => void>()
let currentSyncState: SyncState = 'local'

const notifySyncState = (next: SyncState) => {
  currentSyncState = next
  syncListeners.forEach(listener => listener(next))
}

export const getSyncState = (): SyncState => currentSyncState
export const subscribeSyncStatus = (listener: (state: SyncState) => void) => {
  syncListeners.add(listener)
  listener(currentSyncState)
  return () => { syncListeners.delete(listener) }
}

export const getUserDisplayLabel = (user?: LifeSyncUser | null) => {
  const meta = user?.user_metadata
  return (
    meta?.display_name ||
    meta?.full_name ||
    meta?.name ||
    meta?.username ||
    user?.email?.split('@')[0] ||
    'LifeSync Account'
  )
}

export const hasPlaceholderSupabaseConfig = () =>
  /your-project\.supabase\.co/i.test(baseUrl) || /your_supabase_publishable_or_anon_key/i.test(anonKey)

export const isSupabaseConfigured = () =>
  Boolean(baseUrl && anonKey && /^https?:\/\//i.test(baseUrl) && !hasPlaceholderSupabaseConfig())
export const readSession = (): LifeSyncSession | null => {
  try { return JSON.parse(localStorage.getItem(sessionKey) || 'null') as LifeSyncSession | null } catch { return null }
}
export const saveSession = (session: LifeSyncSession | null) => {
  if (session) localStorage.setItem(sessionKey, JSON.stringify(session))
  else localStorage.removeItem(sessionKey)
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('lifesync:session-changed'))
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

/** Starts Supabase Google OAuth and returns to /settings so sync consent & account status load cleanly. */
export function startGoogleSignIn() {
  if (!isSupabaseConfigured()) throw new Error('Connect Supabase first to sign in with Google.')
  const redirectTo = `${window.location.origin}/settings`
  window.location.href = `${baseUrl}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirectTo)}`
}

export function hasOAuthError(): boolean {
  try {
    return Boolean(sessionStorage.getItem(oauthErrorKey))
  } catch {
    return false
  }
}

export function consumeOAuthError(): string {
  try {
    const value = sessionStorage.getItem(oauthErrorKey) || ''
    if (value) sessionStorage.removeItem(oauthErrorKey)
    return value
  } catch {
    return ''
  }
}

/** Captures Supabase OAuth tokens returned in the URL hash after Google Sign-In. */
export async function captureOAuthSessionFromUrl(): Promise<LifeSyncSession | null> {
  if (typeof window === 'undefined' || !isSupabaseConfigured()) return null
  const searchParams = new URLSearchParams(window.location.search)
  const hashRaw = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : ''
  const hashParams = new URLSearchParams(hashRaw)

  const oauthError =
    hashParams.get('error_description') ||
    searchParams.get('error_description') ||
    hashParams.get('error') ||
    searchParams.get('error')
  if (oauthError) {
    const friendly = /provider is not enabled|unsupported provider/i.test(oauthError)
      ? 'Google Sign-In is not enabled yet in Supabase. Go to Supabase → Authentication → Providers → Google, toggle it ON, and add your Google Client ID & Secret.'
      : oauthError
    try { sessionStorage.setItem(oauthErrorKey, friendly) } catch { /* ignore storage errors */ }
    searchParams.delete('error')
    searchParams.delete('error_description')
    const nextSearch = searchParams.toString()
    window.history.replaceState({}, document.title, `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`)
    return null
  }

  const pkceCode = searchParams.get('code')
  const accessToken = hashParams.get('access_token')
  if (!accessToken) {
    if (pkceCode) {
      try {
        sessionStorage.setItem(
          oauthErrorKey,
          'Supabase returned a PKCE code (?code=...) instead of a session token. In Supabase Auth settings or client setup, switch to Implicit flow or let us enable the official Supabase JS SDK.',
        )
      } catch { /* ignore */ }
      searchParams.delete('code')
      const nextSearch = searchParams.toString()
      window.history.replaceState({}, document.title, `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`)
    }
    return null
  }
  const refreshToken = hashParams.get('refresh_token') || ''
  const expiresIn = Number(hashParams.get('expires_in') || 3600)

  try {
    const response = await fetch(`${baseUrl}/auth/v1/user`, {
      headers: { apikey: anonKey, authorization: `Bearer ${accessToken}` },
    })
    if (!response.ok) throw new Error('Could not load your Google account profile.')
    const user = (await response.json()) as LifeSyncUser
    const session: LifeSyncSession = {
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_at: Date.now() + expiresIn * 1000,
      user,
    }
    saveSession(session)
    return session
  } catch (error) {
    try {
      sessionStorage.setItem(
        oauthErrorKey,
        error instanceof Error ? error.message : 'Google sign-in could not finish. Please try again.',
      )
    } catch { /* ignore */ }
    return null
  } finally {
    const nextSearch = searchParams.toString()
    window.history.replaceState({}, document.title, `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`)
  }
}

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
    const pending = readPending(userId)
    if (!pending.length) {
      if (hasSyncConsent(userId)) notifySyncState(navigator.onLine ? 'synced' : 'offline')
      return
    }
    if (!navigator.onLine) {
      notifySyncState('offline')
      return
    }
    notifySyncState('syncing')
    let hadError = false
    for (const key of pending) {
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
        hadError = true
        console.error(`LifeSync cloud save failed for ${key}, will retry:`, error)
      }
    }
    notifySyncState(hadError ? 'error' : 'synced')
  }).catch(error => {
    notifySyncState('error')
    console.error('LifeSync cloud save failed, will retry:', error)
  })
  return flushing
}

function queue(key: string) {
  const userId = readSession()?.user.id
  if (applyingCloudData || !userId || !isAppDataKey(key) || localStorage.getItem(ownerKey) !== userId) return
  writePending(userId, [...new Set([...readPending(userId), key])])
  notifySyncState('syncing')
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
  window.addEventListener('offline', () => {
    const liveId = readSession()?.user.id
    if (liveId && hasSyncConsent(liveId)) notifySyncState('offline')
  })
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
    notifySyncState('local')
  }
}

export const hasSyncConsent = (userId: string) => localStorage.getItem(syncApprovalKey) === userId || localStorage.getItem(`ls-consent:${userId}`) === 'true'
export const hasDeclinedSyncConsent = (userId: string) => localStorage.getItem(`ls-consent-declined:${userId}`) === 'true'
export const giveSyncConsent = (userId: string) => {
  localStorage.setItem(`ls-consent:${userId}`, 'true')
  localStorage.removeItem(`ls-consent-declined:${userId}`)
}
export const declineSyncConsent = (userId: string) => {
  localStorage.setItem(`ls-consent-declined:${userId}`, 'true')
}

/** Runs before React reads localStorage. */
export async function initializeCloudData() {
  if (typeof window === 'undefined') return
  await captureOAuthSessionFromUrl()
  const session = readSession()
  if (!session) {
    notifySyncState('local')
    return
  }
  const userId = session.user.id
  // Older versions stored 'true' for the whole browser; it counts only for the data's owner.
  if (localStorage.getItem(syncApprovalKey) === 'true' && localStorage.getItem(ownerKey) === userId) giveSyncConsent(userId)
  switchLocalAccount(userId)
  if (!isSupabaseConfigured() || !hasSyncConsent(userId)) {
    notifySyncState('local')
    return
  }

  const loadedName = `ls-loaded:${userId}`
  const loadedBefore = localStorage.getItem(loadedName) === 'true'
  // Don't queue screen defaults on a device that has never loaded this account.
  if (loadedBefore) installCloudStorageSync()
  await flush(userId)

  notifySyncState('syncing')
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

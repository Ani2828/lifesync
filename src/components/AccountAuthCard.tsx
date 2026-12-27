import { useEffect, useState } from 'react'
import { ArrowRight, Cloud, CloudOff, LogOut, RefreshCw, ShieldCheck, UserCheck } from 'lucide-react'
import {
  clearLocalAccountData,
  consumeOAuthError,
  declineSyncConsent,
  getUserDisplayLabel,
  giveSyncConsent,
  hasDeclinedSyncConsent,
  hasPlaceholderSupabaseConfig,
  hasSyncConsent,
  isSupabaseConfigured,
  readSession,
  saveSession,
  signIn,
  signUp,
  startGoogleSignIn,
  subscribeSyncStatus,
  type LifeSyncSession,
  type SyncState,
} from '../lib/supabase'

function GoogleMark() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  )
}

export default function AccountAuthCard({
  onOpenFriends,
}: {
  onOpenFriends?: () => void
}) {
  const [session, setSession] = useState<LifeSyncSession | null>(() => readSession())
  const [syncState, setSyncState] = useState<SyncState>('local')
  const [pendingConsentUserId, setPendingConsentUserId] = useState(() => {
    const current = readSession()
    if (!current || !isSupabaseConfigured()) return ''
    return !hasSyncConsent(current.user.id) && !hasDeclinedSyncConsent(current.user.id) ? current.user.id : ''
  })
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [message, setMessage] = useState(() => consumeOAuthError())
  const [messageTone, setMessageTone] = useState<'info' | 'success' | 'error'>(() => (message ? 'error' : 'info'))

  const configured = isSupabaseConfigured()
  const userId = session?.user.id || ''
  const syncEnabled = Boolean(userId && hasSyncConsent(userId))

  const showMessage = (text: string, tone: 'info' | 'success' | 'error' = 'info') => {
    setMessage(text)
    setMessageTone(tone)
  }

  useEffect(() => subscribeSyncStatus(setSyncState), [])

  useEffect(() => {
    const syncAuth = () => {
      const next = readSession()
      setSession(next)
      if (next && isSupabaseConfigured() && !hasSyncConsent(next.user.id) && !hasDeclinedSyncConsent(next.user.id)) {
        setPendingConsentUserId(next.user.id)
      }
      const err = consumeOAuthError()
      if (err) showMessage(err, 'error')
    }
    window.addEventListener('lifesync:session-changed', syncAuth)
    return () => window.removeEventListener('lifesync:session-changed', syncAuth)
  }, [])

  async function submitAuth(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAuthBusy(true)
    setMessage('')
    try {
      const result =
        authMode === 'signin'
          ? await signIn(email.trim(), password)
          : await signUp(email.trim(), password, username.trim().toLowerCase(), displayName.trim())
      if (result) {
        setSession(result)
        showMessage('Welcome to your LifeSync account.', 'success')
        const id = result.user.id
        if (!hasSyncConsent(id) && !hasDeclinedSyncConsent(id)) {
          setPendingConsentUserId(id)
          return
        }
        window.location.reload()
      } else {
        showMessage('Account created. Check your email to confirm, then sign in here.', 'success')
      }
    } catch (error) {
      showMessage(error instanceof Error ? error.message : 'Could not complete account setup.', 'error')
    } finally {
      setAuthBusy(false)
    }
  }

  function handleGoogleSignIn() {
    setMessage('')
    try {
      startGoogleSignIn()
    } catch (error) {
      showMessage(error instanceof Error ? error.message : 'Could not start Google sign-in.', 'error')
    }
  }

  function resolveSyncConsent(enableSync: boolean) {
    if (pendingConsentUserId) {
      if (enableSync) giveSyncConsent(pendingConsentUserId)
      else declineSyncConsent(pendingConsentUserId)
    }
    setPendingConsentUserId('')
    window.location.reload()
  }

  function signOut() {
    const previousId = session?.user.id
    saveSession(null)
    clearLocalAccountData(previousId)
    setSession(null)
    window.location.reload()
  }

  const accountLabel = getUserDisplayLabel(session?.user)
  const syncLabel = !syncEnabled
    ? 'Local only'
    : syncState === 'syncing'
      ? 'Syncing…'
      : syncState === 'offline'
        ? 'Offline'
        : syncState === 'error'
          ? 'Sync retrying'
          : 'Synced'

  return (
    <article className="panel settings-card settings-account-card" id="account">
      <div className="settings-card-head">
        <div>
          <span className="section-kicker">
            <UserCheck size={12} /> ACCOUNT &amp; CLOUD SYNC
          </span>
          <h2>
            {!configured
              ? 'Connect Supabase for accounts & sync'
              : session
                ? 'Your LifeSync account'
                : authMode === 'signup'
                  ? 'Create your account'
                  : 'Sign in to your account'}
          </h2>
          <p>
            {!configured
              ? 'Accounts, cloud progress sync, and friend requests require a Supabase project with Row Level Security.'
              : session
                ? 'Manage Google or email sign-in, cloud backup consent, and your privacy settings.'
                : 'Sign in with Google or email so your progress, XP, worlds, and friends stay tied to your account.'}
          </p>
        </div>
        {session && (
          <span className={`sync-status-pill is-${!syncEnabled ? 'local' : syncState}`}>
            {syncEnabled ? (
              syncState === 'syncing' ? (
                <RefreshCw size={12} />
              ) : syncState === 'offline' ? (
                <CloudOff size={12} />
              ) : (
                <Cloud size={12} />
              )
            ) : (
              <CloudOff size={12} />
            )}{' '}
            {syncLabel}
          </span>
        )}
      </div>

      {!configured ? (
        <div className="settings-setup-body">
          {hasPlaceholderSupabaseConfig() && (
            <p className="connection-status is-error" role="alert">
              Your environment still uses placeholder values (<code>your-project.supabase.co</code>). Replace{' '}
              <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in Vercel with your real Supabase
              Project URL and anon/publishable key, then Redeploy.
            </p>
          )}
          <ol className="settings-setup-list">
            <li>Create a Supabase project and run <code>supabase/schema.sql</code> in the SQL Editor.</li>
            <li>Enable <strong>Google</strong> under Authentication → Providers and add your site URL to Redirect URLs.</li>
            <li>Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to Vercel / your private <code>.env</code> file.</li>
          </ol>
          <small className="settings-setup-note">
            Never expose a Supabase service-role key or Google client secret in frontend code.
          </small>
        </div>
      ) : !session ? (
        <div className="settings-auth-body">
          <button type="button" className="google-auth-btn" onClick={handleGoogleSignIn}>
            <GoogleMark />
            <span>Continue with Google</span>
          </button>
          <div className="auth-divider">
            <span>or with email</span>
          </div>
          <form className="connection-auth-form settings-auth-form" onSubmit={submitAuth}>
            {authMode === 'signup' && (
              <>
                <label>
                  Username
                  <input
                    required
                    minLength={3}
                    maxLength={24}
                    pattern="[A-Za-z0-9_]{3,24}"
                    autoComplete="username"
                    value={username}
                    onChange={event => setUsername(event.target.value)}
                    placeholder="e.g. alex_m"
                  />
                  <small>3–24 letters, numbers, or underscores.</small>
                </label>
                <label>
                  Display name
                  <input
                    required
                    maxLength={50}
                    autoComplete="name"
                    value={displayName}
                    onChange={event => setDisplayName(event.target.value)}
                    placeholder="Your name"
                  />
                </label>
              </>
            )}
            <label>
              Email
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={event => setEmail(event.target.value)}
                placeholder="you@example.com"
              />
            </label>
            <label>
              Password
              <input
                required
                type="password"
                minLength={8}
                autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={event => setPassword(event.target.value)}
                placeholder="At least 8 characters"
              />
            </label>
            <button className="primary-action" type="submit" disabled={authBusy}>
              {authBusy ? 'Working…' : authMode === 'signup' ? 'Create account' : 'Sign in'} <ArrowRight size={14} />
            </button>
          </form>
          <button
            type="button"
            className="connection-auth-switch"
            onClick={() => {
              setAuthMode(mode => (mode === 'signup' ? 'signin' : 'signup'))
              setMessage('')
            }}
          >
            {authMode === 'signup' ? 'Already have an account? Sign in' : 'Need an account? Sign up'}
          </button>
        </div>
      ) : (
        <div className="settings-signedin-body">
          <div className="connection-account-bar settings-account-bar">
            <span className="person-avatar">{accountLabel.slice(0, 1).toUpperCase()}</span>
            <div className="settings-account-meta">
              <strong>{accountLabel}</strong>
              <small>
                {session.user.user_metadata?.username
                  ? `@${session.user.user_metadata.username}`
                  : session.user.email || 'Signed in'}
                {session.user.user_metadata?.username && session.user.email ? ` · ${session.user.email}` : ''}
              </small>
            </div>
            <div className="settings-account-actions">
              {!syncEnabled && (
                <button
                  type="button"
                  className="health-primary"
                  onClick={() => setPendingConsentUserId(userId)}
                >
                  Enable sync
                </button>
              )}
              {onOpenFriends && (
                <button type="button" className="health-secondary" onClick={onOpenFriends}>
                  Friends &amp; groups <ArrowRight size={13} />
                </button>
              )}
              <button type="button" className="settings-signout-btn" onClick={signOut}>
                <LogOut size={13} /> Sign out
              </button>
            </div>
          </div>
          <p className="settings-privacy-note">
            <ShieldCheck size={13} strokeWidth={1.9} />
            <span>
              Journal, money, health, and unshared plans stay private to your account via Supabase Row Level Security. Signing out clears active data on this device.
            </span>
          </p>
        </div>
      )}

      {message && (
        <p className={`connection-status is-${messageTone}`} role={messageTone === 'error' ? 'alert' : 'status'}>
          {message}
        </p>
      )}

      {pendingConsentUserId && (
        <div className="modal-backdrop settings-consent-backdrop">
          <div className="task-modal" role="dialog" aria-modal="true" aria-labelledby="sync-consent-title">
            <div className="modal-heading">
              <div>
                <span className="section-kicker">
                  <ShieldCheck size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} /> PRIVACY &amp; SYNC
                </span>
                <h2 id="sync-consent-title">Sync your progress across devices?</h2>
              </div>
            </div>
            <p style={{ margin: '0 0 12px', fontSize: 13, lineHeight: 1.55, color: 'var(--muted)' }}>
              Turn on cloud sync to back up your tasks, habits, XP level, growing world, health logs, money entries,
              books, journal notes, reminders, goals, vision board, and Pinterest assignments to your private Supabase
              account. Row Level Security ensures only your account can read them.
            </p>
            <p style={{ margin: '0 0 16px', fontSize: 12, color: 'var(--muted)' }}>
              You can also keep those modules local on this device and still use friends and shared plans.
            </p>
            <div className="modal-buttons">
              <button type="button" className="cancel-button" onClick={() => resolveSyncConsent(false)}>
                Keep local only
              </button>
              <button type="button" className="save-button" onClick={() => resolveSyncConsent(true)}>
                Enable cloud sync <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  )
}

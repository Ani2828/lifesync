import { useEffect, useState } from 'react'
import { ArrowRight, CalendarCheck, Check, Cloud, CloudOff, Heart, Mail, Plus, RefreshCw, ShieldCheck, Target, Trash2, Users } from 'lucide-react'
import {
  clearLocalAccountData, consumeOAuthError, databaseRequest, declineSyncConsent, getUserDisplayLabel,
  hasDeclinedSyncConsent, hasPlaceholderSupabaseConfig, hasSyncConsent, giveSyncConsent, isSupabaseConfigured, readSession,
  respondToFriendRequest, saveSession, signIn, signUp, startGoogleSignIn, subscribeSyncStatus,
  type FriendRequest, type Friendship, type LifeSyncProfile, type LifeSyncSession, type SyncState,
} from './lib/supabase'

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

type PendingRequest = FriendRequest & { profile?: LifeSyncProfile }
type GroupActivity = { id: number | string; title: string; date: string; done: boolean; ownerId?: string; sharedWith?: string[] }
type SharedGoal = { id: number | string; title: string; target: number; progress: number; streak: number; checkedDate: string; ownerId?: string; sharedWith?: string[] }
const saved = <T,>(key: string, fallback: T): T => { try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback } catch { return fallback } }
const localDate = () => { const date = new Date(); return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10) }

export default function ConnectionsPage() {
  const [session, setSession] = useState<LifeSyncSession | null>(() => readSession())
  const [syncState, setSyncState] = useState<SyncState>('local')
  const [pendingConsentUserId, setPendingConsentUserId] = useState(() => {
    const current = readSession()
    if (!current || !isSupabaseConfigured()) return ''
    return !hasSyncConsent(current.user.id) && !hasDeclinedSyncConsent(current.user.id) ? current.user.id : ''
  })
  const [confirmRemoveId, setConfirmRemoveId] = useState('')
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [message, setMessage] = useState(() => consumeOAuthError())
  const [messageTone, setMessageTone] = useState<'info' | 'success' | 'error'>(() => (message ? 'error' : 'info'))
  const showMessage = (text: string, tone: 'info' | 'success' | 'error' = 'info') => { setMessage(text); setMessageTone(tone) }
  const [friendName, setFriendName] = useState('')
  const [friends, setFriends] = useState<LifeSyncProfile[]>([])
  const [incoming, setIncoming] = useState<PendingRequest[]>([])
  const [outgoing, setOutgoing] = useState<PendingRequest[]>([])
  const [loadingConnections, setLoadingConnections] = useState(false)
  const [connectionRefresh, setConnectionRefresh] = useState(0)
  const [activities, setActivities] = useState<GroupActivity[]>(() => saved('lifesync-group-activities', []))
  const [goals, setGoals] = useState<SharedGoal[]>(() => saved('lifesync-shared-goals', []))
  const [activityTitle, setActivityTitle] = useState('')
  const [activityDate, setActivityDate] = useState(localDate())
  const [goalTitle, setGoalTitle] = useState('')
  const [goalTarget, setGoalTarget] = useState(7)
  const [shareActivity, setShareActivity] = useState(false)
  const [shareGoal, setShareGoal] = useState(false)
  const configured = isSupabaseConfigured()
  const userId = session?.user.id || ''
  const syncEnabled = Boolean(userId && hasSyncConsent(userId))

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
  useEffect(() => localStorage.setItem('lifesync-group-activities', JSON.stringify(activities)), [activities])
  useEffect(() => localStorage.setItem('lifesync-shared-goals', JSON.stringify(goals)), [goals])
  useEffect(() => {
    if (!session) { setFriends([]); setIncoming([]); setOutgoing([]); return }
    let active = true
    async function loadConnections() {
      if (connectionRefresh === 0) setLoadingConnections(true)
      try {
        const [friendRows, incomingRows, outgoingRows] = await Promise.all([
          databaseRequest<Friendship[]>(`friendships?or=(user_low.eq.${userId},user_high.eq.${userId})&select=user_low,user_high`),
          databaseRequest<FriendRequest[]>(`friend_requests?recipient_id=eq.${userId}&status=eq.pending&select=id,sender_id,recipient_id,status,created_at&order=created_at.desc`),
          databaseRequest<FriendRequest[]>(`friend_requests?sender_id=eq.${userId}&status=eq.pending&select=id,sender_id,recipient_id,status,created_at&order=created_at.desc`),
        ])
        const ids = [...new Set([...friendRows.flatMap(row => [row.user_low, row.user_high]), ...incomingRows.map(row => row.sender_id), ...outgoingRows.map(row => row.recipient_id)].filter(id => id !== userId))]
        const profiles = ids.length ? await databaseRequest<LifeSyncProfile[]>(`profiles?id=in.(${ids.join(',')})&select=id,username,display_name`) : []
        if (!active) return
        setFriends(profiles.filter(profile => friendRows.some(row => row.user_low === profile.id || row.user_high === profile.id)))
        setIncoming(incomingRows.map(request => ({ ...request, profile: profiles.find(profile => profile.id === request.sender_id) })))
        setOutgoing(outgoingRows.map(request => ({ ...request, profile: profiles.find(profile => profile.id === request.recipient_id) })))
      } catch (error) { if (active) showMessage(error instanceof Error ? error.message : 'Could not load your connections.', 'error') }
      finally { if (active) setLoadingConnections(false) }
    }
    void loadConnections()
    return () => { active = false }
  }, [userId, connectionRefresh, session])
  useEffect(() => {
    if (!session) return
    let active = true
    async function loadSharedPlans() {
      try {
        const [activityRows, goalRows] = await Promise.all([
          databaseRequest<Array<{ id: string; owner_id: string; title: string; activity_date: string; done: boolean; shared_with: string[] }>>('group_activities?select=id,owner_id,title,activity_date,done,shared_with&order=created_at.desc'),
          databaseRequest<Array<{ id: string; owner_id: string; title: string; target: number; progress: number; streak: number; checked_date: string | null; shared_with: string[] }>>('shared_goals?select=id,owner_id,title,target,progress,streak,checked_date,shared_with&order=created_at.desc'),
        ])
        const mine = await databaseRequest<Array<{ goal_id: string }>>(`goal_checkins?select=goal_id&user_id=eq.${userId}&day=eq.${localDate()}`)
        const checked = new Set(mine.map(row => row.goal_id))
        if (!active) return
        setActivities(current => {
          const shared = activityRows.map(row => ({ id: row.id, ownerId: row.owner_id, title: row.title, date: row.activity_date, done: row.done, sharedWith: row.shared_with }))
          return [...shared, ...current.filter(item => typeof item.id === 'number')]
        })
        setGoals(current => {
          const shared = goalRows.map(row => ({ id: row.id, ownerId: row.owner_id, title: row.title, target: row.target, progress: row.progress, streak: row.streak, checkedDate: checked.has(row.id) ? localDate() : '', sharedWith: row.shared_with }))
          return [...shared, ...current.filter(item => typeof item.id === 'number')]
        })
      } catch (error) { if (active) showMessage(error instanceof Error ? error.message : 'Could not load shared plans.', 'error') }
    }
    void loadSharedPlans()
    return () => { active = false }
  }, [userId, connectionRefresh, session])
  useEffect(() => {
    if (!userId) return
    const timer = window.setInterval(() => setConnectionRefresh(value => value + 1), 20_000)
    return () => window.clearInterval(timer)
  }, [userId])

  async function submitAuth(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setAuthBusy(true); setMessage('')
    try {
      const result = authMode === 'signin' ? await signIn(email.trim(), password) : await signUp(email.trim(), password, username.trim().toLowerCase(), displayName.trim())
      if (result) {
        setSession(result)
        showMessage('Welcome to your LifeSync circle.', 'success')
        const id = result.user.id
        if (!hasSyncConsent(id) && !hasDeclinedSyncConsent(id)) {
          setPendingConsentUserId(id)
          return
        }
        window.location.reload()
      }
      else showMessage('Account created. Check your email to confirm, then sign in here.', 'success')
    } catch (error) { showMessage(error instanceof Error ? error.message : 'Could not complete account setup.', 'error') }
    finally { setAuthBusy(false) }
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

  async function sendFriendRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!session || !friendName.trim()) return
    const handle = friendName.trim().replace(/^@/, '').toLowerCase()
    if (!/^[a-z0-9_]{3,24}$/.test(handle)) { showMessage('Enter a LifeSync username: 3–24 letters, numbers, or underscores.', 'error'); return }
    showMessage('Searching the LifeSync community…', 'info')
    try {
      const matches = await databaseRequest<LifeSyncProfile[]>(`profiles?username=eq.${encodeURIComponent(handle)}&select=id,username,display_name&limit=1`)
      const profile = matches[0]
      if (!profile) throw new Error(`No LifeSync user found for @${handle}. Check the username and try again.`)
      if (profile.id === userId) throw new Error('That’s your own username—try a friend’s handle.')
      if (friends.some(friend => friend.id === profile.id)) throw new Error(`You and @${handle} are already connected.`)
      if ([...incoming, ...outgoing].some(request => request.sender_id === profile.id || request.recipient_id === profile.id)) throw new Error(`There’s already a pending request with @${handle}.`)
      await databaseRequest<FriendRequest[]>('friend_requests', { method: 'POST', body: { sender_id: userId, recipient_id: profile.id, status: 'pending' }, prefer: 'return=representation' })
      setFriendName(''); showMessage(`Friend request sent to ${profile.display_name || `@${profile.username}`}.`, 'success'); setConnectionRefresh(value => value + 1)
    } catch (error) { showMessage(error instanceof Error ? error.message : 'Could not send that request.', 'error') }
  }

  async function answerRequest(request: PendingRequest, response: 'accepted' | 'declined') {
    try { await respondToFriendRequest(request.id, response); setMessage(response === 'accepted' ? `You and @${request.profile?.username || 'your friend'} are connected!` : 'Friend request declined.'); setConnectionRefresh(value => value + 1) }
    catch (error) { showMessage(error instanceof Error ? error.message : 'Could not update the request.', 'error') }
  }

  async function removeFriend(friend: LifeSyncProfile) {
    const [low, high] = [userId, friend.id].sort()
    setConfirmRemoveId('')
    try { await databaseRequest<null>(`friendships?user_low=eq.${low}&user_high=eq.${high}`, { method: 'DELETE' }); showMessage(`@${friend.username} was removed from your circle.`, 'info'); setConnectionRefresh(value => value + 1) }
    catch (error) { showMessage(error instanceof Error ? error.message : 'Could not remove this friend.', 'error') }
  }

  function signOut() {
    const previousId = session?.user.id
    saveSession(null)
    clearLocalAccountData(previousId)
    setSession(null)
    setFriends([])
    setIncoming([])
    setOutgoing([])
    setActivities([])
    setGoals([])
    window.location.reload()
  }

  async function addActivity(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!activityTitle.trim()) return
    try {
      const rows = await databaseRequest<Array<{ id: string; owner_id: string; title: string; activity_date: string; done: boolean; shared_with: string[] }>>('group_activities', { method: 'POST', body: { owner_id: userId, title: activityTitle.trim(), activity_date: activityDate, shared_with: shareActivity ? friends.map(friend => friend.id) : [] }, prefer: 'return=representation' })
      const row = rows[0]
      setActivities(current => [{ id: row.id, ownerId: row.owner_id, title: row.title, date: row.activity_date, done: row.done, sharedWith: row.shared_with }, ...current])
      setActivityTitle(''); setShareActivity(false); setMessage(shareActivity && friends.length ? 'Activity shared with your friends.' : 'Activity saved to your LifeSync account.')
    } catch (error) { showMessage(error instanceof Error ? error.message : 'Could not save this activity.', 'error') }
  }
  async function toggleActivity(activity: GroupActivity) {
    const done = !activity.done
    try {
      if (typeof activity.id === 'string') await databaseRequest<null>('rpc/lifesync_set_shared_activity', { method: 'POST', body: { activity_id: activity.id, completed: done } })
      setActivities(current => current.map(item => item.id === activity.id ? { ...item, done } : item))
    } catch (error) { showMessage(error instanceof Error ? error.message : 'Could not update this activity.', 'error') }
  }
  async function deleteActivity(activity: GroupActivity) {
    try {
      if (typeof activity.id === 'string') await databaseRequest<null>(`group_activities?id=eq.${activity.id}`, { method: 'DELETE' })
      setActivities(current => current.filter(item => item.id !== activity.id))
    } catch (error) { showMessage(error instanceof Error ? error.message : 'Could not remove this activity.', 'error') }
  }
  async function addGoal(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!goalTitle.trim()) return
    try {
      const rows = await databaseRequest<Array<{ id: string; owner_id: string; title: string; target: number; progress: number; streak: number; checked_date: string | null; shared_with: string[] }>>('shared_goals', { method: 'POST', body: { owner_id: userId, title: goalTitle.trim(), target: Math.max(1, goalTarget), progress: 0, streak: 0, shared_with: shareGoal ? friends.map(friend => friend.id) : [] }, prefer: 'return=representation' })
      const row = rows[0]
      setGoals(current => [{ id: row.id, ownerId: row.owner_id, title: row.title, target: row.target, progress: row.progress, streak: row.streak, checkedDate: row.checked_date || '', sharedWith: row.shared_with }, ...current])
      setGoalTitle(''); setShareGoal(false); setMessage(shareGoal && friends.length ? 'Goal shared with your friends.' : 'Goal saved to your LifeSync account.')
    } catch (error) { showMessage(error instanceof Error ? error.message : 'Could not save this goal.', 'error') }
  }
  async function checkGoal(id: number | string) {
    const goal = goals.find(item => item.id === id)
    if (!goal || goal.checkedDate === localDate()) return
    try {
      if (typeof id === 'string') { await databaseRequest<null>('rpc/lifesync_check_shared_goal', { method: 'POST', body: { goal_id: id, check_date: localDate() } }); setConnectionRefresh(value => value + 1); return }
      setGoals(current => current.map(item => {
        if (item.id !== id) return item
        const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1)
        const yesterdayKey = new Date(yesterday.getTime() - yesterday.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
        return { ...item, progress: Math.min(item.target, item.progress + 1), streak: item.checkedDate === yesterdayKey ? item.streak + 1 : 1, checkedDate: localDate() }
      }))
    } catch (error) { showMessage(error instanceof Error ? error.message : 'Could not check in to this goal.', 'error') }
  }
  async function deleteGoal(goal: SharedGoal) {
    try {
      if (typeof goal.id === 'string') await databaseRequest<null>(`shared_goals?id=eq.${goal.id}`, { method: 'DELETE' })
      setGoals(current => current.filter(item => item.id !== goal.id))
    } catch (error) { showMessage(error instanceof Error ? error.message : 'Could not remove this goal.', 'error') }
  }

  const accountLabel = getUserDisplayLabel(session?.user)
  const syncLabel = !syncEnabled ? 'Local only' : syncState === 'syncing' ? 'Syncing…' : syncState === 'offline' ? 'Offline' : syncState === 'error' ? 'Sync retrying' : 'Synced'

  return <section className="connections-page">
    <div className="connections-hero"><div><span className="eyebrow"><span className="eyebrow-line" /> ACCOUNT &amp; FRIENDS</span><h1>Account &amp; friends<span className="title-period">.</span></h1><p>Sign in with Google or email so your progress, XP, and worlds stay tied to your account.</p></div><span className="connections-hero-art"><Users size={26} strokeWidth={1.75} /></span></div>
    {!configured ? <article className="panel connection-setup-card"><span className="connection-bubble"><Users size={18} strokeWidth={1.75} /></span><span className="section-kicker">DATABASE SETUP</span><h2>Connect Supabase to enable accounts &amp; Google sign-in</h2>{hasPlaceholderSupabaseConfig() && <p className="connection-status is-error" role="alert">Your environment still uses placeholder values (<code>your-project.supabase.co</code>). Replace <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in Vercel with your real Supabase Project URL and anon/publishable key, then Redeploy.</p>}<p>Accounts, cloud progress sync, and friend requests require a Supabase project with Row Level Security.</p><ol><li>Create a Supabase project and run <code>supabase/schema.sql</code> in the SQL Editor.</li><li>Enable <strong>Google</strong> under Authentication → Providers and add your site URL to Redirect URLs.</li><li>Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to Vercel / your private <code>.env</code> file.</li></ol><small>Never expose a Supabase service-role key or Google client secret in frontend code.</small></article> : !session ? <article className="panel connection-auth-card"><div className="connection-section-head"><div><span className="section-kicker">ACCOUNT</span><h2>{authMode === 'signup' ? 'Create your account' : 'Welcome back'}</h2><p>Every person gets their own private dashboard, XP level, and saved progress.</p></div><span className="connection-bubble"><Users size={18} strokeWidth={1.75} /></span></div><button type="button" className="google-auth-btn" onClick={handleGoogleSignIn}><GoogleMark /><span>Continue with Google</span></button><div className="auth-divider"><span>or with email</span></div><form className="connection-auth-form" onSubmit={submitAuth}>{authMode === 'signup' && <><label>Username<input required minLength={3} maxLength={24} pattern="[A-Za-z0-9_]{3,24}" autoComplete="username" value={username} onChange={event => setUsername(event.target.value)} placeholder="e.g. alex_m" /><small>3–24 letters, numbers, or underscores.</small></label><label>Display name<input required maxLength={50} autoComplete="name" value={displayName} onChange={event => setDisplayName(event.target.value)} placeholder="Your name" /></label></>}<label>Email<input required type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" /></label><label>Password<input required type="password" minLength={8} autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={event => setPassword(event.target.value)} placeholder="At least 8 characters" /></label><button className="primary-action" type="submit" disabled={authBusy}>{authBusy ? 'Working…' : authMode === 'signup' ? 'Create account' : 'Sign in'} <ArrowRight size={14} /></button></form><button className="connection-auth-switch" onClick={() => { setAuthMode(mode => mode === 'signup' ? 'signin' : 'signup'); setMessage('') }}>{authMode === 'signup' ? 'Already have an account? Sign in' : 'Need an account? Sign up'}</button></article> : <>
      {pendingConsentUserId && (
        <div className="modal-backdrop">
          <div className="task-modal" role="dialog" aria-modal="true" aria-labelledby="sync-consent-title">
            <div className="modal-heading">
              <div>
                <span className="section-kicker"><ShieldCheck size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} /> PRIVACY &amp; SYNC</span>
                <h2 id="sync-consent-title">Sync your progress across devices?</h2>
              </div>
            </div>
            <p style={{ margin: '0 0 12px', fontSize: 13, lineHeight: 1.55, color: 'var(--muted)' }}>
              Turn on cloud sync to back up your tasks, habits, XP level, growing world, health logs, money entries, books, journal notes, reminders, goals, vision board, and Pinterest assignments to your private Supabase account. Row Level Security ensures only your account can read them.
            </p>
            <p style={{ margin: '0 0 16px', fontSize: 12, color: 'var(--muted)' }}>
              You can also keep those modules local on this device and still use friends and shared plans.
            </p>
            <div className="modal-buttons">
              <button type="button" className="cancel-button" onClick={() => resolveSyncConsent(false)}>Keep local only</button>
              <button type="button" className="save-button" onClick={() => resolveSyncConsent(true)}>Enable cloud sync <ArrowRight size={14} /></button>
            </div>
          </div>
        </div>
      )}
      <div className="connections-overview"><article className="panel connection-stat"><span className="section-kicker">FRIENDS</span><strong className="tabular">{friends.length}</strong><small>connected</small></article><article className="panel connection-stat"><span className="section-kicker">REQUESTS</span><strong className="tabular">{incoming.length}</strong><small>pending</small></article><article className="panel connection-stat"><span className="section-kicker">OPEN ACTIVITIES</span><strong className="tabular">{activities.filter(item => !item.done).length}</strong><small>active</small></article></div>
      <section className="panel connection-account-bar"><span className="person-avatar">{accountLabel.slice(0, 1).toUpperCase()}</span><div><strong>{accountLabel}</strong><small>{session.user.user_metadata?.username ? `@${session.user.user_metadata.username}` : session.user.email || 'Signed in'}</small></div><span className={`sync-status-pill is-${!syncEnabled ? 'local' : syncState}`}>{syncEnabled ? (syncState === 'syncing' ? <RefreshCw size={12} /> : syncState === 'offline' ? <CloudOff size={12} /> : <Cloud size={12} />) : <CloudOff size={12} />} {syncLabel}</span>{!syncEnabled && <button type="button" className="health-primary" onClick={() => setPendingConsentUserId(userId)}>Enable sync</button>}<button type="button" onClick={signOut}>Sign out</button></section>
      <div className="connections-grid"><article className="panel connection-section"><div className="connection-section-head"><div><span className="section-kicker">ADD FRIEND</span><h2>Send a request</h2><p>Search by exact username.</p></div><span className="connection-bubble"><Heart size={18} strokeWidth={1.75} /></span></div><form className="connection-inline-form" onSubmit={sendFriendRequest}><input value={friendName} onChange={event => setFriendName(event.target.value)} placeholder="@username" aria-label="Friend’s LifeSync username" maxLength={25} /><button className="health-primary" type="submit" disabled={!friendName.trim()}><Plus size={14} /> Send</button></form><p className="connection-helper">Only confirmed LifeSync accounts can receive requests.</p>{friends.length > 0 && <div className="connection-friend-list">{friends.map(friend => <div className="connection-friend" key={friend.id}><span className="person-avatar">{(friend.display_name || friend.username).slice(0, 1).toUpperCase()}</span><span className="connection-friend-name"><strong>{friend.display_name || friend.username}</strong><small>@{friend.username}</small></span>{confirmRemoveId === friend.id ? <div style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}><button type="button" className="connection-accept" onClick={() => void removeFriend(friend)} aria-label={`Confirm remove ${friend.username}`}>Remove</button><button type="button" className="connection-decline" onClick={() => setConfirmRemoveId('')} aria-label="Cancel remove">Cancel</button></div> : <button type="button" aria-label={`Remove ${friend.username}`} onClick={() => setConfirmRemoveId(friend.id)}><Trash2 size={14} /></button>}</div>)}</div>}</article>
        <article className="panel connection-section"><div className="connection-section-head"><div><span className="section-kicker">INBOX</span><h2>Friend requests</h2><p>Accept or decline incoming invites.</p></div><span className="connection-bubble"><Mail size={18} strokeWidth={1.75} /></span></div>{loadingConnections ? <p className="connection-empty-copy">Loading requests…</p> : incoming.length ? <div className="connection-activity-list">{incoming.map(request => <div className="connection-request-row" key={request.id}><span className="person-avatar">{(request.profile?.display_name || request.profile?.username || '?').slice(0, 1).toUpperCase()}</span><span><strong>{request.profile?.display_name || 'LifeSync member'}</strong><small>@{request.profile?.username || 'member'}</small></span><button className="connection-accept" onClick={() => void answerRequest(request, 'accepted')}>Accept</button><button className="connection-decline" onClick={() => void answerRequest(request, 'declined')} aria-label="Decline request">×</button></div>)}</div> : <p className="connection-empty-copy">No pending requests.</p>}{outgoing.length > 0 && <div className="connection-outgoing"><span className="section-kicker">SENT</span>{outgoing.map(request => <div key={request.id}><span>@{request.profile?.username || 'member'}</span><small>Pending</small></div>)}</div>}</article></div>
      <div className="connections-grid connection-groups"><article className="panel connection-section"><div className="connection-section-head"><div><span className="section-kicker">ACTIVITIES</span><h2>Group plans</h2><p>Private by default unless you share.</p></div><span className="connection-bubble"><CalendarCheck size={18} strokeWidth={1.75} /></span></div><form className="connection-activity-form" onSubmit={addActivity}><input value={activityTitle} onChange={event => setActivityTitle(event.target.value)} placeholder="Plan title (e.g. Study session, run)" aria-label="Activity name" maxLength={70} /><div><input type="date" value={activityDate} onChange={event => setActivityDate(event.target.value)} aria-label="Activity date" /><button className="health-primary" type="submit" disabled={!activityTitle.trim()}><Plus size={14} /> Add</button></div><label className="connection-share-toggle"><input type="checkbox" checked={shareActivity} disabled={!friends.length} onChange={event => setShareActivity(event.target.checked)} /> Share with all {friends.length} accepted {friends.length === 1 ? 'friend' : 'friends'}</label></form>{activities.length ? <div className="connection-activity-list">{activities.map(activity => <div className={`connection-activity ${activity.done ? 'activity-done' : ''}`} key={activity.id}><button className="connection-round-check" onClick={() => void toggleActivity(activity)} aria-label={activity.done ? 'Reopen activity' : 'Mark activity done'}>{activity.done ? <Check size={13} /> : null}</button><span><strong>{activity.title}</strong><small>{new Date(`${activity.date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}{activity.sharedWith?.length ? ` · Shared (${activity.sharedWith.length})` : ' · Private'}</small></span>{(!activity.ownerId || activity.ownerId === userId) && <button className="connection-delete" aria-label={`Delete ${activity.title}`} onClick={() => void deleteActivity(activity)}><Trash2 size={13} /></button>}</div>)}</div> : <p className="connection-empty-copy">No group activities yet.</p>}</article>
      <article className="panel connection-section"><div className="connection-section-head"><div><span className="section-kicker">SHARED GOALS</span><h2>Streaks &amp; check-ins</h2><p>Track shared goals with accepted friends.</p></div><span className="connection-bubble"><Target size={18} strokeWidth={1.75} /></span></div><form className="shared-goal-form" onSubmit={addGoal}><input value={goalTitle} onChange={event => setGoalTitle(event.target.value)} placeholder="Goal name" aria-label="Shared goal" maxLength={80} /><label>Target<input type="number" min="1" max="365" value={goalTarget} onChange={event => setGoalTarget(Number(event.target.value))} /></label><button className="health-primary" type="submit" disabled={!goalTitle.trim()}><Plus size={14} /> Add</button><label className="connection-share-toggle"><input type="checkbox" checked={shareGoal} disabled={!friends.length} onChange={event => setShareGoal(event.target.checked)} /> Share with all {friends.length} accepted {friends.length === 1 ? 'friend' : 'friends'}</label></form>{goals.length ? <div className="shared-goal-list">{goals.map(goal => <article className="shared-goal" key={goal.id}><div className="shared-goal-main"><span className="shared-goal-icon"><Target size={15} strokeWidth={1.75} /></span><div><h3>{goal.title}</h3><small className="tabular">{goal.progress} / {goal.target} check-ins · {goal.streak}d streak{goal.sharedWith?.length ? ` · Shared (${goal.sharedWith.length})` : ' · Private'}</small></div>{(!goal.ownerId || goal.ownerId === userId) && <button className="connection-delete" onClick={() => void deleteGoal(goal)} aria-label={`Delete goal ${goal.title}`}><Trash2 size={14} /></button>}</div><div className="health-progress-track"><span style={{ width: `${Math.min(100, goal.progress / goal.target * 100)}%` }} /></div><button className="health-secondary shared-check-in" disabled={goal.checkedDate === localDate() || goal.progress >= goal.target} onClick={() => void checkGoal(goal.id)}>{goal.checkedDate === localDate() ? 'Checked in today' : goal.progress >= goal.target ? 'Completed' : 'Check in'} <ArrowRight size={13} /></button></article>)}</div> : <div className="shared-goals-empty"><Target size={16} strokeWidth={1.75} /> <span>No shared goals yet.</span></div>}</article></div>
      <p className="connections-local-note">Activities and goals stay private until shared with accepted friends. Sync uses Supabase Row Level Security. Signing out clears active data on this device.</p>
    </>}
    {message && <p className={`connection-status is-${messageTone}`} role={messageTone === 'error' ? 'alert' : 'status'}>{message}</p>}
  </section>
}

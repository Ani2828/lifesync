import { useEffect, useState } from 'react'
import {
  ArrowRight,
  CalendarCheck,
  Check,
  Cloud,
  CloudOff,
  Heart,
  Mail,
  Plus,
  RefreshCw,
  Settings,
  Share2,
  Target,
  Trash2,
  User,
  UserPlus,
  Users,
} from 'lucide-react'
import {
  databaseRequest,
  getUserDisplayLabel,
  hasSyncConsent,
  isSupabaseConfigured,
  readSession,
  subscribeSyncStatus,
  respondToFriendRequest,
  type FriendRequest,
  type Friendship,
  type LifeSyncProfile,
  type LifeSyncSession,
  type SyncState,
} from './lib/supabase'
import ShareInviteModal, { type ShareInvitePayload } from './components/ShareInviteModal'
import {
  buildSafeSnapshot,
  DEFAULT_PROFILE_VISIBILITY,
  FriendProfileModal,
  MyProfileModal,
  type ProfileSnapshotData,
  type ProfileVisibility,
  type SharedProfileRow,
} from './components/FriendProfileModal'

type PendingRequest = FriendRequest & { profile?: LifeSyncProfile }
type GroupActivity = {
  id: number | string
  title: string
  date: string
  done: boolean
  ownerId?: string
  sharedWith?: string[]
}
type SharedGoal = {
  id: number | string
  title: string
  target: number
  progress: number
  streak: number
  checkedDate: string
  ownerId?: string
  sharedWith?: string[]
}

const saved = <T,>(key: string, fallback: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback
  } catch {
    return fallback
  }
}

const localDate = () => {
  const date = new Date()
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

function readLocalProfileStats(sharedGoalsCount: number): ProfileSnapshotData {
  const todayKey = localDate()
  const xpMap = saved<Record<string, number>>('lifesync-xp', {})
  const xp = Object.values(xpMap).reduce((sum, n) => sum + (Number.isFinite(n) ? n : 0), 0)
  const level = Math.floor(xp / 100) + 1
  const worldTheme = saved<string>('lifesync-world-theme', 'lotus')
  const habits = saved<Array<{ completedDates?: string[] }>>('lifesync-habits', [])
  const bestStreak = habits.reduce((best, h) => {
    const dates = new Set(h.completedDates ?? [])
    let s = 0
    const d = new Date()
    while (dates.has(new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10))) {
      s += 1
      d.setDate(d.getDate() - 1)
    }
    return Math.max(best, s)
  }, 0)
  const stepsMap = saved<Record<string, { value?: number }>>('lifesync-steps', {})
  const stepsToday = stepsMap[todayKey]?.value ?? 0
  const moodSaved = saved<{ date?: string; mood?: string }>('lifesync-mood', {})
  const moodToday = moodSaved.date === todayKey ? moodSaved.mood || '' : ''
  const books = saved<unknown[]>('lifesync-library-books', [])
  const tasks = saved<Array<{ date?: string; done?: boolean }>>('lifesync-tasks', [])
  const tasksDoneToday = tasks.filter(t => t.date === todayKey && t.done).length
  return {
    xp,
    level,
    worldTheme,
    habitsCount: habits.length,
    bestStreak,
    stepsToday,
    moodToday,
    booksCount: books.length,
    tasksDoneToday,
    sharedGoalsCount,
  }
}

export default function ConnectionsPage({
  setActive,
}: {
  setActive?: (page: string) => void
}) {
  const [session, setSession] = useState<LifeSyncSession | null>(() => readSession())
  const [syncState, setSyncState] = useState<SyncState>('local')
  const [confirmRemoveId, setConfirmRemoveId] = useState('')
  const [message, setMessage] = useState('')
  const [messageTone, setMessageTone] = useState<'info' | 'success' | 'error'>('info')
  const showMessage = (text: string, tone: 'info' | 'success' | 'error' = 'info') => {
    setMessage(text)
    setMessageTone(tone)
  }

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
  const [shareActivity, setShareActivity] = useState(true)
  const [shareGoal, setShareGoal] = useState(true)
  const [sharePayload, setSharePayload] = useState<ShareInvitePayload | null>(null)

  const [myProfileOpen, setMyProfileOpen] = useState(false)
  const [viewingFriend, setViewingFriend] = useState<LifeSyncProfile | null>(null)
  const [friendProfiles, setFriendProfiles] = useState<Record<string, SharedProfileRow>>({})
  const [profileTableMissing, setProfileTableMissing] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [myBio, setMyBio] = useState<string>(() => saved<{ bio?: string }>('lifesync-profile-sharing', {}).bio ?? '')
  const [myVisibility, setMyVisibility] = useState<ProfileVisibility>(() => ({
    ...DEFAULT_PROFILE_VISIBILITY,
    ...(saved<{ visibility?: Partial<ProfileVisibility> }>('lifesync-profile-sharing', {}).visibility ?? {}),
  }))

  const configured = isSupabaseConfigured()
  const userId = session?.user.id || ''
  const syncEnabled = Boolean(userId && hasSyncConsent(userId))
  const accountLabel = getUserDisplayLabel(session?.user)
  const userHandle =
    typeof session?.user.user_metadata?.username === 'string'
      ? session.user.user_metadata.username
      : ''

  useEffect(() => subscribeSyncStatus(setSyncState), [])

  useEffect(() => {
    const syncAuth = () => setSession(readSession())
    window.addEventListener('lifesync:session-changed', syncAuth)
    return () => window.removeEventListener('lifesync:session-changed', syncAuth)
  }, [])

  useEffect(() => localStorage.setItem('lifesync-group-activities', JSON.stringify(activities)), [activities])
  useEffect(() => localStorage.setItem('lifesync-shared-goals', JSON.stringify(goals)), [goals])

  useEffect(() => {
    if (!session) {
      setFriends([])
      setIncoming([])
      setOutgoing([])
      setFriendProfiles({})
      return
    }
    let active = true
    async function loadConnections() {
      if (connectionRefresh === 0) setLoadingConnections(true)
      try {
        const [friendRows, incomingRows, outgoingRows] = await Promise.all([
          databaseRequest<Friendship[]>(
            `friendships?or=(user_low.eq.${userId},user_high.eq.${userId})&select=user_low,user_high`,
          ),
          databaseRequest<FriendRequest[]>(
            `friend_requests?recipient_id=eq.${userId}&status=eq.pending&select=id,sender_id,recipient_id,status,created_at&order=created_at.desc`,
          ),
          databaseRequest<FriendRequest[]>(
            `friend_requests?sender_id=eq.${userId}&status=eq.pending&select=id,sender_id,recipient_id,status,created_at&order=created_at.desc`,
          ),
        ])
        const ids = [
          ...new Set(
            [
              ...friendRows.flatMap(row => [row.user_low, row.user_high]),
              ...incomingRows.map(row => row.sender_id),
              ...outgoingRows.map(row => row.recipient_id),
            ].filter(id => id !== userId),
          ),
        ]
        const profiles = ids.length
          ? await databaseRequest<LifeSyncProfile[]>(`profiles?id=in.(${ids.join(',')})&select=id,username,display_name`)
          : []
        if (!active) return
        setFriends(
          profiles.filter(profile => friendRows.some(row => row.user_low === profile.id || row.user_high === profile.id)),
        )
        setIncoming(
          incomingRows.map(request => ({
            ...request,
            profile: profiles.find(profile => profile.id === request.sender_id),
          })),
        )
        setOutgoing(
          outgoingRows.map(request => ({
            ...request,
            profile: profiles.find(profile => profile.id === request.recipient_id),
          })),
        )
      } catch (error) {
        if (active) showMessage(error instanceof Error ? error.message : 'Could not load your connections.', 'error')
      } finally {
        if (active) setLoadingConnections(false)
      }
    }
    void loadConnections()
    return () => {
      active = false
    }
  }, [userId, connectionRefresh, session])

  useEffect(() => {
    if (!session) return
    let active = true
    async function loadSharedProfiles() {
      try {
        const rows = await databaseRequest<SharedProfileRow[]>(
          'shared_profile_snapshots?select=user_id,bio,visibility,snapshot,updated_at',
        )
        if (!active) return
        setProfileTableMissing(false)
        const map: Record<string, SharedProfileRow> = {}
        for (const row of rows) {
          map[row.user_id] = row
        }
        setFriendProfiles(map)
        const mine = map[userId]
        if (mine) {
          setMyBio(mine.bio ?? '')
          setMyVisibility({ ...DEFAULT_PROFILE_VISIBILITY, ...(mine.visibility ?? {}) })
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : ''
        if (active && /shared_profile_snapshots|PGRST205|does not exist/i.test(msg)) {
          setProfileTableMissing(true)
        }
      }
    }
    void loadSharedProfiles()
    return () => {
      active = false
    }
  }, [userId, connectionRefresh, session])

  useEffect(() => {
    if (!session) return
    let active = true
    async function loadSharedPlans() {
      try {
        const [activityRows, goalRows] = await Promise.all([
          databaseRequest<
            Array<{
              id: string
              owner_id: string
              title: string
              activity_date: string
              done: boolean
              shared_with: string[]
            }>
          >('group_activities?select=id,owner_id,title,activity_date,done,shared_with&order=created_at.desc'),
          databaseRequest<
            Array<{
              id: string
              owner_id: string
              title: string
              target: number
              progress: number
              streak: number
              checked_date: string | null
              shared_with: string[]
            }>
          >('shared_goals?select=id,owner_id,title,target,progress,streak,checked_date,shared_with&order=created_at.desc'),
        ])
        // Keep goal_checkins isolated so a checkins error never hides shared goals or activities.
        let checked = new Set<string>()
        try {
          const mine = await databaseRequest<Array<{ goal_id: string }>>(
            `goal_checkins?select=goal_id&user_id=eq.${userId}&day=eq.${localDate()}`,
          )
          checked = new Set(mine.map(row => row.goal_id))
        } catch {
          checked = new Set()
        }
        if (!active) return
        setActivities(current => {
          const shared = activityRows.map(row => ({
            id: row.id,
            ownerId: row.owner_id,
            title: row.title,
            date: row.activity_date,
            done: row.done,
            sharedWith: row.shared_with,
          }))
          return [...shared, ...current.filter(item => typeof item.id === 'number')]
        })
        setGoals(current => {
          const shared = goalRows.map(row => ({
            id: row.id,
            ownerId: row.owner_id,
            title: row.title,
            target: row.target,
            progress: row.progress,
            streak: row.streak,
            checkedDate: checked.has(row.id) ? localDate() : '',
            sharedWith: row.shared_with,
          }))
          return [...shared, ...current.filter(item => typeof item.id === 'number')]
        })
      } catch (error) {
        if (active) showMessage(error instanceof Error ? error.message : 'Could not load shared plans.', 'error')
      }
    }
    void loadSharedPlans()
    return () => {
      active = false
    }
  }, [userId, connectionRefresh, session])

  useEffect(() => {
    if (!userId) return
    const timer = window.setInterval(() => setConnectionRefresh(value => value + 1), 20_000)
    return () => window.clearInterval(timer)
  }, [userId])

  async function sendFriendRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!session || !friendName.trim()) return
    const handle = friendName.trim().replace(/^@/, '').toLowerCase()
    if (!/^[a-z0-9_]{3,24}$/.test(handle)) {
      showMessage('Enter a LifeSync username: 3–24 letters, numbers, or underscores.', 'error')
      return
    }
    showMessage('Searching the LifeSync community…', 'info')
    try {
      const matches = await databaseRequest<LifeSyncProfile[]>(
        `profiles?username=eq.${encodeURIComponent(handle)}&select=id,username,display_name&limit=1`,
      )
      const profile = matches[0]
      if (!profile) throw new Error(`No LifeSync user found for @${handle}. Check the username or invite them via WhatsApp / Instagram!`)
      if (profile.id === userId) throw new Error('That’s your own username—try a friend’s handle.')
      if (friends.some(friend => friend.id === profile.id)) throw new Error(`You and @${handle} are already connected.`)
      if ([...incoming, ...outgoing].some(request => request.sender_id === profile.id || request.recipient_id === profile.id)) {
        throw new Error(`There’s already a pending request with @${handle}.`)
      }
      await databaseRequest<FriendRequest[]>('friend_requests', {
        method: 'POST',
        body: { sender_id: userId, recipient_id: profile.id, status: 'pending' },
        prefer: 'return=representation',
      })
      setFriendName('')
      showMessage(`Friend request sent to ${profile.display_name || `@${profile.username}`}.`, 'success')
      setConnectionRefresh(value => value + 1)
    } catch (error) {
      showMessage(error instanceof Error ? error.message : 'Could not send that request.', 'error')
    }
  }

  async function answerRequest(request: PendingRequest, response: 'accepted' | 'declined') {
    try {
      await respondToFriendRequest(request.id, response)
      showMessage(
        response === 'accepted'
          ? `You and @${request.profile?.username || 'your friend'} are connected!`
          : 'Friend request declined.',
        response === 'accepted' ? 'success' : 'info',
      )
      setConnectionRefresh(value => value + 1)
    } catch (error) {
      showMessage(error instanceof Error ? error.message : 'Could not update the request.', 'error')
    }
  }

  async function removeFriend(friend: LifeSyncProfile) {
    const [low, high] = [userId, friend.id].sort()
    setConfirmRemoveId('')
    try {
      await databaseRequest<null>(`friendships?user_low=eq.${low}&user_high=eq.${high}`, { method: 'DELETE' })
      showMessage(`@${friend.username} was removed from your circle.`, 'info')
      setConnectionRefresh(value => value + 1)
    } catch (error) {
      showMessage(error instanceof Error ? error.message : 'Could not remove this friend.', 'error')
    }
  }

  async function addActivity(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!activityTitle.trim()) return
    try {
      const rows = await databaseRequest<
        Array<{
          id: string
          owner_id: string
          title: string
          activity_date: string
          done: boolean
          shared_with: string[]
        }>
      >('group_activities', {
        method: 'POST',
        body: {
          owner_id: userId,
          title: activityTitle.trim(),
          activity_date: activityDate,
          shared_with: shareActivity ? friends.map(friend => friend.id) : [],
        },
        prefer: 'return=representation',
      })
      const row = rows[0]
      setActivities(current => [
        {
          id: row.id,
          ownerId: row.owner_id,
          title: row.title,
          date: row.activity_date,
          done: row.done,
          sharedWith: row.shared_with,
        },
        ...current,
      ])
      setActivityTitle('')
      showMessage(
        shareActivity && friends.length ? 'Activity shared with your friends.' : 'Activity saved to your LifeSync account.',
        'success',
      )
    } catch (error) {
      showMessage(error instanceof Error ? error.message : 'Could not save this activity.', 'error')
    }
  }

  async function toggleShareActivityWithFriends(activity: GroupActivity) {
    if (typeof activity.id !== 'string' || !friends.length) return
    const allIds = friends.map(f => f.id)
    const alreadyAll = allIds.every(id => activity.sharedWith?.includes(id))
    const nextSharedWith = alreadyAll ? [] : allIds
    try {
      await databaseRequest<null>(`group_activities?id=eq.${activity.id}`, {
        method: 'PATCH',
        body: { shared_with: nextSharedWith },
      })
      setActivities(current =>
        current.map(item => (item.id === activity.id ? { ...item, sharedWith: nextSharedWith } : item)),
      )
      showMessage(
        nextSharedWith.length
          ? `Shared "${activity.title}" with ${nextSharedWith.length} ${nextSharedWith.length === 1 ? 'friend' : 'friends'}.`
          : `"${activity.title}" is now private.`,
        'success',
      )
    } catch (error) {
      showMessage(error instanceof Error ? error.message : 'Could not update activity sharing.', 'error')
    }
  }

  async function toggleActivity(activity: GroupActivity) {
    const done = !activity.done
    try {
      if (typeof activity.id === 'string') {
        await databaseRequest<null>('rpc/lifesync_set_shared_activity', {
          method: 'POST',
          body: { activity_id: activity.id, completed: done },
        })
      }
      setActivities(current => current.map(item => (item.id === activity.id ? { ...item, done } : item)))
    } catch (error) {
      showMessage(error instanceof Error ? error.message : 'Could not update this activity.', 'error')
    }
  }

  async function deleteActivity(activity: GroupActivity) {
    try {
      if (typeof activity.id === 'string') {
        await databaseRequest<null>(`group_activities?id=eq.${activity.id}`, { method: 'DELETE' })
      }
      setActivities(current => current.filter(item => item.id !== activity.id))
    } catch (error) {
      showMessage(error instanceof Error ? error.message : 'Could not remove this activity.', 'error')
    }
  }

  async function addGoal(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!goalTitle.trim()) return
    try {
      const rows = await databaseRequest<
        Array<{
          id: string
          owner_id: string
          title: string
          target: number
          progress: number
          streak: number
          checked_date: string | null
          shared_with: string[]
        }>
      >('shared_goals', {
        method: 'POST',
        body: {
          owner_id: userId,
          title: goalTitle.trim(),
          target: Math.max(1, goalTarget),
          progress: 0,
          streak: 0,
          shared_with: shareGoal ? friends.map(friend => friend.id) : [],
        },
        prefer: 'return=representation',
      })
      const row = rows[0]
      setGoals(current => [
        {
          id: row.id,
          ownerId: row.owner_id,
          title: row.title,
          target: row.target,
          progress: row.progress,
          streak: row.streak,
          checkedDate: row.checked_date || '',
          sharedWith: row.shared_with,
        },
        ...current,
      ])
      setGoalTitle('')
      showMessage(
        shareGoal && friends.length ? 'Goal shared with your friends.' : 'Goal saved to your LifeSync account.',
        'success',
      )
    } catch (error) {
      showMessage(error instanceof Error ? error.message : 'Could not save this goal.', 'error')
    }
  }

  async function toggleShareGoalWithFriends(goal: SharedGoal) {
    if (typeof goal.id !== 'string' || !friends.length) return
    const allIds = friends.map(f => f.id)
    const alreadyAll = allIds.every(id => goal.sharedWith?.includes(id))
    const nextSharedWith = alreadyAll ? [] : allIds
    try {
      await databaseRequest<null>(`shared_goals?id=eq.${goal.id}`, {
        method: 'PATCH',
        body: { shared_with: nextSharedWith },
      })
      setGoals(current =>
        current.map(item => (item.id === goal.id ? { ...item, sharedWith: nextSharedWith } : item)),
      )
      showMessage(
        nextSharedWith.length
          ? `Shared "${goal.title}" with ${nextSharedWith.length} ${nextSharedWith.length === 1 ? 'friend' : 'friends'}.`
          : `"${goal.title}" is now private.`,
        'success',
      )
    } catch (error) {
      showMessage(error instanceof Error ? error.message : 'Could not update goal sharing.', 'error')
    }
  }

  async function checkGoal(id: number | string) {
    const goal = goals.find(item => item.id === id)
    if (!goal || goal.checkedDate === localDate()) return
    try {
      if (typeof id === 'string') {
        await databaseRequest<null>('rpc/lifesync_check_shared_goal', {
          method: 'POST',
          body: { goal_id: id, check_date: localDate() },
        })
        setConnectionRefresh(value => value + 1)
        return
      }
      setGoals(current =>
        current.map(item => {
          if (item.id !== id) return item
          const yesterday = new Date()
          yesterday.setDate(yesterday.getDate() - 1)
          const yesterdayKey = new Date(yesterday.getTime() - yesterday.getTimezoneOffset() * 60_000)
            .toISOString()
            .slice(0, 10)
          return {
            ...item,
            progress: Math.min(item.target, item.progress + 1),
            streak: item.checkedDate === yesterdayKey ? item.streak + 1 : 1,
            checkedDate: localDate(),
          }
        }),
      )
    } catch (error) {
      showMessage(error instanceof Error ? error.message : 'Could not check in to this goal.', 'error')
    }
  }

  async function deleteGoal(goal: SharedGoal) {
    try {
      if (typeof goal.id === 'string') {
        await databaseRequest<null>(`shared_goals?id=eq.${goal.id}`, { method: 'DELETE' })
      }
      setGoals(current => current.filter(item => item.id !== goal.id))
    } catch (error) {
      showMessage(error instanceof Error ? error.message : 'Could not remove this goal.', 'error')
    }
  }

  async function saveMyProfile(bio: string, visibility: ProfileVisibility) {
    setMyBio(bio)
    setMyVisibility(visibility)
    localStorage.setItem('lifesync-profile-sharing', JSON.stringify({ bio, visibility }))
    if (!session || !userId) {
      setMyProfileOpen(false)
      return
    }
    setSavingProfile(true)
    const rawStats = readLocalProfileStats(goals.filter(g => g.sharedWith?.length).length)
    const snapshot = buildSafeSnapshot(visibility, rawStats)
    try {
      await databaseRequest<SharedProfileRow[]>('shared_profile_snapshots?on_conflict=user_id', {
        method: 'POST',
        body: {
          user_id: userId,
          bio,
          visibility,
          snapshot,
          updated_at: new Date().toISOString(),
        },
        prefer: 'resolution=merge-duplicates,return=representation',
      })
      setProfileTableMissing(false)
      setFriendProfiles(prev => ({
        ...prev,
        [userId]: { user_id: userId, bio, visibility, snapshot },
      }))
      showMessage('Profile sharing settings saved.', 'success')
      setMyProfileOpen(false)
    } catch (error) {
      const msg = error instanceof Error ? error.message : ''
      if (/shared_profile_snapshots|PGRST205|does not exist/i.test(msg)) {
        setProfileTableMissing(true)
        showMessage('Saved locally — run supabase/profiles_sharing.sql in Supabase to share with friends.', 'info')
        setMyProfileOpen(false)
      } else {
        showMessage(msg || 'Could not save profile sharing settings.', 'error')
      }
    } finally {
      setSavingProfile(false)
    }
  }

  const friendHandle = (ownerId?: string) => {
    if (!ownerId || ownerId === userId) return ''
    const match = friends.find(f => f.id === ownerId)
    return match ? `@${match.username}` : 'friend'
  }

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
    <section className="connections-page">
      <div className="connections-hero">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-line" /> FAMILY &amp; FRIENDS
          </span>
          <h1>
            Family &amp; friends<span className="title-period">.</span>
          </h1>
          <div className="connections-hero-actions">
            <button
              type="button"
              className="primary-action"
              onClick={() => setSharePayload({ kind: 'app' })}
            >
              <Share2 size={14} /> Invite friends
            </button>
            <button
              type="button"
              className="health-secondary"
              onClick={() => setActive?.('Settings')}
            >
              <Settings size={14} /> Account
            </button>
          </div>
        </div>
        <span className="connections-hero-art" aria-hidden="true">
          <Users size={26} strokeWidth={1.75} />
        </span>
      </div>

      {!configured || !session ? (
        <article className="panel connection-signin-prompt">
          <span className="connection-bubble">
            <UserPlus size={18} strokeWidth={1.75} />
          </span>
          <div className="connection-signin-copy">
            <span className="section-kicker">SIGN IN REQUIRED</span>
            <h2>Sign in from Settings</h2>
            <p>
              {!configured
                ? 'Configure Supabase in Settings to enable friends and shared plans.'
                : 'Sign in via Settings to add friends and share goals.'}
            </p>
            <div className="connection-signin-actions">
              <button
                type="button"
                className="primary-action"
                onClick={() => setActive?.('Settings')}
              >
                <Settings size={14} /> Settings <ArrowRight size={14} />
              </button>
              <button
                type="button"
                className="health-secondary"
                onClick={() => setSharePayload({ kind: 'app' })}
              >
                <Share2 size={14} /> Invite
              </button>
            </div>
          </div>
        </article>
      ) : (
        <>
          <div className="connections-overview">
            <article className="panel connection-stat">
              <span className="section-kicker">FRIENDS</span>
              <strong className="tabular">{friends.length}</strong>
              <small>connected</small>
            </article>
            <article className="panel connection-stat">
              <span className="section-kicker">REQUESTS</span>
              <strong className="tabular">{incoming.length}</strong>
              <small>pending</small>
            </article>
            <article className="panel connection-stat">
              <span className="section-kicker">OPEN ACTIVITIES</span>
              <strong className="tabular">{activities.filter(item => !item.done).length}</strong>
              <small>active</small>
            </article>
          </div>

          <section className="panel connection-account-bar connection-circle-strip">
            <span className="person-avatar">{accountLabel.slice(0, 1).toUpperCase()}</span>
            <div>
              <strong>{accountLabel}</strong>
              <small>{userHandle ? `@${userHandle}` : session.user.email || 'Signed in'}</small>
            </div>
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
            <button type="button" onClick={() => setMyProfileOpen(true)}>
              <User size={12} /> My profile
            </button>
            <button type="button" onClick={() => setConnectionRefresh(v => v + 1)} title="Refresh friends and shared plans">
              <RefreshCw size={12} /> Refresh
            </button>
            <button type="button" onClick={() => setSharePayload({ kind: 'app' })}>
              <Share2 size={12} /> Invite
            </button>
            <button type="button" onClick={() => setActive?.('Settings')}>
              <Settings size={12} /> Account
            </button>
          </section>

          <div className="connections-grid">
            <article className="panel connection-section">
              <div className="connection-section-head">
                <div>
                  <span className="section-kicker">ADD FRIEND</span>
                  <h2>Add by username</h2>
                </div>
                <span className="connection-bubble">
                  <Heart size={18} strokeWidth={1.75} />
                </span>
              </div>
              <form className="connection-inline-form" onSubmit={sendFriendRequest}>
                <input
                  value={friendName}
                  onChange={event => setFriendName(event.target.value)}
                  placeholder="@username"
                  aria-label="Friend’s LifeSync username"
                  maxLength={25}
                />
                <button className="health-primary" type="submit" disabled={!friendName.trim()}>
                  <Plus size={14} /> Send
                </button>
              </form>
              <div className="connection-invite-inline">
                <button
                  type="button"
                  className="connection-invite-link"
                  onClick={() => setSharePayload({ kind: 'app' })}
                >
                  <Share2 size={12} /> Invite via WhatsApp / Instagram
                </button>
              </div>
              {friends.length > 0 && (
                <div className="connection-friend-list">
                  {friends.map(friend => (
                    <div className="connection-friend" key={friend.id}>
                      <button
                        type="button"
                        className="connection-friend-open"
                        onClick={() => setViewingFriend(friend)}
                        aria-label={`View ${friend.display_name || friend.username} profile`}
                      >
                        <span className="person-avatar">
                          {(friend.display_name || friend.username).slice(0, 1).toUpperCase()}
                        </span>
                        <span className="connection-friend-name">
                          <strong>{friend.display_name || friend.username}</strong>
                          <small>@{friend.username}</small>
                        </span>
                      </button>
                      <button
                        type="button"
                        className="connection-profile-pill"
                        onClick={() => setViewingFriend(friend)}
                      >
                        Profile
                      </button>
                      {confirmRemoveId === friend.id ? (
                        <div style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                          <button
                            type="button"
                            className="connection-accept"
                            onClick={() => void removeFriend(friend)}
                            aria-label={`Confirm remove ${friend.username}`}
                          >
                            Remove
                          </button>
                          <button
                            type="button"
                            className="connection-decline"
                            onClick={() => setConfirmRemoveId('')}
                            aria-label="Cancel remove"
                          >
                            ×
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Remove ${friend.username}`}
                          onClick={() => setConfirmRemoveId(friend.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </article>

            <article className="panel connection-section">
              <div className="connection-section-head">
                <div>
                  <span className="section-kicker">INBOX</span>
                  <h2>Friend requests</h2>
                </div>
                <span className="connection-bubble">
                  <Mail size={18} strokeWidth={1.75} />
                </span>
              </div>
              {loadingConnections ? (
                <p className="connection-empty-copy">Loading requests…</p>
              ) : incoming.length ? (
                <div className="connection-activity-list">
                  {incoming.map(request => (
                    <div className="connection-request-row" key={request.id}>
                      <span className="person-avatar">
                        {(request.profile?.display_name || request.profile?.username || '?').slice(0, 1).toUpperCase()}
                      </span>
                      <span>
                        <strong>{request.profile?.display_name || 'LifeSync member'}</strong>
                        <small>@{request.profile?.username || 'member'}</small>
                      </span>
                      <button className="connection-accept" onClick={() => void answerRequest(request, 'accepted')}>
                        Accept
                      </button>
                      <button
                        className="connection-decline"
                        onClick={() => void answerRequest(request, 'declined')}
                        aria-label="Decline request"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="connection-empty-copy">No pending requests.</p>
              )}
              {outgoing.length > 0 && (
                <div className="connection-outgoing">
                  <span className="section-kicker">SENT</span>
                  {outgoing.map(request => (
                    <div key={request.id}>
                      <span>@{request.profile?.username || 'member'}</span>
                      <small>Pending</small>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </div>

          <div className="connections-grid connection-groups">
            <article className="panel connection-section">
              <div className="connection-section-head">
                <div>
                  <span className="section-kicker">ACTIVITIES</span>
                  <h2>Group plans</h2>
                </div>
                <span className="connection-bubble">
                  <CalendarCheck size={18} strokeWidth={1.75} />
                </span>
              </div>
              <form className="connection-activity-form" onSubmit={addActivity}>
                <input
                  value={activityTitle}
                  onChange={event => setActivityTitle(event.target.value)}
                  placeholder="Plan title (e.g. Study session, run)"
                  aria-label="Activity name"
                  maxLength={70}
                />
                <div>
                  <input
                    type="date"
                    value={activityDate}
                    onChange={event => setActivityDate(event.target.value)}
                    aria-label="Activity date"
                  />
                  <button className="health-primary" type="submit" disabled={!activityTitle.trim()}>
                    <Plus size={14} /> Add
                  </button>
                </div>
                <label className="connection-share-toggle">
                  <input
                    type="checkbox"
                    checked={shareActivity}
                    disabled={!friends.length}
                    onChange={event => setShareActivity(event.target.checked)}
                  />{' '}
                  Share with all {friends.length} accepted {friends.length === 1 ? 'friend' : 'friends'}
                </label>
              </form>
              {activities.length ? (
                <div className="connection-activity-list">
                  {activities.map(activity => (
                    <div className={`connection-activity ${activity.done ? 'activity-done' : ''}`} key={activity.id}>
                      <button
                        className="connection-round-check"
                        onClick={() => void toggleActivity(activity)}
                        aria-label={activity.done ? 'Reopen activity' : 'Mark activity done'}
                      >
                        {activity.done ? <Check size={13} /> : null}
                      </button>
                      <span>
                        <strong>{activity.title}</strong>
                        <small>
                          {new Date(`${activity.date}T12:00:00`).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}
                          {activity.ownerId && activity.ownerId !== userId
                            ? ` · From ${friendHandle(activity.ownerId)}`
                            : activity.sharedWith?.length
                              ? ` · Shared (${activity.sharedWith.length})`
                              : ' · Private'}
                        </small>
                      </span>
                      {typeof activity.id === 'string' && (!activity.ownerId || activity.ownerId === userId) && friends.length > 0 && (
                        <button
                          type="button"
                          className={`connection-sync-friends-btn ${activity.sharedWith?.length ? 'is-shared' : ''}`}
                          onClick={() => void toggleShareActivityWithFriends(activity)}
                          title={activity.sharedWith?.length ? 'Make private' : 'Share with accepted friends'}
                        >
                          <Users size={11} />
                          <span>{activity.sharedWith?.length ? 'Shared' : 'Share'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="connection-share-btn"
                        aria-label={`Invite link for ${activity.title}`}
                        title="Share via WhatsApp, Instagram, or link"
                        onClick={() =>
                          setSharePayload({
                            kind: 'activity',
                            title: activity.title,
                            date: activity.date,
                            done: activity.done,
                          })
                        }
                      >
                        <Share2 size={13} />
                      </button>
                      {(!activity.ownerId || activity.ownerId === userId) && (
                        <button
                          className="connection-delete"
                          aria-label={`Delete ${activity.title}`}
                          onClick={() => void deleteActivity(activity)}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="connection-empty-copy">No group activities yet.</p>
              )}
            </article>

            <article className="panel connection-section">
              <div className="connection-section-head">
                <div>
                  <span className="section-kicker">SHARED GOALS</span>
                  <h2>Shared goals</h2>
                </div>
                <span className="connection-bubble">
                  <Target size={18} strokeWidth={1.75} />
                </span>
              </div>
              <form className="shared-goal-form" onSubmit={addGoal}>
                <input
                  value={goalTitle}
                  onChange={event => setGoalTitle(event.target.value)}
                  placeholder="Goal name"
                  aria-label="Shared goal"
                  maxLength={80}
                />
                <label>
                  Target
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={goalTarget}
                    onChange={event => setGoalTarget(Number(event.target.value))}
                  />
                </label>
                <button className="health-primary" type="submit" disabled={!goalTitle.trim()}>
                  <Plus size={14} /> Add
                </button>
                <label className="connection-share-toggle">
                  <input
                    type="checkbox"
                    checked={shareGoal}
                    disabled={!friends.length}
                    onChange={event => setShareGoal(event.target.checked)}
                  />{' '}
                  Share with all {friends.length} accepted {friends.length === 1 ? 'friend' : 'friends'}
                </label>
              </form>
              {goals.length ? (
                <div className="shared-goal-list">
                  {goals.map(goal => (
                    <article className="shared-goal" key={goal.id}>
                      <div className="shared-goal-main">
                        <span className="shared-goal-icon">
                          <Target size={15} strokeWidth={1.75} />
                        </span>
                        <div>
                          <h3>{goal.title}</h3>
                          <small className="tabular">
                            {goal.progress} / {goal.target} check-ins · {goal.streak}d streak
                            {goal.ownerId && goal.ownerId !== userId
                              ? ` · From ${friendHandle(goal.ownerId)}`
                              : goal.sharedWith?.length
                                ? ` · Shared (${goal.sharedWith.length})`
                                : ' · Private'}
                          </small>
                        </div>
                        {typeof goal.id === 'string' && (!goal.ownerId || goal.ownerId === userId) && friends.length > 0 && (
                          <button
                            type="button"
                            className={`connection-sync-friends-btn ${goal.sharedWith?.length ? 'is-shared' : ''}`}
                            onClick={() => void toggleShareGoalWithFriends(goal)}
                            title={goal.sharedWith?.length ? 'Make private' : 'Share with accepted friends'}
                          >
                            <Users size={11} />
                            <span>{goal.sharedWith?.length ? 'Shared' : 'Share'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="connection-share-btn"
                          aria-label={`Invite link for goal ${goal.title}`}
                          title="Share via WhatsApp, Instagram, or link"
                          onClick={() =>
                            setSharePayload({
                              kind: 'goal',
                              title: goal.title,
                              progress: goal.progress,
                              target: goal.target,
                              streak: goal.streak,
                            })
                          }
                        >
                          <Share2 size={13} />
                        </button>
                        {(!goal.ownerId || goal.ownerId === userId) && (
                          <button
                            className="connection-delete"
                            onClick={() => void deleteGoal(goal)}
                            aria-label={`Delete goal ${goal.title}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                      <div className="health-progress-track">
                        <span style={{ width: `${Math.min(100, (goal.progress / goal.target) * 100)}%` }} />
                      </div>
                      <div className="shared-goal-actions">
                        <button
                          className="health-secondary shared-check-in"
                          disabled={goal.checkedDate === localDate() || goal.progress >= goal.target}
                          onClick={() => void checkGoal(goal.id)}
                        >
                          {goal.checkedDate === localDate()
                            ? 'Checked in today'
                            : goal.progress >= goal.target
                              ? 'Completed'
                              : 'Check in'}{' '}
                          <ArrowRight size={13} />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="shared-goals-empty">
                  <Target size={16} strokeWidth={1.75} /> <span>No shared goals yet.</span>
                </div>
              )}
            </article>
          </div>

        </>
      )}

      {message && (
        <p className={`connection-status is-${messageTone}`} role={messageTone === 'error' ? 'alert' : 'status'}>
          {message}
        </p>
      )}

      {myProfileOpen && (
        <MyProfileModal
          displayName={accountLabel}
          username={userHandle}
          initialBio={myBio}
          initialVisibility={myVisibility}
          rawStats={readLocalProfileStats(goals.filter(g => g.sharedWith?.length).length)}
          saving={savingProfile}
          tableMissing={profileTableMissing}
          onSave={saveMyProfile}
          onClose={() => setMyProfileOpen(false)}
        />
      )}

      {viewingFriend && (
        <FriendProfileModal
          friend={viewingFriend}
          profileRow={friendProfiles[viewingFriend.id]}
          sharedGoals={goals.filter(
            g => g.ownerId === viewingFriend.id || g.sharedWith?.includes(viewingFriend.id),
          )}
          sharedActivities={activities.filter(
            a => a.ownerId === viewingFriend.id || a.sharedWith?.includes(viewingFriend.id),
          )}
          onClose={() => setViewingFriend(null)}
        />
      )}

      <ShareInviteModal
        payload={sharePayload}
        inviterHandle={userHandle || undefined}
        onClose={() => setSharePayload(null)}
      />
    </section>
  )
}

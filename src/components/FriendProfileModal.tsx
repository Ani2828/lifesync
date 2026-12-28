import { useEffect, useState } from 'react'
import {
  BookOpen,
  Check,
  CheckCircle2,
  Flame,
  Footprints,
  Lock,
  Smile,
  Sparkles,
  Target,
  Trophy,
  Users,
  X,
} from 'lucide-react'
import type { LifeSyncProfile } from '../lib/supabase'

export type ProfileShareKey =
  | 'xpLevel'
  | 'worldTheme'
  | 'habitStreak'
  | 'stepsToday'
  | 'moodToday'
  | 'readingCount'
  | 'tasksDone'
  | 'sharedGoals'

export type ProfileVisibility = Record<ProfileShareKey, boolean>

export type ProfileSnapshotData = {
  xp?: number
  level?: number
  worldTheme?: string
  habitsCount?: number
  bestStreak?: number
  stepsToday?: number
  moodToday?: string
  booksCount?: number
  tasksDoneToday?: number
  sharedGoalsCount?: number
}

export type SharedProfileRow = {
  user_id: string
  bio: string
  visibility: Partial<ProfileVisibility>
  snapshot: ProfileSnapshotData
  updated_at?: string
}

export const DEFAULT_PROFILE_VISIBILITY: ProfileVisibility = {
  xpLevel: true,
  worldTheme: true,
  sharedGoals: true,
  habitStreak: false,
  stepsToday: false,
  moodToday: false,
  readingCount: false,
  tasksDone: false,
}

export const PROFILE_SHARE_OPTIONS: {
  key: ProfileShareKey
  label: string
  icon: typeof Trophy
}[] = [
  { key: 'xpLevel', label: 'XP & Level', icon: Trophy },
  { key: 'worldTheme', label: 'World Theme', icon: Sparkles },
  { key: 'sharedGoals', label: 'Shared goals count', icon: Target },
  { key: 'habitStreak', label: 'Habit count & best streak', icon: Flame },
  { key: 'stepsToday', label: 'Today’s step count', icon: Footprints },
  { key: 'moodToday', label: 'Today’s mood', icon: Smile },
  { key: 'readingCount', label: 'Books in Library', icon: BookOpen },
  { key: 'tasksDone', label: 'Tasks completed today', icon: CheckCircle2 },
]

export function buildSafeSnapshot(
  visibility: ProfileVisibility,
  raw: ProfileSnapshotData,
): ProfileSnapshotData {
  const out: ProfileSnapshotData = {}
  if (visibility.xpLevel) {
    out.xp = raw.xp ?? 0
    out.level = raw.level ?? 1
  }
  if (visibility.worldTheme && raw.worldTheme) {
    out.worldTheme = raw.worldTheme
  }
  if (visibility.habitStreak) {
    out.habitsCount = raw.habitsCount ?? 0
    out.bestStreak = raw.bestStreak ?? 0
  }
  if (visibility.stepsToday) {
    out.stepsToday = raw.stepsToday ?? 0
  }
  if (visibility.moodToday && raw.moodToday) {
    out.moodToday = raw.moodToday
  }
  if (visibility.readingCount) {
    out.booksCount = raw.booksCount ?? 0
  }
  if (visibility.tasksDone) {
    out.tasksDoneToday = raw.tasksDoneToday ?? 0
  }
  if (visibility.sharedGoals) {
    out.sharedGoalsCount = raw.sharedGoalsCount ?? 0
  }
  return out
}

const WORLD_LABELS: Record<string, string> = {
  lotus: 'Lotus Garden',
  anime: 'Anime World',
  garage: 'Garage',
}

export function MyProfileModal({
  displayName,
  username,
  initialBio,
  initialVisibility,
  rawStats,
  saving,
  tableMissing,
  onSave,
  onClose,
}: {
  displayName: string
  username: string
  initialBio: string
  initialVisibility: ProfileVisibility
  rawStats: ProfileSnapshotData
  saving: boolean
  tableMissing: boolean
  onSave: (bio: string, visibility: ProfileVisibility) => Promise<void>
  onClose: () => void
}) {
  const [bio, setBio] = useState(initialBio)
  const [visibility, setVisibility] = useState<ProfileVisibility>(initialVisibility)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const toggleKey = (key: ProfileShareKey) =>
    setVisibility(prev => ({ ...prev, [key]: !prev[key] }))

  const enabledCount = PROFILE_SHARE_OPTIONS.filter(opt => visibility[opt.key]).length

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="My profile sharing settings" onClick={onClose}>
      <div className="panel fp-modal" onClick={e => e.stopPropagation()}>
        <div className="fp-head">
          <div className="fp-identity">
            <span className="person-avatar fp-avatar">{(displayName || username || 'L').slice(0, 1).toUpperCase()}</span>
            <div>
              <span className="section-kicker">MY PROFILE</span>
              <h2>{displayName || username || 'Your profile'}</h2>
              <small>{username ? `@${username}` : 'Accepted friends only'}</small>
            </div>
          </div>
          <button type="button" className="fp-close" onClick={onClose} aria-label="Close profile">
            <X size={16} />
          </button>
        </div>

        <label className="fp-bio-label">
          <span>Short bio</span>
          <input
            type="text"
            maxLength={160}
            value={bio}
            onChange={e => setBio(e.target.value)}
            placeholder="What are you focused on right now?"
          />
        </label>

        <div className="fp-section-head">
          <span className="section-kicker">VISIBLE TO ACCEPTED FRIENDS</span>
          <small className="tabular">{enabledCount} / {PROFILE_SHARE_OPTIONS.length}</small>
        </div>

        <div className="fp-checklist">
          {PROFILE_SHARE_OPTIONS.map(opt => {
            const Icon = opt.icon
            const checked = Boolean(visibility[opt.key])
            return (
              <button
                key={opt.key}
                type="button"
                className={`fp-check-row ${checked ? 'is-on' : ''}`}
                onClick={() => toggleKey(opt.key)}
                aria-pressed={checked}
              >
                <span className="fp-check-box">{checked ? <Check size={12} strokeWidth={2.6} /> : null}</span>
                <Icon size={14} className="fp-opt-icon" />
                <span>{opt.label}</span>
              </button>
            )
          })}
        </div>

        <div className="fp-private-note">
          <Lock size={13} />
          <span>Journal, Money, Dreams, Gratitude, Water &amp; Sleep always stay private.</span>
        </div>

        {tableMissing && (
          <div className="fp-sql-warning">
            Run <code>supabase/profiles_sharing.sql</code> in Supabase SQL Editor once to sync profile cards across devices. Your choices are saved locally for now.
          </div>
        )}

        <div className="fp-actions">
          <button type="button" className="health-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="health-primary"
            disabled={saving}
            onClick={() => void onSave(bio.trim(), visibility)}
          >
            <Check size={14} /> {saving ? 'Saving…' : 'Save profile'}
          </button>
        </div>

        <div className="fp-preview-strip">
          <span className="section-kicker">FRIENDS SEE</span>
          <div className="fp-stat-pills">
            {visibility.xpLevel && <span>Lv {rawStats.level ?? 1} · {rawStats.xp ?? 0} XP</span>}
            {visibility.worldTheme && rawStats.worldTheme && (
              <span>{WORLD_LABELS[rawStats.worldTheme] ?? rawStats.worldTheme}</span>
            )}
            {visibility.habitStreak && <span>{rawStats.bestStreak ?? 0}d streak</span>}
            {visibility.stepsToday && <span>{(rawStats.stepsToday ?? 0).toLocaleString('en-IN')} steps</span>}
            {visibility.moodToday && rawStats.moodToday && <span>{rawStats.moodToday}</span>}
            {visibility.readingCount && <span>{rawStats.booksCount ?? 0} books</span>}
            {visibility.tasksDone && <span>{rawStats.tasksDoneToday ?? 0} tasks</span>}
            {visibility.sharedGoals && <span>{rawStats.sharedGoalsCount ?? 0} goals</span>}
            {enabledCount === 0 && <span>Name &amp; username only</span>}
          </div>
        </div>
      </div>
    </div>
  )
}

export function FriendProfileModal({
  friend,
  profileRow,
  sharedGoals,
  sharedActivities,
  onClose,
}: {
  friend: LifeSyncProfile
  profileRow?: SharedProfileRow
  sharedGoals: Array<{ id: string | number; title: string; progress: number; target: number; streak: number }>
  sharedActivities: Array<{ id: string | number; title: string; date: string; done: boolean }>
  onClose: () => void
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const vis = profileRow?.visibility ?? {}
  const snap = profileRow?.snapshot ?? {}

  const stats: Array<{ label: string; value: string; icon: typeof Trophy }> = []
  if (vis.xpLevel && snap.level !== undefined) {
    stats.push({ label: 'Level', value: `Lv ${snap.level} · ${(snap.xp ?? 0).toLocaleString()} XP`, icon: Trophy })
  }
  if (vis.worldTheme && snap.worldTheme) {
    stats.push({ label: 'World', value: WORLD_LABELS[snap.worldTheme] ?? snap.worldTheme, icon: Sparkles })
  }
  if (vis.habitStreak && snap.bestStreak !== undefined) {
    stats.push({ label: 'Best streak', value: `${snap.bestStreak}d (${snap.habitsCount ?? 0} habits)`, icon: Flame })
  }
  if (vis.stepsToday && snap.stepsToday !== undefined) {
    stats.push({ label: 'Steps today', value: snap.stepsToday.toLocaleString('en-IN'), icon: Footprints })
  }
  if (vis.moodToday && snap.moodToday) {
    stats.push({ label: 'Mood', value: snap.moodToday, icon: Smile })
  }
  if (vis.readingCount && snap.booksCount !== undefined) {
    stats.push({ label: 'Library', value: `${snap.booksCount} books`, icon: BookOpen })
  }
  if (vis.tasksDone && snap.tasksDoneToday !== undefined) {
    stats.push({ label: 'Tasks today', value: `${snap.tasksDoneToday} done`, icon: CheckCircle2 })
  }
  if (vis.sharedGoals && snap.sharedGoalsCount !== undefined) {
    stats.push({ label: 'Shared goals', value: `${snap.sharedGoalsCount}`, icon: Target })
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={`${friend.display_name || friend.username} profile`} onClick={onClose}>
      <div className="panel fp-modal" onClick={e => e.stopPropagation()}>
        <div className="fp-head">
          <div className="fp-identity">
            <span className="person-avatar fp-avatar">
              {(friend.display_name || friend.username).slice(0, 1).toUpperCase()}
            </span>
            <div>
              <span className="section-kicker">FRIEND PROFILE</span>
              <h2>{friend.display_name || friend.username}</h2>
              <small>@{friend.username}</small>
            </div>
          </div>
          <button type="button" className="fp-close" onClick={onClose} aria-label="Close friend profile">
            <X size={16} />
          </button>
        </div>

        {profileRow?.bio && <p className="fp-bio-text">{profileRow.bio}</p>}

        {stats.length > 0 ? (
          <div className="fp-stats-grid">
            {stats.map(item => {
              const Icon = item.icon
              return (
                <div className="fp-stat-tile" key={item.label}>
                  <Icon size={14} className="fp-opt-icon" />
                  <div>
                    <small>{item.label}</small>
                    <strong>{item.value}</strong>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="fp-private-note">
            <Users size={13} />
            <span>@{friend.username} hasn’t shared profile stats yet.</span>
          </div>
        )}

        <div className="fp-section-head" style={{ marginTop: 14 }}>
          <span className="section-kicker">SHARED WITH YOU</span>
          <small className="tabular">{sharedGoals.length + sharedActivities.length}</small>
        </div>

        {sharedGoals.length === 0 && sharedActivities.length === 0 ? (
          <p className="connection-empty-copy" style={{ marginTop: 6 }}>No shared goals or plans together yet.</p>
        ) : (
          <div className="fp-shared-list">
            {sharedGoals.map(goal => (
              <div className="fp-shared-row" key={`g-${goal.id}`}>
                <Target size={14} className="fp-opt-icon" />
                <span>
                  <strong>{goal.title}</strong>
                  <small>{goal.progress}/{goal.target} · {goal.streak}d streak</small>
                </span>
              </div>
            ))}
            {sharedActivities.map(act => (
              <div className="fp-shared-row" key={`a-${act.id}`}>
                <CheckCircle2 size={14} className="fp-opt-icon" />
                <span>
                  <strong>{act.title}</strong>
                  <small>{act.date}{act.done ? ' · Done' : ''}</small>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import ProgressRing from './components/visuals/ProgressRing'
import {
  LeagueTrophy,
  LevelMedal,
  getLeagueBadgeStyle,
} from './components/visuals/TrophyEmblem'
import { LEAGUES, getLeagueForLevel, getLevelFromXp } from './utils/tokenEconomy'
import './XpCard.css'

export type XpProps = {
  tasks: { id: number; done: boolean }[]
  habits: { id: number; completedDates: string[] }[]
  onXpChange?: (xp: number) => void
}
type Ledger = Record<string, number>

const read = (): Ledger => {
  try {
    return JSON.parse(localStorage.getItem('lifesync-xp') || '{}')
  } catch {
    return {}
  }
}

/** Un-ticking takes XP back. Deleting a finished item keeps the XP you earned. */
function reconcile(old: Ledger, { tasks, habits }: XpProps) {
  const next = { ...old }
  for (const task of tasks) {
    if (task.done) next[`t:${task.id}`] = 10
    else delete next[`t:${task.id}`]
  }
  for (const habit of habits) {
    const prefix = `h:${habit.id}:`
    for (const key of Object.keys(next)) {
      if (key.startsWith(prefix) && !habit.completedDates.includes(key.slice(prefix.length))) {
        delete next[key]
      }
    }
    for (const date of habit.completedDates) next[prefix + date] = 15
  }
  return next
}

const sum = (ledger: Ledger) => Object.values(ledger).reduce((a, b) => a + b, 0)

/** Shared live XP reconciler kept mounted across all routes even when the card is minimized. */
export function useXpLedger(
  tasks: { id: number; done: boolean }[],
  habits: { id: number; completedDates: string[] }[],
  onXpChange?: (xp: number) => void,
) {
  const [xp, setXp] = useState(() => sum(read()))
  const [gain, setGain] = useState(0)
  const first = useRef(true)

  useEffect(() => {
    const old = read()
    const next = reconcile(old, { tasks, habits })
    try {
      localStorage.setItem('lifesync-xp', JSON.stringify(next))
    } catch {
      /* Keep XP in memory if storage is full */
    }
    const total = sum(next)
    setXp(total)
    onXpChange?.(total)
    const earned = total - sum(old)
    if (!first.current && earned > 0) setGain(earned)
    first.current = false
  }, [tasks, habits, onXpChange])

  useEffect(() => {
    if (!gain) return
    const timer = setTimeout(() => setGain(0), 1600)
    return () => clearTimeout(timer)
  }, [gain, xp])

  return { xp, gain }
}

/** Compact minimized XP & Trophy pill docked in the topbar beside Notifications. */
export function XpTopbarPill({
  xp,
  onClick,
}: {
  xp: number
  onClick: () => void
}) {
  const level = getLevelFromXp(xp)
  const inLevel = xp % 100
  const league = getLeagueForLevel(level)

  return (
    <button
      type="button"
      className="xp-topbar-pill"
      onClick={onClick}
      title={`${league.name} League · Level ${level} · ${xp} XP (${100 - inLevel} to Lv ${level + 1})`}
      aria-label={`${league.name} League, Level ${level}, ${xp} XP`}
    >
      <LeagueTrophy leagueId={league.id} size={24} />
      <span className="xp-topbar-meta">
        <strong className="tabular">Lv {level}</strong>
        <span className="xp-topbar-mini-track" aria-hidden="true">
          <i style={{ width: `${inLevel}%`, background: league.color }} />
        </span>
      </span>
    </button>
  )
}

/** Full pictorial XP & Trophy Card — displayed on Today (and Trophy Case at bottom of Analytics). */
export default function XpCard({
  xp,
  gain = 0,
  onOpenTrophies,
  className = '',
}: {
  xp: number
  gain?: number
  onOpenTrophies?: () => void
  className?: string
}) {
  const level = getLevelFromXp(xp)
  const inLevel = xp % 100
  const league = getLeagueForLevel(level)
  const badgeStyle = getLeagueBadgeStyle(league.id)

  return (
    <section className={`xp-card ${className}`} aria-label="Experience points and trophies">
      <ProgressRing
        percent={inLevel}
        size={60}
        stroke={5}
        from={league.color}
        to="#ef4444"
        trackColor="rgba(148,163,184,0.22)"
        label={`Level ${level} progress: ${inLevel} of 100 XP`}
      >
        <LevelMedal level={level} size={40} />
      </ProgressRing>

      <div className="xp-body">
        <div className="xp-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong>Lv {level}</strong>
            <span className="xp-league-badge" style={badgeStyle}>
              <LeagueTrophy leagueId={league.id} size={15} />
              {league.name}
            </span>
          </div>
          <div className="xp-mini-league-row" aria-label="League progression">
            {LEAGUES.map(item => (
              <LeagueTrophy
                key={item.id}
                leagueId={item.id}
                size={18}
                locked={level < item.minLevel}
              />
            ))}
          </div>
        </div>
        <div
          className="xp-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={inLevel}
        >
          <div style={{ width: `${inLevel}%`, background: league.color }} />
        </div>
        <div className="xp-stats-row">
          <small className="tabular">{xp} XP</small>
          <small className="tabular">{inLevel} / 100 · Lv {level + 1}</small>
        </div>
      </div>

      <button
        type="button"
        className="xp-trophy-pedestal"
        onClick={onOpenTrophies}
        title={`${league.name} League Trophy — open Trophy Case`}
        aria-label={`Open Trophy Case (${league.name} League)`}
      >
        <LeagueTrophy leagueId={league.id} size={42} />
      </button>

      {gain > 0 && (
        <div className="xp-burst tabular" role="status">
          +{gain} XP
        </div>
      )}
    </section>
  )
}

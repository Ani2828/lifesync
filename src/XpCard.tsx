import { useEffect, useRef, useState } from 'react'
import { Award, Flower2, Leaf, Sprout } from 'lucide-react'
import ProgressRing from './components/visuals/ProgressRing'
import { getLeagueForLevel } from './utils/tokenEconomy'
import './XpCard.css'

type Props = {
  tasks: { id: number; done: boolean }[]
  habits: { id: number; completedDates: string[] }[]
  onXpChange?: (xp: number) => void
}
type Ledger = Record<string, number>

const read = (): Ledger => {
  try { return JSON.parse(localStorage.getItem('lifesync-xp') || '{}') } catch { return {} }
}

/** Un-ticking takes XP back. Deleting a finished item keeps the XP you earned. */
function reconcile(old: Ledger, { tasks, habits }: Props) {
  const next = { ...old }
  for (const task of tasks) {
    if (task.done) next[`t:${task.id}`] = 10
    else delete next[`t:${task.id}`]
  }
  for (const habit of habits) {
    const prefix = `h:${habit.id}:`
    for (const key of Object.keys(next)) if (key.startsWith(prefix) && !habit.completedDates.includes(key.slice(prefix.length))) delete next[key]
    for (const date of habit.completedDates) next[prefix + date] = 15
  }
  return next
}

const sum = (ledger: Ledger) => Object.values(ledger).reduce((a, b) => a + b, 0)

export default function XpCard(props: Props) {
  const [xp, setXp] = useState(() => sum(read()))
  const [gain, setGain] = useState(0)
  const first = useRef(true)
  const { onXpChange } = props

  useEffect(() => {
    const old = read()
    const next = reconcile(old, props)
    try { localStorage.setItem('lifesync-xp', JSON.stringify(next)) } catch { /* Keep XP in memory if storage is full */ }
    const total = sum(next)
    setXp(total)
    onXpChange?.(total)
    const earned = total - sum(old)
    if (!first.current && earned > 0) setGain(earned)
    first.current = false
  }, [props.tasks, props.habits, onXpChange])

  useEffect(() => {
    if (!gain) return
    const timer = setTimeout(() => setGain(0), 1600)
    return () => clearTimeout(timer)
  }, [gain, xp])

  const level = Math.floor(xp / 100) + 1
  const inLevel = xp % 100
  const league = getLeagueForLevel(level)
  const LevelIcon = [Sprout, Leaf, Flower2, Award][Math.min(level - 1, 3)]

  return (
    <section className="xp-card" aria-label="Experience points">
      <ProgressRing
        percent={inLevel}
        size={58}
        stroke={5}
        from="#facc15"
        to="#ef4444"
        trackColor="rgba(255,255,255,0.16)"
        label={`Level ${level} progress: ${inLevel} of 100 XP`}
      >
        <span key={xp} className="xp-flower" aria-hidden="true">
          <LevelIcon size={20} strokeWidth={1.8} />
        </span>
      </ProgressRing>
      <div className="xp-body">
        <div className="xp-row">
          <strong>Level {level}</strong>
          <span
            className="xp-league-pill"
            style={{ color: league.color, borderColor: league.color }}
          >
            {league.name}
          </span>
        </div>
        <div className="xp-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={inLevel}>
          <div style={{ width: `${inLevel}%` }} />
        </div>
        <small className="tabular">{xp} XP · {100 - inLevel} to Lv {level + 1}</small>
      </div>
      {gain > 0 && (
        <div className="xp-burst tabular" role="status">
          +{gain} XP
        </div>
      )}
    </section>
  )
}

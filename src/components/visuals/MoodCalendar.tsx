import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import MoodGlyph from './MoodGlyph'

import { normalizeLegacyMood } from '../../utils/yearTrackers'

const moodClass = (label: string) => {
  const norm = normalizeLegacyMood(label).toLowerCase()
  if (norm === 'joyful') return 'mood-joyful'
  if (norm === 'calm') return 'mood-calm'
  if (norm === 'excited') return 'mood-excited'
  if (norm === 'angry') return 'mood-angry'
  if (norm === 'anxious') return 'mood-anxious'
  if (norm === 'tired') return 'mood-tired'
  return 'mood-sad'
}

const toKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export default function MoodCalendar({
  history,
  todayKey,
  todayMood,
}: {
  history: Record<string, string>
  todayKey: string
  todayMood: string
}) {
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [hovered, setHovered] = useState<string | null>(null)

  const merged = useMemo(() => {
    const map: Record<string, string> = { ...history }
    if (todayMood) map[todayKey] = todayMood
    return map
  }, [history, todayKey, todayMood])

  const year = cursor.getFullYear()
  const monthIdx = cursor.getMonth()
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate()
  const firstWeekday = (new Date(year, monthIdx, 1).getDay() + 6) % 7 // Mon=0

  const monthPrefix = `${year}-${String(monthIdx + 1).padStart(2, '0')}-`
  const counts = useMemo(() => {
    const summary: Record<string, number> = {}
    for (const [dateKey, label] of Object.entries(merged)) {
      if (dateKey.startsWith(monthPrefix) && label) {
        summary[label] = (summary[label] || 0) + 1
      }
    }
    return summary
  }, [merged, monthPrefix])

  const monthTotal = Object.values(counts).reduce((a, b) => a + b, 0)

  return (
    <article className="panel mood-calendar-panel">
      <div className="visual-card-head">
        <div>
          <span className="section-kicker">MOOD CALENDAR</span>
          <h3>{cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h3>
          <p>{hovered ?? (monthTotal ? `${monthTotal} check-ins recorded` : 'Check in on Today to fill your calendar')}</p>
        </div>
        <div className="month-controls">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => setCursor(new Date(year, monthIdx - 1, 1))}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setCursor(new Date(year, monthIdx + 1, 1))}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="mood-calendar-weekdays" aria-hidden="true">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
          <span key={day}>{day}</span>
        ))}
      </div>

      <div className="mood-calendar-grid">
        {Array.from({ length: firstWeekday }, (_, idx) => (
          <span key={`blank-${idx}`} className="mood-cal-cell is-empty" aria-hidden="true" />
        ))}
        {Array.from({ length: daysInMonth }, (_, idx) => {
          const day = idx + 1
          const key = toKey(new Date(year, monthIdx, day))
          const label = merged[key] || ''
          const tip = label ? `${key}: ${label}` : `${key}: No mood check-in`
          return (
            <div
              key={key}
              className={`mood-cal-cell ${label ? `has-mood ${moodClass(label)}` : ''} ${key === todayKey ? 'is-today' : ''}`}
              title={tip}
              aria-label={tip}
              onMouseEnter={() => setHovered(tip)}
              onMouseLeave={() => setHovered(null)}
            >
              <span>{day}</span>
              {label && <MoodGlyph mood={label} size={14} />}
            </div>
          )
        })}
      </div>

      {monthTotal > 0 && (
        <div className="mood-cal-summary">
          {Object.entries(counts).map(([label, n]) => (
            <span key={label} className="mood-summary-chip">
              <MoodGlyph mood={label} size={14} /> {label} · {n}
            </span>
          ))}
        </div>
      )}
    </article>
  )
}

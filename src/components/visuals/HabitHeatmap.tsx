import { useMemo, useState } from 'react'
import RangeFilter, { type ChartRange } from './RangeFilter'

type HabitLike = { id: number; name: string; completedDates: string[] }

const toKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export default function HabitHeatmap({ habits }: { habits: HabitLike[] }) {
  const [range, setRange] = useState<ChartRange>('month')
  const [hovered, setHovered] = useState<string | null>(null)

  const cells = useMemo(() => {
    const countMap = new Map<string, number>()
    for (const habit of habits) {
      for (const d of habit.completedDates) {
        countMap.set(d, (countMap.get(d) || 0) + 1)
      }
    }
    const dayCount = range === 'week' ? 7 : range === 'month' ? 28 : 182
    const today = new Date()
    const totalHabits = Math.max(1, habits.length)
    return Array.from({ length: dayCount }, (_, i) => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (dayCount - 1 - i))
      const key = toKey(d)
      const count = countMap.get(key) || 0
      const ratio = count / totalHabits
      const level = count === 0 ? 0 : ratio >= 0.9 ? 4 : ratio >= 0.6 ? 3 : ratio >= 0.3 ? 2 : 1
      const label = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
      return {
        key,
        shortDay: d.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNum: d.getDate(),
        count,
        level,
        tooltip: `${label}: ${count} of ${habits.length} ${habits.length === 1 ? 'habit' : 'habits'} completed`,
      }
    })
  }, [habits, range])

  const totalCheckins = cells.reduce((sum, cell) => sum + cell.count, 0)

  return (
    <article className="panel heatmap-panel">
      <div className="visual-card-head">
        <div>
          <span className="section-kicker">HABIT HEATMAP</span>
          <h3>Consistency at a glance</h3>
          <p>{hovered ?? `${totalCheckins} check-ins in this ${range === 'year' ? '6-month view' : range}`}</p>
        </div>
        <RangeFilter value={range} onChange={setRange} label="Habit heatmap range" />
      </div>

      {habits.length === 0 ? (
        <div className="empty-habits">
          <p>Add a habit on Today or Plans to start filling your heatmap.</p>
        </div>
      ) : (
        <div className="heatmap-scroll">
          <div
            className={`heatmap-grid ${range === 'week' ? 'is-week' : range === 'month' ? 'is-month' : 'is-year'}`}
            role="list"
            aria-label="Habit completion heatmap"
          >
            {cells.map(cell => (
              <button
                key={cell.key}
                type="button"
                role="listitem"
                className={`heatmap-cell lvl-${cell.level}`}
                aria-label={cell.tooltip}
                title={cell.tooltip}
                onMouseEnter={() => setHovered(cell.tooltip)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(cell.tooltip)}
                onBlur={() => setHovered(null)}
              >
                {range === 'week' && (
                  <>
                    <span>{cell.shortDay}</span>
                    <strong>{cell.count}</strong>
                  </>
                )}
                {range === 'month' && <span>{cell.dayNum}</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="heatmap-legend">
        <span>{range === 'year' ? 'Last 26 weeks' : range === 'month' ? 'Last 28 days' : 'Last 7 days'}</span>
        <span className="heatmap-scale" aria-hidden="true">
          Less
          <i style={{ background: 'var(--surface-alt)' }} />
          <i style={{ background: '#fef9c3' }} />
          <i style={{ background: '#facc15' }} />
          <i style={{ background: '#ef4444' }} />
          <i style={{ background: '#991b1b' }} />
          More
        </span>
      </div>
    </article>
  )
}

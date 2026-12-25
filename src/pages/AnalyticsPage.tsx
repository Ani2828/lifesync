import { useMemo, useState } from 'react'
import { ChartNoAxesCombined } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import HabitHeatmap from '../components/visuals/HabitHeatmap'
import MoodCalendar from '../components/visuals/MoodCalendar'
import RangeFilter, { type ChartRange } from '../components/visuals/RangeFilter'
import { getToday, toDateKey } from '../utils/storage'
import type { Habit, MoneyEntry, ReadingBook, Task } from '../types'

export default function AnalyticsPage({
  tasks,
  habits,
  movement,
  entries,
  books,
  moodHistory,
  todayKey,
  todayMood,
}: {
  tasks: Task[]
  habits: Habit[]
  movement: number
  entries: MoneyEntry[]
  books: ReadingBook[]
  moodHistory: Record<string, string>
  todayKey: string
  todayMood: string
}) {
  const [range, setRange] = useState<ChartRange>('month')
  const today = getToday()
  const month = today.slice(0, 7)
  const monthTasks = tasks.filter(task => task.date.startsWith(month))
  const completedTasks = monthTasks.filter(task => task.done).length
  const monthHabits = habits.reduce(
    (sum, habit) => sum + habit.completedDates.filter(date => date.startsWith(month)).length,
    0,
  )
  const monthMoney = entries.filter(entry => entry.date.startsWith(month))
  const spent = monthMoney
    .filter(entry => entry.kind === 'Expense')
    .reduce((sum, entry) => sum + entry.amount, 0)
  const read = books.reduce((sum, book) => sum + book.currentPage, 0)

  const data = useMemo(() => {
    const now = new Date()
    if (range === 'week') {
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - i))
        const key = toDateKey(d)
        const dated = tasks.filter(task => task.date === key)
        const doneHabitsDay = habits.filter(h => h.completedDates.includes(key)).length
        return {
          label: d.toLocaleDateString('en-US', { weekday: 'short' }),
          plans: dated.length ? Math.round((dated.filter(t => t.done).length / dated.length) * 100) : 0,
          rituals: habits.length ? Math.round((doneHabitsDay / habits.length) * 100) : 0,
        }
      })
    }
    if (range === 'year') {
      return Array.from({ length: 12 }, (_, idx) => {
        const d = new Date(now.getFullYear(), now.getMonth() - 11 + idx, 1)
        const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-`
        const daysInM = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
        const dated = tasks.filter(t => t.date.startsWith(prefix))
        const hCount = habits.reduce((sum, h) => sum + h.completedDates.filter(dt => dt.startsWith(prefix)).length, 0)
        return {
          label: d.toLocaleDateString('en-US', { month: 'short' }),
          plans: dated.length ? Math.round((dated.filter(t => t.done).length / dated.length) * 100) : 0,
          rituals: habits.length ? Math.min(100, Math.round((hCount / (habits.length * daysInM)) * 100)) : 0,
        }
      })
    }
    return Array.from({ length: 4 }, (_, index) => {
      const start = index * 7
      const days = Array.from({ length: 7 }, (_, day) => {
        const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (27 - (start + day)))
        return toDateKey(date)
      })
      const datedTasks = tasks.filter(task => days.includes(task.date))
      return {
        label: `Week ${index + 1}`,
        plans: datedTasks.length ? Math.round((datedTasks.filter(task => task.done).length / datedTasks.length) * 100) : 0,
        rituals: habits.length
          ? Math.round(
              (habits.reduce((sum, habit) => sum + habit.completedDates.filter(date => days.includes(date)).length, 0) /
                (habits.length * 7)) *
                100,
            )
          : 0,
      }
    })
  }, [tasks, habits, range])

  return (
    <section className="analytics-page">
      <div className="analytics-hero">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-line" /> ANALYTICS
          </span>
          <h1>
            Your life, in view<span className="title-period">.</span>
          </h1>
          <p>Real activity across tasks, habits, health, spending, and reading.</p>
        </div>
        <span className="analytics-hero-icon">
          <ChartNoAxesCombined size={28} />
        </span>
      </div>
      <div className="analytics-stat-grid">
        <article className="panel analytics-stat">
          <span className="section-kicker">PLANS COMPLETED</span>
          <strong>
            {completedTasks}
            <small> / {monthTasks.length}</small>
          </strong>
          <p>This month</p>
        </article>
        <article className="panel analytics-stat">
          <span className="section-kicker">HABIT CHECK-INS</span>
          <strong>{monthHabits}</strong>
          <p>Little rituals tended</p>
        </article>
        <article className="panel analytics-stat">
          <span className="section-kicker">MOVEMENT TODAY</span>
          <strong>
            {movement}
            <small> min</small>
          </strong>
          <p>Every bit counts</p>
        </article>
        <article className="panel analytics-stat">
          <span className="section-kicker">PAGES READ</span>
          <strong>{read.toLocaleString()}</strong>
          <p>Across your library</p>
        </article>
      </div>
      <div className="analytics-content">
        <article className="panel analytics-chart-panel">
          <div className="chart-panel-head">
            <div>
              <span className="section-kicker">YOUR PROGRESS, AT A GLANCE</span>
              <h3>Plans & rituals</h3>
              <p>
                {range === 'week'
                  ? 'Daily completion (last 7 days)'
                  : range === 'month'
                    ? 'Weekly completion (last 4 weeks)'
                    : 'Monthly completion (last 12 months)'}
              </p>
            </div>
            <RangeFilter value={range} onChange={setRange} label="Productivity chart range" />
          </div>
          <div className="analytics-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 8, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 5" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} />
                <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--tooltip-bg)',
                    border: '1px solid var(--tooltip-border)',
                    borderRadius: 12,
                    color: 'var(--tooltip-ink)',
                    fontSize: 12,
                  }}
                  formatter={value => [`${value}%`]}
                />
                <Bar dataKey="plans" name="Plans" fill="#ef4444" radius={[6, 6, 0, 0]} />
                <Bar dataKey="rituals" name="Habits" fill="#facc15" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="analytics-legend">
            <span>
              <i /> Plans
            </span>
            <span>
              <i /> Habits
            </span>
          </div>
        </article>
        <article className="panel analytics-money">
          <span className="section-kicker">MONEY NOTICED</span>
          <span className="analytics-money-value">₹{spent.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
          <p>Recorded spending this month</p>
          <div className="growth-prompt-rule" />
          <span className="section-kicker">SUMMARY</span>
          <h3>Spot patterns across weeks and months.</h3>
          <p>Switch any chart between Week, Month, and Year to zoom in or out.</p>
        </article>
      </div>
      <div className="analytics-visual-grid">
        <HabitHeatmap habits={habits} />
        <MoodCalendar history={moodHistory} todayKey={todayKey} todayMood={todayMood} />
      </div>
    </section>
  )
}

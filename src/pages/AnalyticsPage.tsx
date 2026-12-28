import { useEffect, useMemo, useState } from 'react'
import { ChartNoAxesCombined } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import DailyMetricChart, { type DailyMetricPoint } from '../components/visuals/DailyMetricChart'
import AnnualTrackersHub from '../components/visuals/AnnualTrackersHub'
import HabitHeatmap from '../components/visuals/HabitHeatmap'
import MoodCalendar from '../components/visuals/MoodCalendar'
import ProgressRing from '../components/visuals/ProgressRing'
import RangeFilter, { type ChartRange } from '../components/visuals/RangeFilter'
import { TrophyShowcase } from '../components/visuals/TrophyEmblem'
import XpCard from '../XpCard'
import { getToday, toDateKey } from '../utils/storage'
import { normalizeLegacyMood } from '../utils/yearTrackers'
import { useStepsTracker } from '../hooks/useStepsTracker'
import type { Habit, MoneyEntry, ReadingBook, Task, WellnessLog } from '../types'

const SPENDING_COLORS = ['#ef4444', '#facc15', '#52525b', '#991b1b', '#ca8a04', '#a1a1aa']
const MOOD_COLORS: Record<string, string> = {
  Joyful: '#fde047',
  Calm: '#6ee7b7',
  Excited: '#f9a8d4',
  Sad: '#93c5fd',
  Angry: '#fb923c',
  Anxious: '#c4b5fd',
  Tired: '#a1a1aa',
  Great: '#fde047',
  Good: '#6ee7b7',
  Okay: '#a1a1aa',
  'A little off': '#c4b5fd',
  Low: '#93c5fd',
}

export default function AnalyticsPage({
  tasks,
  habits,
  movement,
  wellnessLogs,
  entries,
  books,
  readingLogs,
  moodHistory,
  todayKey,
  todayMood,
  totalXp = 0,
  xpGain = 0,
  onToggleHabitDate,
  onSetMoodForDate,
}: {
  tasks: Task[]
  habits: Habit[]
  movement: number
  wellnessLogs: WellnessLog[]
  entries: MoneyEntry[]
  books: ReadingBook[]
  readingLogs: Record<string, number>
  moodHistory: Record<string, string>
  todayKey: string
  todayMood: string
  totalXp?: number
  xpGain?: number
  onToggleHabitDate?: (habitId: number, dateKey: string) => void
  onSetMoodForDate?: (dateKey: string, moodLabel: string) => void
}) {
  useEffect(() => {
    if (window.location.hash === '#trophies') {
      document.getElementById('trophies')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [])
  const [range, setRange] = useState<ChartRange>('month')
  const { map: stepsMap } = useStepsTracker()
  const today = getToday()
  const month = today.slice(0, 7)

  const monthTasks = tasks.filter(task => task.date.startsWith(month))
  const completedTasks = monthTasks.filter(task => task.done).length
  const taskPercent = monthTasks.length ? Math.round((completedTasks / monthTasks.length) * 100) : 0

  const daysPassed = Math.max(1, Number(today.slice(8, 10)))
  const monthHabits = habits.reduce(
    (sum, habit) => sum + habit.completedDates.filter(date => date.startsWith(month)).length,
    0,
  )
  const habitGoal = Math.max(1, habits.length * daysPassed)
  const habitPercent = habits.length ? Math.min(100, Math.round((monthHabits / habitGoal) * 100)) : 0

  const movePercent = Math.min(100, Math.round((movement / 30) * 100))

  const readPages = books.reduce((sum, book) => sum + book.currentPage, 0)
  const totalPages = books.reduce((sum, book) => sum + Math.max(0, book.totalPages), 0)
  const readPercent = totalPages ? Math.min(100, Math.round((readPages / totalPages) * 100)) : 0

  const currency = (value: number) => `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`

  // Build synchronized day/month buckets for every tracked metric
  const buckets = useMemo(() => {
    const base = new Date(`${today}T12:00:00`)
    if (range === 'year') {
      return Array.from({ length: 12 }, (_, idx) => {
        const d = new Date(base.getFullYear(), base.getMonth() - 11 + idx, 1)
        const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-`
        return {
          label: d.toLocaleDateString('en-US', { month: 'short' }),
          match: (dateKey: string) => dateKey.startsWith(prefix),
          isMonth: true,
        }
      })
    }
    const dayCount = range === 'week' ? 7 : 30
    return Array.from({ length: dayCount }, (_, idx) => {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - (dayCount - 1 - idx))
      const key = toDateKey(d)
      return {
        label: range === 'week' ? d.toLocaleDateString('en-US', { weekday: 'short' }) : String(d.getDate()),
        match: (dateKey: string) => dateKey === key,
        isMonth: false,
      }
    })
  }, [today, range])

  const series = useMemo(() => {
    const tasksDone: DailyMetricPoint[] = []
    const habitsDone: DailyMetricPoint[] = []
    const water: DailyMetricPoint[] = []
    const sleep: DailyMetricPoint[] = []
    const exercise: DailyMetricPoint[] = []
    const spending: DailyMetricPoint[] = []
    const income: DailyMetricPoint[] = []
    const pages: DailyMetricPoint[] = []
    const steps: DailyMetricPoint[] = []

    for (const b of buckets) {
      tasksDone.push({
        label: b.label,
        value: tasks.filter(t => t.done && b.match(t.date)).length,
      })
      habitsDone.push({
        label: b.label,
        value: habits.reduce((sum, h) => sum + h.completedDates.filter(b.match).length, 0),
      })
      const wRows = wellnessLogs.filter(w => b.match(w.date))
      const wWater = wRows.reduce((sum, w) => sum + (w.water ?? 0), 0)
      const wMove = wRows.reduce((sum, w) => sum + w.movement, 0)
      const wSleep = b.isMonth
        ? wRows.length
          ? Number((wRows.reduce((sum, w) => sum + w.sleep, 0) / wRows.length).toFixed(1))
          : 0
        : wRows[0]?.sleep ?? 0
      water.push({
        label: b.label,
        value: b.isMonth && wRows.length ? Number((wWater / wRows.length).toFixed(1)) : wWater,
      })
      sleep.push({ label: b.label, value: wSleep })
      exercise.push({ label: b.label, value: wMove })

      const bMoney = entries.filter(e => b.match(e.date))
      spending.push({
        label: b.label,
        value: bMoney.filter(e => e.kind === 'Expense').reduce((sum, e) => sum + e.amount, 0),
      })
      income.push({
        label: b.label,
        value: bMoney.filter(e => e.kind === 'Income').reduce((sum, e) => sum + e.amount, 0),
      })

      const pTotal = Object.entries(readingLogs).reduce(
        (sum, [dateKey, count]) => (b.match(dateKey) ? sum + count : sum),
        0,
      )
      pages.push({ label: b.label, value: pTotal })

      const sTotal = Object.entries(stepsMap).reduce(
        (sum, [dateKey, entry]) => (b.match(dateKey) ? sum + (entry?.value ?? 0) : sum),
        0,
      )
      steps.push({ label: b.label, value: sTotal })
    }

    return { tasksDone, habitsDone, water, sleep, exercise, spending, income, pages, steps }
  }, [buckets, tasks, habits, wellnessLogs, entries, readingLogs, stepsMap])

  const rangeStart = useMemo(() => {
    const d = new Date(`${today}T12:00:00`)
    d.setDate(d.getDate() - (range === 'week' ? 6 : range === 'month' ? 29 : 364))
    return toDateKey(d)
  }, [today, range])

  const spendingData = useMemo(() => {
    const expenses = entries.filter(e => e.kind === 'Expense' && e.date >= rangeStart && e.date <= today)
    return ['Everyday', 'Food', 'Travel', 'Home', 'Wellbeing', 'Other']
      .map((cat, idx) => ({
        name: cat,
        value: expenses.filter(e => e.category === cat).reduce((sum, e) => sum + e.amount, 0),
        color: SPENDING_COLORS[idx % SPENDING_COLORS.length],
      }))
      .filter(item => item.value > 0)
  }, [entries, rangeStart, today])

  const totalSpent = spendingData.reduce((sum, item) => sum + item.value, 0)
  const totalIncome = series.income.reduce((sum, p) => sum + p.value, 0)
  const totalPagesRange = series.pages.reduce((sum, p) => sum + p.value, 0)
  const totalTasksRange = series.tasksDone.reduce((sum, p) => sum + p.value, 0)
  const totalHabitsRange = series.habitsDone.reduce((sum, p) => sum + p.value, 0)
  const totalExerciseRange = series.exercise.reduce((sum, p) => sum + p.value, 0)
  const totalStepsRange = series.steps.reduce((sum, p) => sum + p.value, 0)
  const waterActiveDays = series.water.filter(p => p.value > 0)
  const avgWater = waterActiveDays.length
    ? (waterActiveDays.reduce((sum, p) => sum + p.value, 0) / waterActiveDays.length).toFixed(1)
    : '0'
  const sleepActiveDays = series.sleep.filter(p => p.value > 0)
  const avgSleep = sleepActiveDays.length
    ? (sleepActiveDays.reduce((sum, p) => sum + p.value, 0) / sleepActiveDays.length).toFixed(1)
    : '0'

  const moodData = useMemo(() => {
    const combined: Record<string, string> = { ...moodHistory }
    if (todayMood) combined[todayKey] = todayMood
    const counts = new Map<string, number>()
    for (const [dateKey, value] of Object.entries(combined)) {
      if (!value || dateKey < rangeStart || dateKey > todayKey) continue
      const normalized = normalizeLegacyMood(value)
      counts.set(normalized, (counts.get(normalized) ?? 0) + 1)
    }
    return [...counts.entries()].map(([name, value]) => ({
      name,
      value,
      color: MOOD_COLORS[name] ?? '#a1a1aa',
    }))
  }, [moodHistory, todayMood, todayKey, rangeStart])

  const moodTotal = moodData.reduce((sum, item) => sum + item.value, 0)

  const readingChartData = useMemo(
    () =>
      books.slice(0, 6).map(book => ({
        name: book.title.length > 14 ? `${book.title.slice(0, 13)}…` : book.title,
        percent: book.totalPages ? Math.min(100, Math.round((book.currentPage / book.totalPages) * 100)) : 0,
      })),
    [books],
  )

  return (
    <section className="analytics-page">
      <div className="analytics-hero">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-line" /> ANALYTICS
          </span>
          <h1>
            Analytics<span className="title-period">.</span>
          </h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <RangeFilter value={range} onChange={setRange} label="Analytics range" />
          <span className="analytics-hero-icon" aria-hidden="true">
            <ChartNoAxesCombined size={24} />
          </span>
        </div>
      </div>

      {/* Ring KPI Row */}
      <div className="analytics-stat-grid">
        <article className="panel analytics-stat is-ring-stat">
          <ProgressRing percent={taskPercent} size={50} stroke={5} from="#ef4444" to="#facc15" label={`Tasks ${taskPercent}%`}>
            <span className="cal-ring-num">{taskPercent}%</span>
          </ProgressRing>
          <div>
            <span className="section-kicker">TASKS</span>
            <strong>
              {completedTasks}
              <small>/{monthTasks.length}</small>
            </strong>
          </div>
        </article>
        <article className="panel analytics-stat is-ring-stat">
          <ProgressRing percent={habitPercent} size={50} stroke={5} from="#facc15" to="#ef4444" label={`Habits ${habitPercent}%`}>
            <span className="cal-ring-num">{habitPercent}%</span>
          </ProgressRing>
          <div>
            <span className="section-kicker">HABITS</span>
            <strong>{monthHabits}</strong>
          </div>
        </article>
        <article className="panel analytics-stat is-ring-stat">
          <ProgressRing percent={movePercent} size={50} stroke={5} from="#ef4444" to="#facc15" label={`Movement ${movePercent}%`}>
            <span className="cal-ring-num">{movePercent}%</span>
          </ProgressRing>
          <div>
            <span className="section-kicker">ACTIVITY</span>
            <strong>
              {movement}
              <small>m</small>
            </strong>
          </div>
        </article>
        <article className="panel analytics-stat is-ring-stat">
          <ProgressRing percent={readPercent} size={50} stroke={5} from="#facc15" to="#ef4444" label={`Reading ${readPercent}%`}>
            <span className="cal-ring-num">{readPercent}%</span>
          </ProgressRing>
          <div>
            <span className="section-kicker">PAGES</span>
            <strong>{readPages.toLocaleString()}</strong>
          </div>
        </article>
      </div>

      {/* Dedicated Chart Per Tracked Metric */}
      <div className="analytics-all-charts">
        <DailyMetricChart
          kicker="TASKS"
          title="Completed tasks"
          stat={`${totalTasksRange} done`}
          data={series.tasksDone}
          color="#ef4444"
          seriesLabel="Tasks"
          emptyLabel="No completed tasks in range"
        />
        <DailyMetricChart
          kicker="HABITS"
          title="Habit check-ins"
          stat={`${totalHabitsRange} logged`}
          data={series.habitsDone}
          color="#facc15"
          seriesLabel="Habits"
          emptyLabel="No habit check-ins in range"
        />
        <DailyMetricChart
          kicker="MONEY SPENT"
          title="Spending"
          stat={currency(totalSpent)}
          data={series.spending}
          color="#ef4444"
          prefix="₹"
          seriesLabel="Spent"
          emptyLabel="No expenses recorded"
        />
        <DailyMetricChart
          kicker="INCOME"
          title="Income"
          stat={currency(totalIncome)}
          data={series.income}
          color="#22c55e"
          prefix="₹"
          seriesLabel="Income"
          emptyLabel="No income recorded"
        />
        <DailyMetricChart
          kicker="READING"
          title="Pages read"
          stat={`${totalPagesRange} pages`}
          data={series.pages}
          color="#8b5cf6"
          unit="pages"
          seriesLabel="Pages"
          emptyLabel="Update a book page to track daily reading"
        />
        <DailyMetricChart
          kicker="HYDRATION"
          title="Water"
          stat={`${avgWater} avg / day`}
          data={series.water}
          color="#0ea5e9"
          unit="glasses"
          seriesLabel="Water"
          domainMax={8}
          emptyLabel="No water logs yet"
        />
        <DailyMetricChart
          kicker="SLEEP"
          title="Sleep hours"
          stat={`${avgSleep}h avg`}
          data={series.sleep}
          type="area"
          color="#facc15"
          unit="hrs"
          seriesLabel="Sleep"
          domainMax={12}
          emptyLabel="No sleep logs yet"
        />
        <DailyMetricChart
          kicker="EXERCISE"
          title="Movement minutes"
          stat={`${totalExerciseRange} min`}
          data={series.exercise}
          color="#f97316"
          unit="min"
          seriesLabel="Exercise"
          emptyLabel="No movement logs yet"
        />
        <div className="dmc-span-full">
          <DailyMetricChart
            kicker="STEPS"
            title="Daily steps"
            stat={`${totalStepsRange.toLocaleString('en-IN')} steps`}
            data={series.steps}
            color="#38bdf8"
            unit="steps"
            seriesLabel="Steps"
            emptyLabel="No steps recorded in range"
          />
        </div>
      </div>

      {/* Category Donuts & Books Progress */}
      <div className="analytics-all-charts">
        <article className="panel cal-chart-card">
          <div className="cal-chart-head">
            <div>
              <span className="section-kicker">SPENDING SPLIT</span>
              <h3>Categories</h3>
            </div>
            <span className="dmc-stat-pill tabular">{currency(totalSpent)}</span>
          </div>
          {spendingData.length ? (
            <div className="cal-donut-layout">
              <div className="cal-donut-box">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={spendingData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={44}
                      outerRadius={66}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {spendingData.map(entry => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={value => [currency(Number(value)), 'Spent']}
                      contentStyle={{
                        background: 'var(--tooltip-bg)',
                        border: '1px solid var(--tooltip-border)',
                        borderRadius: 12,
                        color: 'var(--tooltip-ink)',
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="cal-donut-legend">
                {spendingData.map(item => (
                  <div key={item.name} className="cal-donut-row">
                    <span className="cal-donut-swatch" style={{ background: item.color }} />
                    <span>{item.name}</span>
                    <strong>{Math.round((item.value / Math.max(1, totalSpent)) * 100)}%</strong>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="cal-chart-empty">No expenses</div>
          )}
        </article>

        <article className="panel cal-chart-card">
          <div className="cal-chart-head">
            <div>
              <span className="section-kicker">MOOD</span>
              <h3>Distribution</h3>
            </div>
            <span className="dmc-stat-pill tabular">{moodTotal} logs</span>
          </div>
          {moodData.length ? (
            <div className="cal-donut-layout">
              <div className="cal-donut-box">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={moodData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={44}
                      outerRadius={66}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {moodData.map(entry => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: 'var(--tooltip-bg)',
                        border: '1px solid var(--tooltip-border)',
                        borderRadius: 12,
                        color: 'var(--tooltip-ink)',
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="cal-donut-center">
                  <strong>{moodTotal}</strong>
                </div>
              </div>
              <div className="cal-donut-legend">
                {moodData.map(item => (
                  <div key={item.name} className="cal-donut-row">
                    <span className="cal-donut-swatch" style={{ background: item.color }} />
                    <span>{item.name}</span>
                    <strong>{item.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="cal-chart-empty">No moods logged</div>
          )}
        </article>
      </div>

      {/* Books Progress */}
      <div style={{ marginTop: 14 }}>
        <article className="panel cal-chart-card">
          <div className="cal-chart-head">
            <div>
              <span className="section-kicker">LIBRARY</span>
              <h3>Books progress</h3>
            </div>
            <span className="dmc-stat-pill tabular">{books.length} books</span>
          </div>
          {readingChartData.length ? (
            <div className="cal-chart-box" style={{ height: 195 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={readingChartData} layout="vertical" margin={{ top: 4, right: 16, left: 6, bottom: 0 }}>
                  <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 5" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} unit="%" />
                  <YAxis type="category" dataKey="name" width={92} tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} />
                  <Tooltip
                    formatter={value => [`${value}%`, 'Progress']}
                    contentStyle={{
                      background: 'var(--tooltip-bg)',
                      border: '1px solid var(--tooltip-border)',
                      borderRadius: 12,
                      color: 'var(--tooltip-ink)',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="percent" fill="#8b5cf6" radius={[0, 6, 6, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="cal-chart-empty">No books added</div>
          )}
        </article>
      </div>

      {/* Heatmaps */}
      <div className="analytics-visual-grid">
        <HabitHeatmap habits={habits} />
        <MoodCalendar history={moodHistory} todayKey={todayKey} todayMood={todayMood} />
      </div>

      {/* Unified Year in Pixels Tracker Hub (all 11 modules) */}
      <AnnualTrackersHub
        tasks={tasks}
        habits={habits}
        wellnessLogs={wellnessLogs}
        entries={entries}
        readingLogs={readingLogs}
        moodHistory={moodHistory}
        todayKey={todayKey}
        todayMood={todayMood}
        onToggleHabitDate={onToggleHabitDate}
        onSetMoodForDate={onSetMoodForDate}
      />

      {/* League & Level Trophy Case + Full XP Card (bottom of Analytics) */}
      <TrophyShowcase totalXp={totalXp} />
      <div style={{ marginTop: 14 }}>
        <XpCard xp={totalXp} gain={xpGain} className="xp-card-inline" />
      </div>
    </section>
  )
}

import { useMemo, useState } from 'react'
import {
  Bell,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock3,
  Download,
  ExternalLink,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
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
import ProgressRing from '../components/visuals/ProgressRing'
import { TasksPixelsCard, TimePixelsCard } from '../components/visuals/AnnualTrackersHub'
import {
  buildGoogleCalendarUrl,
  buildGoogleReminderUrl,
  buildMonthCalendarDays,
  downloadIcsFile,
} from '../utils/calendar'
import { getToday } from '../utils/storage'
import type { NotificationStatus } from '../hooks/useReminderAlerts'
import type { DailyReminder, Habit, Task } from '../types'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const PRIORITY_COLORS = {
  High: '#ef4444',
  Medium: '#facc15',
  Low: '#71717a',
} as const

export default function CalendarRemindersPage({
  tasks,
  habits,
  reminders,
  toggleTask,
  openAddTask,
  openEditTask,
  deleteTask,
  addReminder,
  toggleReminder,
  deleteReminder,
  permission,
  onEnableAlerts,
}: {
  tasks: Task[]
  habits: Habit[]
  reminders: DailyReminder[]
  toggleTask: (id: number) => void
  openAddTask: (date?: string) => void
  openEditTask: (task: Task) => void
  deleteTask: (id: number) => void
  addReminder: (title: string, time: string) => void
  toggleReminder: (id: number) => void
  deleteReminder: (id: number) => void
  permission: NotificationStatus
  onEnableAlerts: () => Promise<NotificationStatus>
}) {
  const today = getToday()
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [selectedDate, setSelectedDate] = useState(today)
  const [remTitle, setRemTitle] = useState('')
  const [remTime, setRemTime] = useState('09:00')
  const [exportStatus, setExportStatus] = useState('')

  const days = useMemo(() => buildMonthCalendarDays(cursor.year, cursor.month), [cursor.year, cursor.month])
  const monthPrefix = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}-`
  const monthDaysCount = new Date(cursor.year, cursor.month + 1, 0).getDate()
  const monthLabel = new Date(cursor.year, cursor.month, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>()
    for (const task of tasks) {
      const list = map.get(task.date)
      if (list) list.push(task)
      else map.set(task.date, [task])
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.time.localeCompare(b.time))
    }
    return map
  }, [tasks])

  const monthTasks = useMemo(
    () => tasks.filter(task => task.date.startsWith(monthPrefix)),
    [tasks, monthPrefix],
  )
  const monthDone = monthTasks.filter(task => task.done).length
  const monthPending = monthTasks.length - monthDone
  const monthPercent = monthTasks.length ? Math.round((monthDone / monthTasks.length) * 100) : 0
  const selectedTasks = tasksByDate.get(selectedDate) ?? []
  const remindersDone = reminders.filter(item => item.doneDate === today).length
  const remindersPercent = reminders.length ? Math.round((remindersDone / reminders.length) * 100) : 0

  const weeklyLoadData = useMemo(() => {
    const totalWeeks = Math.ceil(monthDaysCount / 7)
    return Array.from({ length: totalWeeks }, (_, idx) => {
      const startDay = idx * 7 + 1
      const endDay = Math.min(monthDaysCount, startDay + 6)
      const slice = monthTasks.filter(task => {
        const day = Number(task.date.slice(8, 10))
        return day >= startDay && day <= endDay
      })
      const done = slice.filter(task => task.done).length
      return {
        label: `W${idx + 1}`,
        done,
        open: slice.length - done,
      }
    })
  }, [monthTasks, monthDaysCount])

  const priorityData = useMemo(
    () =>
      (['High', 'Medium', 'Low'] as const)
        .map(level => ({
          name: level,
          value: monthTasks.filter(task => task.priority === level).length,
          color: PRIORITY_COLORS[level],
        }))
        .filter(item => item.value > 0),
    [monthTasks],
  )

  const selectedDateLabel = new Date(`${selectedDate}T12:00:00`).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })

  const shiftMonth = (delta: number) => {
    const next = new Date(cursor.year, cursor.month + delta, 1)
    setCursor({ year: next.getFullYear(), month: next.getMonth() })
  }

  const jumpToToday = () => {
    const now = new Date()
    setCursor({ year: now.getFullYear(), month: now.getMonth() })
    setSelectedDate(today)
  }

  const handleAddReminder = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!remTitle.trim()) return
    addReminder(remTitle.trim(), remTime || '09:00')
    setRemTitle('')
  }

  const exportMonthCalendar = () => {
    const events = [
      ...monthTasks.map(task => ({
        uid: `task-${task.id}`,
        title: task.title,
        date: task.date,
        time: task.time || '09:00',
        durationMinutes: 30,
        description: `LifeSync · ${task.priority}`,
      })),
      ...reminders.map(rem => ({
        uid: `reminder-${rem.id}`,
        title: rem.title,
        date: today,
        time: rem.time || '09:00',
        durationMinutes: 15,
        description: 'LifeSync reminder',
        daily: true,
      })),
    ]
    if (!events.length) {
      setExportStatus('Nothing to export')
      return
    }
    const slug = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}`
    downloadIcsFile(`lifesync-${slug}.ics`, events)
    setExportStatus(`Exported ${events.length} items`)
  }

  const exportSingleTask = (task: Task) => {
    downloadIcsFile(`lifesync-task-${task.date}.ics`, [
      {
        uid: `task-${task.id}`,
        title: task.title,
        date: task.date,
        time: task.time || '09:00',
        durationMinutes: 30,
        description: `LifeSync · ${task.priority}`,
      },
    ])
    setExportStatus('Exported .ics')
  }

  const exportSingleReminder = (rem: DailyReminder) => {
    downloadIcsFile(`lifesync-reminder-${rem.id}.ics`, [
      {
        uid: `reminder-${rem.id}`,
        title: rem.title,
        date: today,
        time: rem.time || '09:00',
        durationMinutes: 15,
        description: 'LifeSync reminder',
        daily: true,
      },
    ])
    setExportStatus('Exported .ics')
  }

  return (
    <section className="cal-page">
      <div className="page-intro">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-line" /> CALENDAR &amp; REMINDERS
          </span>
          <h1>
            Calendar<span className="title-period">.</span>
          </h1>
        </div>
        <div className="cal-hero-actions">
          {permission === 'default' && (
            <button type="button" className="cancel-button" onClick={() => void onEnableAlerts()}>
              <Bell size={14} /> Enable alerts
            </button>
          )}
          <button type="button" className="cancel-button" onClick={exportMonthCalendar}>
            <Download size={15} /> .ics
          </button>
          <button type="button" className="primary-action" onClick={() => openAddTask(selectedDate)}>
            <Plus size={15} /> Add task
          </button>
        </div>
      </div>

      {exportStatus && (
        <div className="cal-toast-inline" role="status">
          <span>{exportStatus}</span>
          <button type="button" onClick={() => setExportStatus('')} aria-label="Dismiss">×</button>
        </div>
      )}

      {/* Visual KPI Strip */}
      <div className="cal-stat-row">
        <article className="panel cal-stat-card is-ring">
          <ProgressRing
            percent={monthPercent}
            size={48}
            stroke={5}
            from="#ef4444"
            to="#facc15"
            label={`Month completion ${monthPercent}%`}
          >
            <span className="cal-ring-num">{monthPercent}%</span>
          </ProgressRing>
          <div>
            <span className="section-kicker">MONTH</span>
            <strong>{monthTasks.length}</strong>
          </div>
        </article>
        <article className="panel cal-stat-card">
          <span className="section-kicker">DONE</span>
          <strong>{monthDone}</strong>
        </article>
        <article className="panel cal-stat-card">
          <span className="section-kicker">OPEN</span>
          <strong>{monthPending}</strong>
        </article>
        <article className="panel cal-stat-card is-ring">
          <ProgressRing
            percent={remindersPercent}
            size={48}
            stroke={5}
            from="#facc15"
            to="#ef4444"
            label={`Reminders done ${remindersPercent}%`}
          >
            <span className="cal-ring-num">{remindersPercent}%</span>
          </ProgressRing>
          <div>
            <span className="section-kicker">REMINDERS</span>
            <strong>
              {remindersDone}
              <small> / {reminders.length}</small>
            </strong>
          </div>
        </article>
      </div>

      {/* Main Calendar + Agenda & Reminders */}
      <div className="cal-layout">
        <article className="panel cal-grid-panel">
          <div className="cal-grid-head">
            <div>
              <span className="section-kicker">MONTH</span>
              <h2>{monthLabel}</h2>
            </div>
            <div className="month-controls">
              <button type="button" aria-label="Previous month" onClick={() => shiftMonth(-1)}>
                <ChevronLeft size={17} />
              </button>
              <button type="button" className="month-current" onClick={jumpToToday}>
                Today
              </button>
              <button type="button" aria-label="Next month" onClick={() => shiftMonth(1)}>
                <ChevronRight size={17} />
              </button>
            </div>
          </div>

          <div className="cal-weekdays" aria-hidden="true">
            {WEEKDAYS.map(day => (
              <span key={day}>{day}</span>
            ))}
          </div>

          <div className="cal-days" role="grid" aria-label={monthLabel}>
            {days.map(cell => {
              const dayTasks = tasksByDate.get(cell.key) ?? []
              const anyHabit = habits.some(h => h.completedDates.includes(cell.key))
              const pendingCount = dayTasks.filter(t => !t.done).length
              return (
                <button
                  key={cell.key}
                  type="button"
                  role="gridcell"
                  aria-selected={selectedDate === cell.key}
                  aria-label={`${cell.key}: ${dayTasks.length} ${dayTasks.length === 1 ? 'task' : 'tasks'}${anyHabit ? ', habit logged' : ''}`}
                  className={`cal-day ${cell.inCurrentMonth ? '' : 'is-outside'} ${cell.isToday ? 'is-today' : ''} ${selectedDate === cell.key ? 'is-selected' : ''}`}
                  onClick={() => setSelectedDate(cell.key)}
                >
                  <span className="cal-day-num">{cell.dayNumber}</span>
                  <div className="cal-day-indicators">
                    {dayTasks.slice(0, 3).map(task => (
                      <span
                        key={task.id}
                        className={`cal-dot ${task.priority.toLowerCase()} ${task.done ? 'done' : ''}`}
                      />
                    ))}
                    {anyHabit && <span className="cal-dot habit" title="Habit logged" />}
                    {dayTasks.length > 0 && (
                      <span className="cal-day-count" title={`${pendingCount} open`}>
                        {dayTasks.length}
                      </span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>

          <div className="cal-legend">
            <span>
              <i className="cal-dot high" /> High
            </span>
            <span>
              <i className="cal-dot medium" /> Medium
            </span>
            <span>
              <i className="cal-dot low" /> Low
            </span>
            <span>
              <i className="cal-dot habit" /> Habit
            </span>
          </div>
        </article>

        <div className="cal-side">
          {/* Selected Day Tasks */}
          <article className="panel cal-agenda-panel">
            <div className="cal-panel-top">
              <div>
                <span className="section-kicker">{selectedDate === today ? 'TODAY' : 'DAY'}</span>
                <h3>{selectedDateLabel}</h3>
              </div>
              <button
                type="button"
                className="add-button"
                onClick={() => openAddTask(selectedDate)}
                aria-label={`Add task on ${selectedDate}`}
              >
                <Plus size={18} />
              </button>
            </div>

            {selectedTasks.length ? (
              <div className="cal-task-list">
                {selectedTasks.map(task => (
                  <div className={`cal-task-row ${task.done ? 'is-done' : ''}`} key={task.id}>
                    <button
                      type="button"
                      className="cal-check-btn"
                      onClick={() => toggleTask(task.id)}
                      aria-label={task.done ? `Mark ${task.title} incomplete` : `Mark ${task.title} complete`}
                    >
                      {task.done ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                    </button>
                    <div className="cal-item-copy">
                      <strong>{task.title}</strong>
                      <small>
                        <Clock3 size={11} /> {task.time} · {task.priority}
                      </small>
                    </div>
                    <div className="cal-item-actions">
                      <a
                        className="cal-mini-btn"
                        href={buildGoogleCalendarUrl(task)}
                        target="_blank"
                        rel="noreferrer"
                        title="Google Calendar"
                        aria-label={`Add ${task.title} to Google Calendar`}
                      >
                        <ExternalLink size={13} />
                      </a>
                      <button
                        type="button"
                        className="cal-mini-btn"
                        title="Download .ics"
                        aria-label={`Download calendar file for ${task.title}`}
                        onClick={() => exportSingleTask(task)}
                      >
                        <Download size={13} />
                      </button>
                      <button
                        type="button"
                        className="cal-mini-btn"
                        aria-label={`Edit task ${task.title}`}
                        onClick={() => openEditTask(task)}
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        className="cal-mini-btn is-danger"
                        aria-label={`Delete task ${task.title}`}
                        onClick={() => deleteTask(task.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="cal-empty-box">
                <CalendarDays size={18} strokeWidth={1.75} />
                <span>No tasks</span>
                <button type="button" className="text-link" style={{ margin: 0 }} onClick={() => openAddTask(selectedDate)}>
                  <Plus size={13} /> Add
                </button>
              </div>
            )}
          </article>

          {/* Daily Reminders */}
          <article className="panel cal-reminders-panel">
            <div className="cal-panel-top">
              <div>
                <span className="section-kicker">REMINDERS</span>
                <h3>Daily</h3>
              </div>
              <span className="cal-rem-ratio">
                {remindersDone}/{reminders.length}
              </span>
            </div>

            <div className="health-progress-track">
              <span style={{ width: `${remindersPercent}%` }} />
            </div>

            <form className="cal-rem-form" onSubmit={handleAddReminder}>
              <input
                value={remTitle}
                onChange={event => setRemTitle(event.target.value)}
                placeholder="Reminder"
                aria-label="New daily reminder title"
                maxLength={90}
                required
              />
              <input
                type="time"
                value={remTime}
                onChange={event => setRemTime(event.target.value)}
                aria-label="Reminder time"
              />
              <button type="submit" className="primary-action" style={{ height: 38, padding: '0 12px' }}>
                <Plus size={14} /> Add
              </button>
            </form>

            {reminders.length ? (
              <div className="cal-rem-list">
                {reminders.map(rem => {
                  const done = rem.doneDate === today
                  return (
                    <div className={`cal-rem-row ${done ? 'is-done' : ''}`} key={rem.id}>
                      <button
                        type="button"
                        className="cal-check-btn"
                        onClick={() => toggleReminder(rem.id)}
                        aria-label={done ? `Mark ${rem.title} incomplete` : `Mark ${rem.title} done`}
                      >
                        {done ? <CheckCircle2 size={17} /> : <Circle size={17} />}
                      </button>
                      <div className="cal-item-copy">
                        <strong>{rem.title}</strong>
                        <small>
                          <Clock3 size={11} /> {rem.time}
                        </small>
                      </div>
                      <div className="cal-item-actions">
                        <a
                          className="cal-mini-btn"
                          href={buildGoogleReminderUrl(rem)}
                          target="_blank"
                          rel="noreferrer"
                          title="Google Calendar"
                          aria-label={`Add daily reminder ${rem.title} to Google Calendar`}
                        >
                          <CalendarPlus size={13} />
                        </a>
                        <button
                          type="button"
                          className="cal-mini-btn"
                          title="Download .ics"
                          aria-label={`Download recurring reminder ${rem.title}`}
                          onClick={() => exportSingleReminder(rem)}
                        >
                          <Download size={13} />
                        </button>
                        <button
                          type="button"
                          className="cal-mini-btn is-danger"
                          aria-label={`Delete reminder ${rem.title}`}
                          onClick={() => deleteReminder(rem.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="cal-empty-box">
                <Bell size={16} strokeWidth={1.75} />
                <span>No reminders</span>
              </div>
            )}
          </article>
        </div>
      </div>

      {/* Visual Charts Row */}
      <div className="cal-charts-row">
        <article className="panel cal-chart-card">
          <div className="cal-chart-head">
            <div>
              <span className="section-kicker">WORKLOAD</span>
              <h3>Weekly tasks</h3>
            </div>
            <div className="cal-mini-legend">
              <span><i style={{ background: '#ef4444' }} /> Done</span>
              <span><i style={{ background: '#facc15' }} /> Open</span>
            </div>
          </div>
          <div className="cal-chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyLoadData} margin={{ top: 8, right: 6, left: -24, bottom: 0 }} barGap={4}>
                <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 5" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} />
                <Tooltip
                  cursor={{ fill: 'var(--surface-alt)' }}
                  contentStyle={{
                    background: 'var(--tooltip-bg)',
                    border: '1px solid var(--tooltip-border)',
                    borderRadius: 12,
                    color: 'var(--tooltip-ink)',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="done" name="Done" stackId="tasks" fill="#ef4444" radius={[0, 0, 4, 4]} maxBarSize={28} />
                <Bar dataKey="open" name="Open" stackId="tasks" fill="#facc15" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="panel cal-chart-card">
          <div className="cal-chart-head">
            <div>
              <span className="section-kicker">PRIORITY</span>
              <h3>Task split</h3>
            </div>
          </div>
          {priorityData.length ? (
            <div className="cal-donut-layout">
              <div className="cal-donut-box">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={priorityData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={44}
                      outerRadius={66}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {priorityData.map(entry => (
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
                  <strong>{monthTasks.length}</strong>
                </div>
              </div>
              <div className="cal-donut-legend">
                {priorityData.map(item => (
                  <div key={item.name} className="cal-donut-row">
                    <span className="cal-donut-swatch" style={{ background: item.color }} />
                    <span>{item.name}</span>
                    <strong>{item.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="cal-chart-empty">No tasks this month</div>
          )}
        </article>
      </div>

      {/* Annual Year in Pixels Trackers */}
      <TimePixelsCard />
      <TasksPixelsCard tasks={tasks} />
    </section>
  )
}

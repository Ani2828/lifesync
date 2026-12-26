import { useMemo, useState } from 'react'
import {
  Bell,
  BellOff,
  BellRing,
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
  buildGoogleCalendarUrl,
  buildGoogleReminderUrl,
  buildMonthCalendarDays,
  downloadIcsFile,
} from '../utils/calendar'
import { getToday } from '../utils/storage'
import type { NotificationStatus } from '../hooks/useReminderAlerts'
import type { DailyReminder, Habit, Task } from '../types'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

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
  onTestAlert,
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
  onTestAlert: () => void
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

  const monthTasks = tasks.filter(task => task.date.startsWith(monthPrefix))
  const monthDone = monthTasks.filter(task => task.done).length
  const monthPending = monthTasks.length - monthDone
  const selectedTasks = tasksByDate.get(selectedDate) ?? []
  const remindersDone = reminders.filter(item => item.doneDate === today).length

  const selectedDateLabel = new Date(`${selectedDate}T12:00:00`).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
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
        description: `LifeSync task · Priority: ${task.priority}`,
      })),
      ...reminders.map(rem => ({
        uid: `reminder-${rem.id}`,
        title: rem.title,
        date: today,
        time: rem.time || '09:00',
        durationMinutes: 15,
        description: 'Daily reminder from LifeSync',
        daily: true,
      })),
    ]
    if (!events.length) {
      setExportStatus('No tasks in this month or daily reminders to export yet.')
      return
    }
    const slug = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}`
    downloadIcsFile(`lifesync-${slug}.ics`, events)
    setExportStatus(`Exported ${events.length} ${events.length === 1 ? 'item' : 'items'} to lifesync-${slug}.ics.`)
  }

  const exportSingleTask = (task: Task) => {
    downloadIcsFile(`lifesync-task-${task.date}.ics`, [
      {
        uid: `task-${task.id}`,
        title: task.title,
        date: task.date,
        time: task.time || '09:00',
        durationMinutes: 30,
        description: `LifeSync task · Priority: ${task.priority}`,
      },
    ])
    setExportStatus(`Downloaded calendar invite for “${task.title}”.`)
  }

  const exportSingleReminder = (rem: DailyReminder) => {
    downloadIcsFile(`lifesync-reminder-${rem.id}.ics`, [
      {
        uid: `reminder-${rem.id}`,
        title: rem.title,
        date: today,
        time: rem.time || '09:00',
        durationMinutes: 15,
        description: 'Daily reminder from LifeSync',
        daily: true,
      },
    ])
    setExportStatus(`Downloaded daily reminder for “${rem.title}”.`)
  }

  const alertHeadline =
    permission === 'granted'
      ? 'Browser reminders are on'
      : permission === 'denied'
        ? 'Browser notifications are blocked'
        : permission === 'unsupported'
          ? 'In-app reminders only'
          : 'Turn on reminder alerts'

  const alertCopy =
    permission === 'granted'
      ? 'Scheduled tasks and daily reminders notify you automatically at their exact time while LifeSync is open.'
      : permission === 'denied'
        ? 'In-app popups still work. To allow system alerts, enable notifications for this site in browser settings.'
        : permission === 'unsupported'
          ? 'This browser does not support desktop alerts, so reminders appear inside the app.'
          : 'Allow notifications to get alerts when a task or daily reminder hits its scheduled time.'

  return (
    <section className="cal-page">
      <div className="page-intro">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-line" /> CALENDAR &amp; REMINDERS
          </span>
          <h1>
            Calendar &amp; reminders<span className="title-period">.</span>
          </h1>
          <p>Track scheduled tasks on a real monthly calendar, get timed alerts, and export to Google, Apple, or Outlook.</p>
        </div>
        <div className="cal-hero-actions">
          <button type="button" className="cancel-button" onClick={exportMonthCalendar}>
            <Download size={15} /> Export .ics
          </button>
          <button type="button" className="primary-action" onClick={() => openAddTask(selectedDate)}>
            <Plus size={15} /> Add task
          </button>
        </div>
      </div>

      {/* Live Alerts Control Strip */}
      <article className="panel cal-alert-strip">
        <div className="cal-alert-info">
          <span className={`cal-alert-badge is-${permission}`}>
            {permission === 'granted' ? (
              <BellRing size={17} strokeWidth={1.75} />
            ) : permission === 'denied' || permission === 'unsupported' ? (
              <BellOff size={17} strokeWidth={1.75} />
            ) : (
              <Bell size={17} strokeWidth={1.75} />
            )}
          </span>
          <div>
            <strong>{alertHeadline}</strong>
            <small>{exportStatus || alertCopy}</small>
          </div>
        </div>
        <div className="cal-alert-buttons">
          {permission === 'default' && (
            <button type="button" className="primary-action" onClick={() => void onEnableAlerts()}>
              <Bell size={14} /> Enable alerts
            </button>
          )}
          <button type="button" className="cancel-button" onClick={onTestAlert}>
            Send test alert
          </button>
        </div>
      </article>

      {/* Compact Real Stats */}
      <div className="cal-stat-row">
        <article className="panel cal-stat-card">
          <span className="section-kicker">THIS MONTH</span>
          <strong>{monthTasks.length}</strong>
          <small>scheduled tasks</small>
        </article>
        <article className="panel cal-stat-card">
          <span className="section-kicker">COMPLETED</span>
          <strong>{monthDone}</strong>
          <small>tasks finished</small>
        </article>
        <article className="panel cal-stat-card">
          <span className="section-kicker">REMAINING</span>
          <strong>{monthPending}</strong>
          <small>still upcoming</small>
        </article>
        <article className="panel cal-stat-card">
          <span className="section-kicker">REMINDERS</span>
          <strong>
            {remindersDone}
            <small style={{ fontFamily: 'var(--font-sans)', fontSize: 13 }}> / {reminders.length}</small>
          </strong>
          <small>tended today</small>
        </article>
      </div>

      {/* Main Calendar + Selected Day Agenda & Daily Reminders */}
      <div className="cal-layout">
        <article className="panel cal-grid-panel">
          <div className="cal-grid-head">
            <div>
              <span className="section-kicker">MONTHLY VIEW</span>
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
                    {anyHabit && <span className="cal-dot habit" title="Habit checked in" />}
                    {dayTasks.length > 0 && (
                      <span className="cal-day-count" title={`${pendingCount} remaining`}>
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
              <i className="cal-dot habit" /> Habit logged
            </span>
          </div>
        </article>

        <div className="cal-side">
          {/* Selected Day Tasks */}
          <article className="panel cal-agenda-panel">
            <div className="cal-panel-top">
              <div>
                <span className="section-kicker">{selectedDate === today ? 'TODAY’S AGENDA' : 'SELECTED DAY'}</span>
                <h3>{selectedDateLabel}</h3>
                <p>
                  {selectedTasks.length
                    ? `${selectedTasks.length} ${selectedTasks.length === 1 ? 'task' : 'tasks'} scheduled`
                    : 'No tasks scheduled yet'}
                </p>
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
                        title="Add to Google Calendar"
                        aria-label={`Add ${task.title} to Google Calendar`}
                      >
                        <ExternalLink size={13} />
                      </a>
                      <button
                        type="button"
                        className="cal-mini-btn"
                        title="Download .ics invite"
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
                <span>Nothing scheduled for this day.</span>
                <button type="button" className="text-link" style={{ margin: 0 }} onClick={() => openAddTask(selectedDate)}>
                  <Plus size={13} /> Add a task
                </button>
              </div>
            )}
          </article>

          {/* Daily Reminders */}
          <article className="panel cal-reminders-panel">
            <div className="cal-panel-top">
              <div>
                <span className="section-kicker">DAILY REMINDERS</span>
                <h3>Repeating check-ins</h3>
                <p>
                  {remindersDone} of {reminders.length} done today · alerts fire automatically at their set time.
                </p>
              </div>
              <Bell size={18} strokeWidth={1.75} style={{ color: 'var(--red)' }} />
            </div>

            <div className="health-progress-track">
              <span style={{ width: `${reminders.length ? (remindersDone / reminders.length) * 100 : 0}%` }} />
            </div>

            <form className="cal-rem-form" onSubmit={handleAddReminder}>
              <input
                value={remTitle}
                onChange={event => setRemTitle(event.target.value)}
                placeholder="Take vitamins, stretch…"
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
                          <Clock3 size={11} /> {rem.time} daily
                        </small>
                      </div>
                      <div className="cal-item-actions">
                        <a
                          className="cal-mini-btn"
                          href={buildGoogleReminderUrl(rem)}
                          target="_blank"
                          rel="noreferrer"
                          title="Add daily reminder to Google Calendar"
                          aria-label={`Add daily reminder ${rem.title} to Google Calendar`}
                        >
                          <CalendarPlus size={13} />
                        </a>
                        <button
                          type="button"
                          className="cal-mini-btn"
                          title="Download recurring .ics"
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
                <span>No daily reminders yet. Add one above with a time.</span>
              </div>
            )}
          </article>
        </div>
      </div>
    </section>
  )
}

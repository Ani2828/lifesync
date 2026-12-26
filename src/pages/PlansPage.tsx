import { useEffect, useState } from 'react'
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Flame,
  Pencil,
  Plus,
  Sprout,
  Target,
  Trash2,
  X,
} from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { getToday, nextId, readSaved, saveLocal, toDateKey } from '../utils/storage'
import type { GoalPlan, Habit, Task } from '../types'

export default function PlansPage({
  tasks,
  habits,
  toggleTask,
  toggleHabitDate,
  openAddTask,
  openEditTask,
  deleteTask,
  onAddHabit,
  openEditHabit,
  deleteHabit,
}: {
  tasks: Task[]
  habits: Habit[]
  toggleTask: (id: number) => void
  toggleHabitDate: (id: number, date: string) => void
  openAddTask: (date?: string) => void
  openEditTask: (task: Task) => void
  deleteTask: (id: number) => void
  onAddHabit: () => void
  openEditHabit: (habit: Habit) => void
  deleteHabit: (id: number) => void
}) {
  const [selectedDate, setSelectedDate] = useState(getToday())
  const [weekOffset, setWeekOffset] = useState(0)
  const [view, setView] = useState<'week' | 'month' | 'goals'>('week')
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [goals, setGoals] = useState<GoalPlan[]>(() => readSaved('lifesync-goals', []))
  const [goalTitle, setGoalTitle] = useState('')
  const [goalArea, setGoalArea] = useState('Personal growth')
  const [goalDate, setGoalDate] = useState('')
  const [addingGoal, setAddingGoal] = useState(false)
  const [stepDrafts, setStepDrafts] = useState<Record<number, string>>({})

  useEffect(() => {
    saveLocal('lifesync-goals', goals)
  }, [goals])

  const start = new Date()
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7) + weekOffset * 7)
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    const key = toDateKey(date)
    return { key, date, label: date.toLocaleDateString('en-US', { weekday: 'short' }), number: date.getDate() }
  })
  const shiftWeek = (delta: number) => {
    const current = new Date(`${selectedDate}T12:00:00`)
    current.setDate(current.getDate() + delta * 7)
    setWeekOffset(value => value + delta)
    setSelectedDate(toDateKey(current))
  }
  const jumpToThisWeek = () => {
    setWeekOffset(0)
    setSelectedDate(getToday())
  }
  const selected = days.find(day => day.key === selectedDate) ?? days[0]
  const dayTasks = tasks.filter(task => task.date === selectedDate).sort((a, b) => a.time.localeCompare(b.time))
  const weekCount = tasks.filter(task => days.some(day => day.key === task.date)).length
  const monthDays = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const monthPrefix = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-`
  const monthKeys = Array.from({ length: monthDays }, (_, index) =>
    toDateKey(new Date(month.getFullYear(), month.getMonth(), index + 1)),
  )
  const monthWins = habits.reduce(
    (total, habit) => total + habit.completedDates.filter(day => day.startsWith(monthPrefix)).length,
    0,
  )
  const observedDays =
    month.getFullYear() === new Date().getFullYear() && month.getMonth() === new Date().getMonth()
      ? new Date().getDate()
      : monthDays
  const monthPossible = habits.length * observedDays
  const monthProgress = monthPossible ? Math.round((monthWins / monthPossible) * 100) : 0
  const mostConsistent = habits
    .map(habit => {
      const count = habit.completedDates.filter(day => day.startsWith(monthPrefix)).length
      return { ...habit, count, percent: Math.round((count / Math.max(1, observedDays)) * 100) }
    })
    .sort((a, b) => b.percent - a.percent || b.count - a.count)
    .slice(0, 15)

  let runningTaskStreak = 0
  let bestTaskStreak = 0
  const taskProgressRows = monthKeys
    .map(key => {
      const datedTasks = tasks.filter(task => task.date === key)
      const done = datedTasks.filter(task => task.done).length
      runningTaskStreak = datedTasks.length > 0 && done === datedTasks.length ? runningTaskStreak + 1 : 0
      bestTaskStreak = Math.max(bestTaskStreak, runningTaskStreak)
      return {
        key,
        datedTasks,
        done,
        percent: datedTasks.length ? Math.round((done / datedTasks.length) * 100) : 0,
        currentStreak: runningTaskStreak,
        bestStreak: bestTaskStreak,
      }
    })
    .filter(day => day.datedTasks.length > 0)

  const monthlyTrend = Array.from({ length: Math.ceil(monthDays / 7) }, (_, weekIndex) => {
    const daysInWeek = monthKeys.slice(weekIndex * 7, weekIndex * 7 + 7)
    const habitChecks = habits.reduce(
      (total, habit) => total + daysInWeek.filter(key => habit.completedDates.includes(key)).length,
      0,
    )
    const habitSlots = habits.length * daysInWeek.length
    const weekTasks = tasks.filter(task => daysInWeek.includes(task.date))
    const doneTasks = weekTasks.filter(task => task.done).length
    return {
      week: `Week ${weekIndex + 1}`,
      habits: habitSlots ? Math.round((habitChecks / habitSlots) * 100) : 0,
      tasks: weekTasks.length ? Math.round((doneTasks / weekTasks.length) * 100) : 0,
    }
  })

  function createGoal(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!goalTitle.trim()) return
    setGoals(current => [
      ...current,
      { id: nextId(current), title: goalTitle.trim(), area: goalArea, targetDate: goalDate, steps: [] },
    ])
    setGoalTitle('')
    setGoalDate('')
    setAddingGoal(false)
  }

  function addGoalStep(goalId: number) {
    const stepTitle = (stepDrafts[goalId] ?? '').trim()
    if (!stepTitle) return
    setGoals(current =>
      current.map(goal =>
        goal.id === goalId
          ? { ...goal, steps: [...goal.steps, { id: nextId(goal.steps), title: stepTitle, done: false }] }
          : goal,
      ),
    )
    setStepDrafts(current => ({ ...current, [goalId]: '' }))
  }

  function toggleGoalStep(goalId: number, stepId: number) {
    setGoals(current =>
      current.map(goal =>
        goal.id === goalId
          ? { ...goal, steps: goal.steps.map(step => (step.id === stepId ? { ...step, done: !step.done } : step)) }
          : goal,
      ),
    )
  }

  function deleteGoalStep(goalId: number, stepId: number) {
    setGoals(current =>
      current.map(goal =>
        goal.id === goalId ? { ...goal, steps: goal.steps.filter(step => step.id !== stepId) } : goal,
      ),
    )
  }

  return (
    <section className="planner-page">
      <div className="page-intro">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-line" /> SCHEDULE
          </span>
          <h1>
            Your plans<span className="title-period">.</span>
          </h1>
          <p>Manage weekly plans, monthly habits, and goals.</p>
        </div>
        <button
          className="primary-action"
          onClick={() => (view === 'goals' ? setAddingGoal(true) : view === 'month' ? onAddHabit() : openAddTask(selectedDate))}
        >
          <Plus size={15} /> {view === 'goals' ? 'Add a goal' : view === 'month' ? 'Add a habit' : 'Add a plan'}
        </button>
      </div>

      <div className="planner-tabs" role="tablist" aria-label="Planner views">
        <button
          className={view === 'week' ? 'active' : ''}
          role="tab"
          aria-selected={view === 'week'}
          onClick={() => setView('week')}
        >
          <CalendarDays size={15} /> Weekly planner
        </button>
        <button
          className={view === 'month' ? 'active' : ''}
          role="tab"
          aria-selected={view === 'month'}
          onClick={() => setView('month')}
        >
          <CalendarDays size={15} /> Monthly habit tracker
        </button>
        <button
          className={view === 'goals' ? 'active' : ''}
          role="tab"
          aria-selected={view === 'goals'}
          onClick={() => setView('goals')}
        >
          <Target size={15} /> Goal planner
        </button>
      </div>

      {view === 'week' && (
        <>
          <div className="week-card panel">
            <div className="week-card-heading">
              <div>
                <span className="section-kicker">YOUR WEEK AT A GLANCE</span>
                <h2>
                  {days[0].date.toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    ...(days[0].date.getFullYear() !== days[6].date.getFullYear() ? { year: 'numeric' } : {}),
                  })}{' '}
                  –{' '}
                  {days[6].date.toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    ...(days[0].date.getFullYear() !== days[6].date.getFullYear() ? { year: 'numeric' } : {}),
                  })}
                </h2>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <span className="week-count">{weekCount} {weekCount === 1 ? 'plan' : 'plans'} this week</span>
                <div className="month-controls" role="group" aria-label="Change week">
                  <button type="button" aria-label="Previous week" onClick={() => shiftWeek(-1)}>
                    <ChevronLeft size={17} />
                  </button>
                  <button type="button" className="month-current" onClick={jumpToThisWeek} disabled={weekOffset === 0 && selectedDate === getToday()}>
                    This week
                  </button>
                  <button type="button" aria-label="Next week" onClick={() => shiftWeek(1)}>
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            </div>
            <div className="week-strip">
              {days.map(day => {
                const count = tasks.filter(task => task.date === day.key).length
                const done = tasks.filter(task => task.date === day.key && task.done).length
                return (
                  <button
                    key={day.key}
                    className={`week-day ${selectedDate === day.key ? 'selected' : ''} ${day.key === getToday() ? 'is-today' : ''}`}
                    onClick={() => setSelectedDate(day.key)}
                  >
                    <small>{day.label}</small>
                    <strong>{day.number}</strong>
                    <span>{count ? `${done}/${count} planned` : 'Open day'}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="plans-layout">
            <article className="panel day-plan-panel">
              <div className="panel-heading">
                <div>
                  <span className="section-kicker">YOUR DAY, YOUR WAY</span>
                  <h3>
                    {selectedDate === getToday()
                      ? 'Today’s plans'
                      : `${selected.date.toLocaleDateString('en-US', { weekday: 'long' })} plans`}
                  </h3>
                  <p>
                    {selected.date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })} ·{' '}
                    {dayTasks.length ? `${dayTasks.length} ${dayTasks.length === 1 ? 'plan' : 'plans'}` : 'Nothing planned yet'}
                  </p>
                </div>
                <button className="add-button" onClick={() => openAddTask(selectedDate)} aria-label="Add plan">
                  <Plus size={18} />
                </button>
              </div>
              {dayTasks.length ? (
                <div className="plan-timeline">
                  {dayTasks.map(task => (
                    <div className={`plan-row ${task.done ? 'task-done' : ''}`} key={task.id}>
                      <time>{task.time}</time>
                      <span className="timeline-rail">
                        <i />
                      </span>
                      <button
                        type="button"
                        className="plan-check"
                        onClick={() => toggleTask(task.id)}
                        aria-label={task.done ? `Mark ${task.title} incomplete` : `Mark ${task.title} complete`}
                      >
                        {task.done ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                      </button>
                      <button
                        type="button"
                        className="plan-row-copy"
                        onClick={() => openEditTask(task)}
                        aria-label={`Edit ${task.title}`}
                      >
                        <strong>{task.title}</strong>
                        <small>{task.priority} energy</small>
                      </button>
                      <button
                        type="button"
                        className="plan-edit"
                        onClick={() => openEditTask(task)}
                        aria-label={`Edit ${task.title}`}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="plan-delete"
                        onClick={() => deleteTask(task.id)}
                        aria-label={`Delete ${task.title}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="plan-empty">
                  <span className="empty-icon-badge">
                    <CalendarDays size={18} strokeWidth={1.75} />
                  </span>
                  <strong>Leave a little breathing room.</strong>
                  <p>Add something when it feels right.</p>
                  <button type="button" onClick={() => openAddTask(selectedDate)}>
                    <Plus size={14} /> Add a plan
                  </button>
                </div>
              )}
            </article>
            <aside className="panel week-note">
              <span className="note-flower">
                <Target size={18} strokeWidth={1.75} />
              </span>
              <span className="section-kicker">PLANNING NOTE</span>
              <h3>Focus on your top priorities.</h3>
              <p>Keep each day realistic. Completed tasks move automatically into your weekly and yearly trends.</p>
              <div className="week-note-line" />
              <span className="week-note-signoff">Steady consistency</span>
            </aside>
          </div>
        </>
      )}

      {view === 'month' && (
        <>
          <section className="panel month-tracker">
            <div className="month-heading">
              <div>
                <span className="section-kicker">MONTHLY GRID</span>
                <h2>{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h2>
                <p>Tap a day to keep track of each ritual you tend.</p>
              </div>
              <div className="month-controls">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
                >
                  <ChevronLeft size={17} />
                </button>
                <button
                  type="button"
                  className="month-current"
                  onClick={() => setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}
                >
                  This month
                </button>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>

            <div className="month-summary">
              <div className="month-ring" style={{ '--progress': `${monthProgress * 3.6}deg` } as React.CSSProperties}>
                <strong>
                  {monthProgress}
                  <small>%</small>
                </strong>
                <span>complete</span>
              </div>
              <div>
                <strong>
                  {monthWins} <small>check-ins this month</small>
                </strong>
                <p>Each small mark is proof you showed up.</p>
              </div>
              <div className="month-summary-flower">
                <Flame size={18} strokeWidth={1.75} />
              </div>
            </div>

            {habits.length ? (
              <div className="tracker-scroll">
                <table className="habit-month-table">
                  <thead>
                    <tr>
                      <th className="habit-sticky month-habit-heading">YOUR RITUALS</th>
                      {monthKeys.map((key, index) => (
                        <th
                          key={key}
                          className={`month-day-heading month-week-${Math.floor(index / 7) % 5} ${key === getToday() ? 'today-column' : ''}`}
                        >
                          <span>
                            {new Date(`${key}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 1)}
                          </span>
                          <strong>{index + 1}</strong>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {habits.map(habit => (
                      <tr key={habit.id}>
                        <th className="habit-sticky habit-month-name">
                          <div className="habit-month-row">
                            <div className="habit-month-copy">
                              <span>{habit.name}</span>
                              <small>{habit.description}</small>
                            </div>
                            <div className="habit-month-actions">
                              <button
                                type="button"
                                onClick={() => openEditHabit(habit)}
                                aria-label={`Edit habit ${habit.name}`}
                              >
                                <Pencil size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteHabit(habit.id)}
                                aria-label={`Delete habit ${habit.name}`}
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        </th>
                        {monthKeys.map((key, index) => {
                          const checked = habit.completedDates.includes(key)
                          const future = key > getToday()
                          return (
                            <td
                              key={key}
                              className={`month-cell month-week-${Math.floor(index / 7) % 5} ${key === getToday() ? 'today-column' : ''}`}
                            >
                              <button
                                type="button"
                                disabled={future}
                                className={`month-check ${checked ? 'checked' : ''}`}
                                onClick={() => toggleHabitDate(habit.id, key)}
                                aria-label={`${checked ? 'Unmark' : 'Mark'} ${habit.name} on ${key}`}
                              >
                                {checked ? <Check size={11} /> : null}
                              </button>
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="plan-empty">
                <span className="empty-icon-badge">
                  <Sprout size={18} strokeWidth={1.75} />
                </span>
                <strong>No rituals yet.</strong>
                <p>Add a small habit to start tracking your month.</p>
                <button type="button" onClick={onAddHabit}>
                  <Plus size={14} /> Add your first habit
                </button>
              </div>
            )}

            <div className="month-legend">
              <span>
                <i /> Complete
              </span>
              <span>Weeks have their own soft color</span>
              <strong>
                {monthDays} days · {habits.length} {habits.length === 1 ? 'ritual' : 'rituals'}
              </strong>
            </div>
          </section>

          <article className="panel monthly-chart-panel">
            <div className="insight-heading">
              <div>
                <span className="section-kicker">YOUR MONTH, IN MOMENTUM</span>
                <h3>Consistency through the weeks</h3>
                <p>See how habit check-ins and planned tasks moved together.</p>
              </div>
              <span className="chart-month-tag">{month.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()}</span>
            </div>
            <div className="monthly-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyTrend} margin={{ top: 8, right: 4, left: -22, bottom: 0 }} barGap={5} barCategoryGap="26%">
                  <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 5" vertical={false} />
                  <XAxis dataKey="week" tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 9 }} dy={7} />
                  <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 8 }} />
                  <Tooltip
                    cursor={{ fill: 'var(--surface-alt)' }}
                    contentStyle={{
                      background: 'var(--tooltip-bg)',
                      border: '1px solid var(--tooltip-border)',
                      borderRadius: 10,
                      color: 'var(--tooltip-ink)',
                      fontSize: 10,
                    }}
                    formatter={value => [`${value}%`]}
                  />
                  <Bar dataKey="habits" name="Habit rhythm" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={25} />
                  <Bar dataKey="tasks" name="Plans completed" fill="#facc15" radius={[4, 4, 0, 0]} maxBarSize={25} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="monthly-chart-legend">
              <span>
                <i className="habit-legend-dot" /> Habit rhythm
              </span>
              <span>
                <i className="task-legend-dot" /> Plans completed
              </span>
              <small>Percent of planned check-ins</small>
            </div>
          </article>

          <div className="month-insights">
            <article className="panel consistency-panel">
              <div className="insight-heading">
                <div>
                  <span className="section-kicker">YOUR STEADY STARS</span>
                  <h3>Most consistent habits</h3>
                  <p>Little rituals, ranked by this month’s check-ins.</p>
                </div>
                <span className="rank-badge">TOP {Math.min(15, habits.length)}</span>
              </div>
              <ol className="consistency-list">
                {mostConsistent.map((habit, index) => (
                  <li key={habit.id}>
                    <span className={`rank-number rank-${index + 1}`}>{String(index + 1).padStart(2, '0')}</span>
                    <div className="rank-copy">
                      <strong>{habit.name}</strong>
                      <small>{habit.count} check-ins</small>
                    </div>
                    <div className="rank-meter">
                      <span style={{ width: `${Math.min(100, habit.percent)}%` }} />
                    </div>
                    <strong className="rank-percent">{habit.percent}%</strong>
                  </li>
                ))}
              </ol>
              {habits.length === 0 && <p className="insight-empty">Add a ritual to start seeing your consistency.</p>}
            </article>
            <article className="panel task-progress-panel">
              <div className="insight-heading">
                <div>
                  <span className="section-kicker">THE MONTH IN MOTION</span>
                  <h3>Tasks progress</h3>
                  <p>Day-by-day follow-through, with your streaks.</p>
                </div>
                <span className="tasks-progress-icon">
                  <Target size={17} />
                </span>
              </div>
              <div className="task-progress-table-wrap">
                <table className="task-progress-table">
                  <thead>
                    <tr>
                      <th>DAY</th>
                      <th>DONE</th>
                      <th>PROGRESS</th>
                      <th>
                        CURRENT
                        <br />
                        STREAK
                      </th>
                      <th>
                        BEST
                        <br />
                        STREAK
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {taskProgressRows.slice(-12).map(day => (
                      <tr key={day.key}>
                        <td>{new Date(`${day.key}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</td>
                        <td>
                          {day.done}/{day.datedTasks.length}
                        </td>
                        <td>
                          <div className="task-progress-bar">
                            <span style={{ width: `${day.percent}%` }} />
                          </div>
                          <small>{day.percent}%</small>
                        </td>
                        <td>{day.currentStreak}</td>
                        <td>{day.bestStreak}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {taskProgressRows.length === 0 && (
                  <p className="insight-empty">Your task progress will appear here as you plan and complete things.</p>
                )}
              </div>
            </article>
          </div>
        </>
      )}

      {view === 'goals' && (
        <section className="goal-planner">
          <div className="goal-intro panel">
            <span className="goal-intro-icon">
              <Target size={20} />
            </span>
            <div>
              <span className="section-kicker">GOALS</span>
              <h2>One goal, one next step.</h2>
              <p>Break your hopes into small actions you can actually fit into your life.</p>
            </div>
          </div>

          {addingGoal && (
            <form className="goal-form panel" onSubmit={createGoal}>
              <div className="vision-form-title">
                <div>
                  <span className="section-kicker">PLANT A NEW INTENTION</span>
                  <h3>What are you working toward?</h3>
                </div>
                <button type="button" aria-label="Close form" onClick={() => setAddingGoal(false)}>
                  <X size={17} />
                </button>
              </div>
              <div className="goal-form-fields">
                <label>
                  Goal
                  <input
                    value={goalTitle}
                    onChange={event => setGoalTitle(event.target.value)}
                    placeholder="A goal that matters to you…"
                    required
                    maxLength={90}
                  />
                </label>
                <label>
                  Life area
                  <select value={goalArea} onChange={event => setGoalArea(event.target.value)}>
                    <option>Personal growth</option>
                    <option>Wellbeing</option>
                    <option>Creative life</option>
                    <option>Adventure</option>
                    <option>Relationships</option>
                    <option>Work & purpose</option>
                    <option>Home</option>
                  </select>
                </label>
                <label>
                  Target date
                  <input type="date" value={goalDate} onChange={event => setGoalDate(event.target.value)} />
                </label>
              </div>
              <div className="vision-form-actions">
                <button type="button" className="cancel-button" onClick={() => setAddingGoal(false)}>
                  Cancel
                </button>
                <button type="submit" className="save-button">
                  Save this goal <ArrowRight size={14} />
                </button>
              </div>
            </form>
          )}

          {goals.length ? (
            <div className="goal-grid">
              {goals.map((goal, index) => {
                const done = goal.steps.filter(step => step.done).length
                const percent = goal.steps.length ? Math.round((done / goal.steps.length) * 100) : 0
                return (
                  <article className={`goal-card goal-tone-${index % 4}`} key={goal.id}>
                    <div className="goal-card-top">
                      <span className="vision-area">{goal.area}</span>
                      <button
                        type="button"
                        aria-label={`Delete ${goal.title}`}
                        onClick={() => setGoals(current => current.filter(item => item.id !== goal.id))}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <h3>{goal.title}</h3>
                    {goal.targetDate && (
                      <small className="goal-due">
                        Aiming for{' '}
                        {new Date(`${goal.targetDate}T12:00:00`).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </small>
                    )}
                    <div className="goal-progress-track">
                      <span style={{ width: `${percent}%` }} />
                    </div>
                    <div className="goal-progress-copy">
                      <span>
                        {done} of {goal.steps.length} steps
                      </span>
                      <strong>{percent}%</strong>
                    </div>
                    <div className="goal-steps">
                      {goal.steps.map(step => (
                        <div className="goal-step-row" key={step.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <button
                            type="button"
                            className={`goal-step ${step.done ? 'done' : ''}`}
                            style={{ flex: 1 }}
                            onClick={() => toggleGoalStep(goal.id, step.id)}
                          >
                            <span>{step.done ? <Check size={12} /> : null}</span>
                            {step.title}
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove step ${step.title}`}
                            onClick={() => deleteGoalStep(goal.id, step.id)}
                            style={{
                              background: 'transparent',
                              border: 0,
                              color: 'var(--muted)',
                              cursor: 'pointer',
                              padding: 4,
                              display: 'inline-flex',
                            }}
                          >
                            <X size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="goal-add-step">
                      <input
                        value={stepDrafts[goal.id] ?? ''}
                        onChange={event => setStepDrafts(current => ({ ...current, [goal.id]: event.target.value }))}
                        onKeyDown={event => {
                          if (event.key === 'Enter') {
                            event.preventDefault()
                            addGoalStep(goal.id)
                          }
                        }}
                        placeholder="Add a small next step"
                      />
                      <button type="button" aria-label="Add step" onClick={() => addGoalStep(goal.id)}>
                        <Plus size={14} />
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            <div className="goal-empty panel">
              <span className="empty-icon-badge">
                <Target size={20} strokeWidth={1.75} />
              </span>
              <h3>Your next chapter starts small.</h3>
              <p>Add one goal, then turn it into a few kind, doable steps.</p>
              <button className="primary-action" onClick={() => setAddingGoal(true)}>
                <Plus size={14} /> Add your first goal
              </button>
            </div>
          )}
        </section>
      )}
    </section>
  )
}

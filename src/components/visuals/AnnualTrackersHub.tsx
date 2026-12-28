import { useEffect, useMemo, useState } from 'react'
import {
  BookOpen,
  CheckSquare,
  Clock,
  CloudMoon,
  Droplets,
  Flame,
  Footprints,
  Heart,
  Moon,
  Smile,
  Wallet,
} from 'lucide-react'
import YearInPixelsGrid from './YearInPixelsGrid'
import {
  DREAM_PIXEL_CATEGORIES,
  GRATITUDE_PIXEL_CATEGORIES,
  HABIT_STATUS_CATEGORIES,
  MOOD_PIXEL_CATEGORIES,
  READING_PIXEL_CATEGORIES,
  SLEEP_PIXEL_CATEGORIES,
  SPENDING_PIXEL_CATEGORIES,
  STEP_PIXEL_CATEGORIES,
  TASK_PIXEL_CATEGORIES,
  TIME_PIXEL_CATEGORIES,
  WATER_PIXEL_CATEGORIES,
  normalizeLegacyMood,
  readPixelMap,
  readingCategoryFor,
  savePixelMap,
  sleepCategoryFor,
  spendingCategoryFor,
  waterCategoryFor,
  type PixelCellEntry,
  type YearPixelMap,
} from '../../utils/yearTrackers'
import type { GrowthNote, Habit, MoneyEntry, Task, WellnessLog } from '../../types'
import { toDateKey } from '../../utils/storage'
import { useStepsTracker } from '../../hooks/useStepsTracker'

export type TrackerTabId =
  | 'mood'
  | 'habit'
  | 'steps'
  | 'spending'
  | 'gratitude'
  | 'dream'
  | 'time'
  | 'water'
  | 'sleep'
  | 'reading'
  | 'tasks'

const TABS: { id: TrackerTabId; label: string; icon: typeof Smile }[] = [
  { id: 'mood', label: 'Mood', icon: Smile },
  { id: 'habit', label: 'Habits', icon: Flame },
  { id: 'steps', label: 'Steps', icon: Footprints },
  { id: 'spending', label: 'Spending', icon: Wallet },
  { id: 'gratitude', label: 'Gratitude', icon: Heart },
  { id: 'dream', label: 'Dreams', icon: CloudMoon },
  { id: 'time', label: 'Time', icon: Clock },
  { id: 'water', label: 'Water', icon: Droplets },
  { id: 'sleep', label: 'Sleep', icon: Moon },
  { id: 'reading', label: 'Reading', icon: BookOpen },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
]

export function usePixelStore(storageKey: string) {
  const [map, setMap] = useState<YearPixelMap>(() => readPixelMap(storageKey))
  useEffect(() => {
    savePixelMap(storageKey, map)
  }, [storageKey, map])
  const save = (dateKey: string, entry: PixelCellEntry) =>
    setMap(prev => ({ ...prev, [dateKey]: entry }))
  const clear = (dateKey: string) =>
    setMap(prev => {
      const next = { ...prev }
      delete next[dateKey]
      return next
    })
  return { map, save, clear }
}

/** Individual embeddable trackers so every module gets its own 12x31 heatmap cleanly. */

export function StepsPixelsCard() {
  const { map, setDayEntry, clearDay } = useStepsTracker()
  return (
    <YearInPixelsGrid
      kicker="STEP TRACKER"
      title="Steps in pixels"
      icon={<Footprints size={18} strokeWidth={1.8} />}
      categories={STEP_PIXEL_CATEGORIES}
      data={map}
      valueLabel="Steps count"
      formatValue={v => `${v.toLocaleString()} steps`}
      onSaveCell={setDayEntry}
      onClearCell={clearDay}
    />
  )
}

function readGrowthNotes(): GrowthNote[] {
  try {
    const raw = JSON.parse(localStorage.getItem('lifesync-growth-notes') || '[]')
    return Array.isArray(raw) ? (raw as GrowthNote[]) : []
  } catch {
    return []
  }
}

function readWellnessLogsLocal(): WellnessLog[] {
  try {
    const raw = JSON.parse(localStorage.getItem('lifesync-wellness') || '[]')
    return Array.isArray(raw) ? (raw as WellnessLog[]) : []
  } catch {
    return []
  }
}

function noteDateKey(note: GrowthNote): string {
  if (note.entryDate && /^\d{4}-\d{2}-\d{2}$/.test(note.entryDate)) return note.entryDate
  const d = new Date(note.createdAt || Date.now())
  return toDateKey(d)
}

function classifyGratitudeCategory(note: GrowthNote): string {
  const hay = `${note.category} ${note.title} ${note.text}`.toLowerCase()
  if (/\b(family|mom|mother|dad|father|sister|brother|home|parent)\b/.test(hay)) return 'Family'
  if (/\b(friend|buddy|team|coffee|call|hangout)\b/.test(hay)) return 'Friends'
  if (/\b(health|walk|run|gym|sleep|water|workout|yoga|calm|rest)\b/.test(hay)) return 'Health'
  if (/\b(work|study|exam|project|job|career|learn|code|class)\b/.test(hay)) return 'Work'
  if (hay.includes('little joys') || hay.includes('gratitude') || hay.includes('smile')) return 'Little Things'
  return 'Other'
}

function classifyDreamCategory(note: GrowthNote): string {
  const hay = `${note.title} ${note.text} ${note.moodTag ?? ''}`.toLowerCase()
  if (/\b(scary|nightmare|chase|fear|dark|fall|trapped)\b/.test(hay)) return 'Scary'
  if (/\b(sad|cry|lost|miss|alone|grief)\b/.test(hay)) return 'Sad'
  if (/\b(strange|weird|odd|flying|float|bizarre|surreal)\b/.test(hay)) return 'Strange'
  if (/\b(happy|joy|love|laugh|peace|bright|warm|good)\b/.test(hay)) return 'Happy'
  return 'No recall'
}

export function DreamsPixelsCard({ notes }: { notes?: GrowthNote[] }) {
  const store = usePixelStore('lifesync-dreams')
  const merged = useMemo<YearPixelMap>(() => {
    const source = notes ?? readGrowthNotes()
    const out: YearPixelMap = { ...store.map }
    for (const note of source) {
      const isDream =
        note.category.toLowerCase() === 'dream' ||
        /\bdream(s|ed|t|ing)?\b/i.test(`${note.title} ${note.text}`)
      if (!isDream) continue
      const key = noteDateKey(note)
      if (!out[key]) {
        out[key] = {
          categoryId: classifyDreamCategory(note),
          note: note.title || note.text.slice(0, 80),
        }
      }
    }
    return out
  }, [notes, store.map])

  return (
    <YearInPixelsGrid
      kicker="DREAM TRACKER"
      title="Dreams in pixels"
      icon={<CloudMoon size={18} strokeWidth={1.8} />}
      categories={DREAM_PIXEL_CATEGORIES}
      data={merged}
      notePlaceholder="Dream note (private)"
      onSaveCell={store.save}
      onClearCell={store.clear}
    />
  )
}

export function GratitudePixelsCard({ notes }: { notes?: GrowthNote[] }) {
  const store = usePixelStore('lifesync-gratitude')
  const merged = useMemo<YearPixelMap>(() => {
    const source = notes ?? readGrowthNotes()
    const out: YearPixelMap = { ...store.map }
    for (const note of source) {
      if (note.category.toLowerCase() === 'dream') continue
      const key = noteDateKey(note)
      if (!out[key]) {
        out[key] = {
          categoryId: classifyGratitudeCategory(note),
          note: note.title || note.text.slice(0, 80),
        }
      }
    }
    return out
  }, [notes, store.map])

  return (
    <YearInPixelsGrid
      kicker="GRATITUDE TRACKER"
      title="Gratitude in pixels"
      icon={<Heart size={18} strokeWidth={1.8} />}
      categories={GRATITUDE_PIXEL_CATEGORIES}
      data={merged}
      notePlaceholder="Grateful for (private)"
      onSaveCell={store.save}
      onClearCell={store.clear}
    />
  )
}

export function TimePixelsCard({ wellnessLogs }: { wellnessLogs?: WellnessLog[] }) {
  const store = usePixelStore('lifesync-time-logs')
  const merged = useMemo<YearPixelMap>(() => {
    const logs = wellnessLogs ?? readWellnessLogsLocal()
    const out: YearPixelMap = {}
    for (const log of logs) {
      if (log.movement > 0) {
        out[log.date] = {
          categoryId: 'Exercise',
          value: Number((log.movement / 60).toFixed(1)),
          note: `${log.movement} min movement`,
        }
      } else if (log.sleep > 0) {
        out[log.date] = {
          categoryId: 'Sleep',
          value: log.sleep,
          note: `${log.sleep}h sleep`,
        }
      }
    }
    for (const [dateKey, entry] of Object.entries(store.map)) {
      out[dateKey] = entry
    }
    return out
  }, [wellnessLogs, store.map])

  return (
    <YearInPixelsGrid
      kicker="TIME TRACKER"
      title="Time in pixels"
      icon={<Clock size={18} strokeWidth={1.8} />}
      categories={TIME_PIXEL_CATEGORIES}
      data={merged}
      valueLabel="Hours"
      formatValue={v => `${v}h`}
      notePlaceholder="Activity note"
      onSaveCell={store.save}
      onClearCell={store.clear}
    />
  )
}

export function SpendingPixelsCard({ entries }: { entries: MoneyEntry[] }) {
  const data = useMemo<YearPixelMap>(() => {
    const totals = new Map<string, number>()
    for (const entry of entries) {
      if (entry.kind !== 'Expense') continue
      totals.set(entry.date, (totals.get(entry.date) ?? 0) + entry.amount)
    }
    const out: YearPixelMap = {}
    for (const [dateKey, total] of totals.entries()) {
      out[dateKey] = {
        categoryId: spendingCategoryFor(total),
        value: total,
      }
    }
    return out
  }, [entries])

  return (
    <YearInPixelsGrid
      kicker="SPENDING TRACKER"
      title="Spending in pixels"
      icon={<Wallet size={18} strokeWidth={1.8} />}
      categories={SPENDING_PIXEL_CATEGORIES}
      data={data}
      readOnly
      formatValue={v => `₹${v.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`}
    />
  )
}

export function ReadingPixelsCard({ readingLogs }: { readingLogs: Record<string, number> }) {
  const data = useMemo<YearPixelMap>(() => {
    const out: YearPixelMap = {}
    for (const [dateKey, pages] of Object.entries(readingLogs)) {
      if (!pages || pages <= 0) continue
      out[dateKey] = { categoryId: readingCategoryFor(pages), value: pages }
    }
    return out
  }, [readingLogs])

  return (
    <YearInPixelsGrid
      kicker="READING TRACKER"
      title="Reading in pixels"
      icon={<BookOpen size={18} strokeWidth={1.8} />}
      categories={READING_PIXEL_CATEGORIES}
      data={data}
      readOnly
      formatValue={v => `${v} pages`}
    />
  )
}

export function WaterPixelsCard({ wellnessLogs }: { wellnessLogs: WellnessLog[] }) {
  const data = useMemo<YearPixelMap>(() => {
    const out: YearPixelMap = {}
    for (const log of wellnessLogs) {
      const gl = log.water ?? 0
      if (gl <= 0) continue
      out[log.date] = { categoryId: waterCategoryFor(gl), value: gl }
    }
    return out
  }, [wellnessLogs])

  return (
    <YearInPixelsGrid
      kicker="HYDRATION TRACKER"
      title="Water in pixels"
      icon={<Droplets size={18} strokeWidth={1.8} />}
      categories={WATER_PIXEL_CATEGORIES}
      data={data}
      readOnly
      formatValue={v => `${v} gl`}
    />
  )
}

export function SleepPixelsCard({ wellnessLogs }: { wellnessLogs: WellnessLog[] }) {
  const data = useMemo<YearPixelMap>(() => {
    const out: YearPixelMap = {}
    for (const log of wellnessLogs) {
      if (!log.sleep || log.sleep <= 0) continue
      out[log.date] = { categoryId: sleepCategoryFor(log.sleep), value: log.sleep }
    }
    return out
  }, [wellnessLogs])

  return (
    <YearInPixelsGrid
      kicker="SLEEP TRACKER"
      title="Sleep in pixels"
      icon={<Moon size={18} strokeWidth={1.8} />}
      categories={SLEEP_PIXEL_CATEGORIES}
      data={data}
      readOnly
      formatValue={v => `${v}h`}
    />
  )
}

export function TasksPixelsCard({ tasks }: { tasks: Task[] }) {
  const data = useMemo<YearPixelMap>(() => {
    const byDate = new Map<string, { total: number; done: number }>()
    for (const t of tasks) {
      const cur = byDate.get(t.date) ?? { total: 0, done: 0 }
      cur.total += 1
      if (t.done) cur.done += 1
      byDate.set(t.date, cur)
    }
    const out: YearPixelMap = {}
    for (const [dateKey, { total, done }] of byDate.entries()) {
      if (done <= 0) continue
      const pct = Math.round((done / total) * 100)
      out[dateKey] = {
        categoryId: pct >= 100 ? 't3' : pct >= 50 ? 't2' : 't1',
        value: pct,
      }
    }
    return out
  }, [tasks])

  return (
    <YearInPixelsGrid
      kicker="TASKS TRACKER"
      title="Tasks in pixels"
      icon={<CheckSquare size={18} strokeWidth={1.8} />}
      categories={TASK_PIXEL_CATEGORIES}
      data={data}
      readOnly
      formatValue={v => `${v}%`}
    />
  )
}

export function HabitPixelsCard({
  habits,
  onToggleHabitDate,
}: {
  habits: Habit[]
  onToggleHabitDate?: (habitId: number, dateKey: string) => void
}) {
  const [activeHabitId, setActiveHabitId] = useState<number>(() => habits[0]?.id ?? 0)
  const store = usePixelStore('lifesync-habit-statuses')

  const selectedHabit = habits.find(h => h.id === activeHabitId) ?? habits[0]

  const mergedData = useMemo<YearPixelMap>(() => {
    if (!selectedHabit) return {}
    const out: YearPixelMap = {}
    const prefix = `${selectedHabit.id}|`
    for (const [k, v] of Object.entries(store.map)) {
      if (k.startsWith(prefix)) out[k.slice(prefix.length)] = v
    }
    for (const dateKey of selectedHabit.completedDates) {
      out[dateKey] = { categoryId: 'Completed' }
    }
    return out
  }, [selectedHabit, store.map])

  if (!selectedHabit) {
    return (
      <article className="yp-card">
        <div className="yp-title-wrap">
          <span className="yp-icon"><Flame size={18} /></span>
          <div>
            <span className="section-kicker">HABIT TRACKER</span>
            <h3>Habits in pixels</h3>
          </div>
        </div>
        <div className="cal-chart-empty" style={{ minHeight: 90 }}>No habits yet</div>
      </article>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {habits.length > 1 && (
        <div className="yp-habit-selector" role="tablist" aria-label="Select habit">
          {habits.map(h => (
            <button
              key={h.id}
              type="button"
              role="tab"
              aria-selected={h.id === selectedHabit.id}
              className={`yp-habit-pill ${h.id === selectedHabit.id ? 'is-active' : ''}`}
              onClick={() => setActiveHabitId(h.id)}
            >
              {h.name}
            </button>
          ))}
        </div>
      )}
      <YearInPixelsGrid
        kicker="HABIT TRACKER"
        title={selectedHabit.name}
        icon={<Flame size={18} strokeWidth={1.8} />}
        categories={HABIT_STATUS_CATEGORIES}
        data={mergedData}
        notePlaceholder="Optional note"
        onSaveCell={(dateKey, entry) => {
          const isCompletedNow = selectedHabit.completedDates.includes(dateKey)
          if (entry.categoryId === 'Completed' && !isCompletedNow && onToggleHabitDate) {
            onToggleHabitDate(selectedHabit.id, dateKey)
          } else if (entry.categoryId !== 'Completed' && isCompletedNow && onToggleHabitDate) {
            onToggleHabitDate(selectedHabit.id, dateKey)
          }
          store.save(`${selectedHabit.id}|${dateKey}`, entry)
        }}
        onClearCell={dateKey => {
          if (selectedHabit.completedDates.includes(dateKey) && onToggleHabitDate) {
            onToggleHabitDate(selectedHabit.id, dateKey)
          }
          store.clear(`${selectedHabit.id}|${dateKey}`)
        }}
      />
    </div>
  )
}

export function MoodPixelsCard({
  moodHistory,
  todayKey,
  todayMood,
  onSetMoodForDate,
}: {
  moodHistory: Record<string, string>
  todayKey: string
  todayMood: string
  onSetMoodForDate?: (dateKey: string, moodLabel: string) => void
}) {
  const noteStore = usePixelStore('lifesync-mood-pixels')
  const merged = useMemo<YearPixelMap>(() => {
    const out: YearPixelMap = {}
    // Seed any historical dates that only lived in lifesync-mood-pixels (never shadowing moodHistory).
    for (const [dateKey, entry] of Object.entries(noteStore.map)) {
      if (entry?.categoryId) {
        out[dateKey] = {
          categoryId: normalizeLegacyMood(entry.categoryId),
          ...(entry.note ? { note: entry.note } : {}),
        }
      }
    }
    for (const [dateKey, rawMood] of Object.entries(moodHistory)) {
      if (!rawMood) continue
      const existingNote = out[dateKey]?.note
      out[dateKey] = {
        categoryId: normalizeLegacyMood(rawMood),
        ...(existingNote ? { note: existingNote } : {}),
      }
    }
    if (todayMood) {
      const existingNote = out[todayKey]?.note
      out[todayKey] = {
        categoryId: normalizeLegacyMood(todayMood),
        ...(existingNote ? { note: existingNote } : {}),
      }
    }
    return out
  }, [moodHistory, todayKey, todayMood, noteStore.map])

  return (
    <YearInPixelsGrid
      kicker="MOOD IN PIXELS"
      title="Mood in pixels"
      icon={<Smile size={18} strokeWidth={1.8} />}
      categories={MOOD_PIXEL_CATEGORIES}
      data={merged}
      notePlaceholder="Short note (private)"
      onSaveCell={(dateKey, entry) => {
        if (onSetMoodForDate) onSetMoodForDate(dateKey, entry.categoryId)
        if (entry.note) {
          noteStore.save(dateKey, { categoryId: entry.categoryId, note: entry.note })
        } else {
          noteStore.clear(dateKey)
        }
      }}
      onClearCell={dateKey => {
        if (onSetMoodForDate) onSetMoodForDate(dateKey, '')
        noteStore.clear(dateKey)
      }}
    />
  )
}

export default function AnnualTrackersHub({
  tasks,
  habits,
  wellnessLogs,
  entries,
  readingLogs,
  moodHistory,
  todayKey,
  todayMood,
  onToggleHabitDate,
  onSetMoodForDate,
  defaultTab = 'mood',
}: {
  tasks: Task[]
  habits: Habit[]
  wellnessLogs: WellnessLog[]
  entries: MoneyEntry[]
  readingLogs: Record<string, number>
  moodHistory: Record<string, string>
  todayKey: string
  todayMood: string
  onToggleHabitDate?: (habitId: number, dateKey: string) => void
  onSetMoodForDate?: (dateKey: string, moodLabel: string) => void
  defaultTab?: TrackerTabId
}) {
  const [tab, setTab] = useState<TrackerTabId>(defaultTab)

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 18 }}>
      <div className="yp-hub-tabs" role="tablist" aria-label="Yearly pixel trackers">
        {TABS.map(item => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={`yp-hub-tab ${tab === item.id ? 'is-active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              <Icon size={13} strokeWidth={2} />
              {item.label}
            </button>
          )
        })}
      </div>

      {tab === 'mood' && (
        <MoodPixelsCard
          moodHistory={moodHistory}
          todayKey={todayKey}
          todayMood={todayMood}
          onSetMoodForDate={onSetMoodForDate}
        />
      )}
      {tab === 'habit' && <HabitPixelsCard habits={habits} onToggleHabitDate={onToggleHabitDate} />}
      {tab === 'steps' && <StepsPixelsCard />}
      {tab === 'spending' && <SpendingPixelsCard entries={entries} />}
      {tab === 'gratitude' && <GratitudePixelsCard />}
      {tab === 'dream' && <DreamsPixelsCard />}
      {tab === 'time' && <TimePixelsCard wellnessLogs={wellnessLogs} />}
      {tab === 'water' && <WaterPixelsCard wellnessLogs={wellnessLogs} />}
      {tab === 'sleep' && <SleepPixelsCard wellnessLogs={wellnessLogs} />}
      {tab === 'reading' && <ReadingPixelsCard readingLogs={readingLogs} />}
      {tab === 'tasks' && <TasksPixelsCard tasks={tasks} />}
    </section>
  )
}

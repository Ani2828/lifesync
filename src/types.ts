export type Task = {
  id: number
  title: string
  time: string
  date: string
  priority: 'High' | 'Medium' | 'Low'
  done: boolean
}

export type Habit = {
  id: number
  name: string
  description: string
  completedDates: string[]
}

export type Mood = { icon: string; label: string }
export type WellnessLog = { date: string; sleep: number; movement: number }

export type ReadingBook = {
  id: number
  title: string
  author: string
  totalPages: number
  currentPage: number
  status: 'Reading' | 'Want to read' | 'Finished'
}

export type BookVerseBook = {
  id: string
  title: string
  author: string
  pageCount: number
  lastPage: number
  lastOpenedAt: number | null
  addedAt: number
}

export type MoneyEntry = {
  id: number
  label: string
  amount: number
  kind: 'Income' | 'Expense'
  category: string
  date: string
}

export type MoneyDraft = MoneyEntry & { selected: boolean }
export type DailyReminder = { id: number; title: string; time: string; doneDate: string }

export type GrowthNote = {
  id: number
  title: string
  text: string
  category: string
  symbol: string
  tone: string
  createdAt: number
}

export type JournalPage = {
  id: number | string
  name: string
  image: string
  addedAt: number
  pinId?: string
  sourceUrl?: string
  boardName?: string
}

export type GoalStep = { id: number; title: string; done: boolean }
export type GoalPlan = { id: number; title: string; area: string; targetDate: string; steps: GoalStep[] }
export type VisionCard = { id: number; title: string; area: string; note: string; symbol: string }

export type WorldThemeId = 'lotus' | 'anime' | 'garage'
export type ThemePresetId = 'crimson' | 'espresso' | 'linen' | 'cherry'

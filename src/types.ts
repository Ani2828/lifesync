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
export type WellnessLog = { date: string; sleep: number; movement: number; water?: number }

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

export type NoteSticker = {
  type: 'builtin' | 'image'
  id?: string
  src?: string
  color?: string
  accent?: string
  label?: string
}

export type DiaryPlacedSticker = NoteSticker & {
  uid: string
  x: number
  y: number
  size: number
  rotation: number
}

export type NoteChecklistItem = { id: number; text: string; done: boolean }

export type GrowthNote = {
  id: number
  title: string
  text: string
  category: string
  symbol: string
  tone: string
  createdAt: number
  // Optional diary / custom sticky note fields (additive & backward compatible)
  kind?: 'diary' | 'note'
  entryDate?: string
  weather?: 'sunny' | 'cloudy' | 'rainy' | 'night' | 'breezy'
  moodTag?: string
  paperStyle?: 'ruled' | 'dotted' | 'grid' | 'blank'
  inkColor?: string
  fontFamily?: 'serif' | 'sans' | 'script' | 'mono'
  noteFormat?: 'sticky' | 'lined' | 'checklist' | 'quote' | 'torn' | 'polaroid' | 'index'
  tapeStyle?: 'washi' | 'pin' | 'clip' | 'none'
  checklist?: NoteChecklistItem[]
  sticker?: NoteSticker | null
  diaryStickers?: DiaryPlacedSticker[]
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

export type WorldThemeId = 'dressup' | 'creatures' | 'lotus' | 'anime' | 'garage'
export type ThemePresetId =
  | 'crimson'
  | 'espresso'
  | 'linen'
  | 'cherry'
  | 'funk'
  | 'pastel'
  | 'arcade'
  | 'minimal'
  | 'classic'

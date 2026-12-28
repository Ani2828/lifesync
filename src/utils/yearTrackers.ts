export type PixelCategory = {
  id: string
  label: string
  color: string
  textColor?: string
}

export type PixelCellEntry = {
  categoryId: string
  value?: number
  note?: string
}

export type YearPixelMap = Record<string, PixelCellEntry>

export const MOOD_PIXEL_CATEGORIES: PixelCategory[] = [
  { id: 'Joyful', label: 'Joyful', color: '#fde047', textColor: '#1f1b13' },
  { id: 'Calm', label: 'Calm', color: '#6ee7b7', textColor: '#064e3b' },
  { id: 'Excited', label: 'Excited', color: '#f9a8d4', textColor: '#831843' },
  { id: 'Sad', label: 'Sad', color: '#93c5fd', textColor: '#1e3a8a' },
  { id: 'Angry', label: 'Angry', color: '#fb923c', textColor: '#7c2d12' },
  { id: 'Anxious', label: 'Anxious', color: '#c4b5fd', textColor: '#4c1d95' },
  { id: 'Tired', label: 'Tired', color: '#a1a1aa', textColor: '#18181b' },
]

export const DREAM_PIXEL_CATEGORIES: PixelCategory[] = [
  { id: 'Happy', label: 'Happy', color: '#fde047', textColor: '#1f1b13' },
  { id: 'Strange', label: 'Strange', color: '#c4b5fd', textColor: '#4c1d95' },
  { id: 'Scary', label: 'Scary', color: '#f87171', textColor: '#450a0a' },
  { id: 'Sad', label: 'Sad', color: '#93c5fd', textColor: '#1e3a8a' },
  { id: 'No recall', label: 'No recall', color: '#a1a1aa', textColor: '#18181b' },
]

export const HABIT_STATUS_CATEGORIES: PixelCategory[] = [
  { id: 'Completed', label: 'Completed', color: '#4ade80', textColor: '#052e16' },
  { id: 'Partly Done', label: 'Partly Done', color: '#fde047', textColor: '#1f1b13' },
  { id: 'Skipped', label: 'Skipped', color: '#fb923c', textColor: '#7c2d12' },
  { id: 'Rest Day', label: 'Rest Day', color: '#93c5fd', textColor: '#1e3a8a' },
  { id: 'Not Planned', label: 'Not Planned', color: '#d4d4d8', textColor: '#27272a' },
]

export const STEP_PIXEL_CATEGORIES: PixelCategory[] = [
  { id: 'u3k', label: '< 3,000', color: '#cbd5e1', textColor: '#0f172a' },
  { id: '3k', label: '3k–4.9k', color: '#fde68a', textColor: '#78350f' },
  { id: '5k', label: '5k–6.9k', color: '#bef264', textColor: '#1a2e05' },
  { id: '7k', label: '7k–9.9k', color: '#6ee7b7', textColor: '#064e3b' },
  { id: '10k', label: '10k–14.9k', color: '#38bdf8', textColor: '#0c4a6e' },
  { id: '15k', label: '15,000+', color: '#818cf8', textColor: '#1e1b4b' },
]

export const SPENDING_PIXEL_CATEGORIES: PixelCategory[] = [
  { id: 'none', label: 'No Spend', color: '#6ee7b7', textColor: '#064e3b' },
  { id: 's1', label: '1–500', color: '#fde047', textColor: '#1f1b13' },
  { id: 's2', label: '501–1.5k', color: '#fdba74', textColor: '#7c2d12' },
  { id: 's3', label: '1.5k–3k', color: '#f87171', textColor: '#450a0a' },
  { id: 's4', label: '3k–7.5k', color: '#c084fc', textColor: '#3b0764' },
  { id: 's5', label: '7.5k+', color: '#991b1b', textColor: '#fef2f2' },
]

export const GRATITUDE_PIXEL_CATEGORIES: PixelCategory[] = [
  { id: 'Family', label: 'Family', color: '#f9a8d4', textColor: '#831843' },
  { id: 'Friends', label: 'Friends', color: '#fde047', textColor: '#1f1b13' },
  { id: 'Health', label: 'Health', color: '#6ee7b7', textColor: '#064e3b' },
  { id: 'Work', label: 'Work', color: '#93c5fd', textColor: '#1e3a8a' },
  { id: 'Little Things', label: 'Little Things', color: '#c4b5fd', textColor: '#4c1d95' },
  { id: 'Other', label: 'Other', color: '#fdba74', textColor: '#7c2d12' },
]

export const TIME_PIXEL_CATEGORIES: PixelCategory[] = [
  { id: 'Studying', label: 'Studying', color: '#93c5fd', textColor: '#1e3a8a' },
  { id: 'Working', label: 'Working', color: '#818cf8', textColor: '#1e1b4b' },
  { id: 'Exercise', label: 'Exercise', color: '#4ade80', textColor: '#052e16' },
  { id: 'Sleep', label: 'Sleep', color: '#c4b5fd', textColor: '#4c1d95' },
  { id: 'Personal', label: 'Personal', color: '#f9a8d4', textColor: '#831843' },
  { id: 'Entertainment', label: 'Entertainment', color: '#fdba74', textColor: '#7c2d12' },
]

export const WATER_PIXEL_CATEGORIES: PixelCategory[] = [
  { id: 'w1', label: '1–2 gl', color: '#bae6fd', textColor: '#0c4a6e' },
  { id: 'w2', label: '3–4 gl', color: '#7dd3fc', textColor: '#0c4a6e' },
  { id: 'w3', label: '5–6 gl', color: '#38bdf8', textColor: '#0c4a6e' },
  { id: 'w4', label: '7–8+ gl', color: '#0284c7', textColor: '#f0f9ff' },
]

export const SLEEP_PIXEL_CATEGORIES: PixelCategory[] = [
  { id: 'sl1', label: '< 5h', color: '#f87171', textColor: '#450a0a' },
  { id: 'sl2', label: '5–6h', color: '#fbbf24', textColor: '#451a03' },
  { id: 'sl3', label: '6–7h', color: '#a78bfa', textColor: '#2e1065' },
  { id: 'sl4', label: '7–8h', color: '#6ee7b7', textColor: '#064e3b' },
  { id: 'sl5', label: '8h+', color: '#34d399', textColor: '#064e3b' },
]

export const READING_PIXEL_CATEGORIES: PixelCategory[] = [
  { id: 'r1', label: '1–9 p', color: '#ddd6fe', textColor: '#4c1d95' },
  { id: 'r2', label: '10–24 p', color: '#a78bfa', textColor: '#1e1b4b' },
  { id: 'r3', label: '25–49 p', color: '#8b5cf6', textColor: '#f5f3ff' },
  { id: 'r4', label: '50+ p', color: '#5b21b6', textColor: '#f5f3ff' },
]

export const TASK_PIXEL_CATEGORIES: PixelCategory[] = [
  { id: 't1', label: '1–49%', color: '#fde047', textColor: '#1f1b13' },
  { id: 't2', label: '50–99%', color: '#fb923c', textColor: '#431407' },
  { id: 't3', label: '100%', color: '#4ade80', textColor: '#052e16' },
]

export function normalizeLegacyMood(raw: string): string {
  const lower = raw.toLowerCase()
  if (lower === 'great' || lower === 'joyful') return 'Joyful'
  if (lower === 'good' || lower === 'calm') return 'Calm'
  if (lower === 'excited') return 'Excited'
  if (lower === 'angry') return 'Angry'
  if (lower === 'anxious' || lower === 'a little off') return 'Anxious'
  if (lower === 'low' || lower === 'sad') return 'Sad'
  if (lower === 'okay' || lower === 'tired') return 'Tired'
  return raw
}

export function stepCategoryFor(count: number): string {
  if (count >= 15000) return '15k'
  if (count >= 10000) return '10k'
  if (count >= 7000) return '7k'
  if (count >= 5000) return '5k'
  if (count >= 3000) return '3k'
  return 'u3k'
}

export function spendingCategoryFor(amount: number): string {
  if (amount <= 0) return 'none'
  if (amount <= 500) return 's1'
  if (amount <= 1500) return 's2'
  if (amount <= 3000) return 's3'
  if (amount <= 7500) return 's4'
  return 's5'
}

export function waterCategoryFor(glasses: number): string {
  if (glasses >= 7) return 'w4'
  if (glasses >= 5) return 'w3'
  if (glasses >= 3) return 'w2'
  return 'w1'
}

export function sleepCategoryFor(hours: number): string {
  if (hours >= 8) return 'sl5'
  if (hours >= 7) return 'sl4'
  if (hours >= 6) return 'sl3'
  if (hours >= 5) return 'sl2'
  return 'sl1'
}

export function readingCategoryFor(pages: number): string {
  if (pages >= 50) return 'r4'
  if (pages >= 25) return 'r3'
  if (pages >= 10) return 'r2'
  return 'r1'
}

export function readPixelMap(key: string): YearPixelMap {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || '{}')
    return raw && typeof raw === 'object' ? (raw as YearPixelMap) : {}
  } catch {
    return {}
  }
}

export function savePixelMap(key: string, map: YearPixelMap) {
  try {
    localStorage.setItem(key, JSON.stringify(map))
  } catch {
    /* ignore storage errors */
  }
}

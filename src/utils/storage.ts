export const toDateKey = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const getToday = () => toDateKey(new Date())

export const readSaved = <T,>(key: string, fallback: T): T => {
  try {
    const saved = localStorage.getItem(key)
    return saved ? (JSON.parse(saved) as T) : fallback
  } catch {
    return fallback
  }
}

export const saveLocal = (key: string, value: unknown): boolean => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export const nextId = (items: { id: number }[]) =>
  Math.max(Date.now(), ...items.map(item => item.id + 1))

export const PAGE_ROUTES: Record<string, string> = {
  Today: '/',
  Plans: '/plans',
  'Pinterest Hub': '/pinterest',
  Health: '/health',
  Money: '/money',
  'Family & Friends': '/friends',
  Library: '/library',
  'Calendar & Reminders': '/reminders',
  'Journal & Growth': '/journal',
  'Vision Board': '/vision',
  'XP Worlds': '/worlds',
  Analytics: '/analytics',
  Settings: '/settings',
}

export const ROUTE_TO_PAGE: Record<string, string> = Object.fromEntries(
  Object.entries(PAGE_ROUTES).map(([name, path]) => [path, name]),
)

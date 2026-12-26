import { getToday, toDateKey } from './storage'
import type { DailyReminder, Task } from '../types'

export type CalendarDayCell = {
  date: Date
  key: string
  dayNumber: number
  inCurrentMonth: boolean
  isToday: boolean
}

export type CalendarEventInput = {
  uid: string
  title: string
  date: string
  time: string
  durationMinutes?: number
  description?: string
  daily?: boolean
}

const pad2 = (n: number) => String(n).padStart(2, '0')

const formatLocalIcsDateTime = (dateKey: string, timeStr: string, offsetMinutes = 0) => {
  const [y, m, d] = dateKey.split('-').map(Number)
  const [hh, mm] = (timeStr || '09:00').split(':').map(Number)
  const dt = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0)
  dt.setMinutes(dt.getMinutes() + offsetMinutes)
  return `${dt.getFullYear()}${pad2(dt.getMonth() + 1)}${pad2(dt.getDate())}T${pad2(dt.getHours())}${pad2(dt.getMinutes())}00`
}

const formatUtcStamp = () => {
  const d = new Date()
  return `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}${pad2(d.getUTCMinutes())}${pad2(d.getUTCSeconds())}Z`
}

const escapeIcsText = (text: string) =>
  text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')

/** Builds a Monday-first 6-week calendar grid for the given year & 0-indexed month. */
export function buildMonthCalendarDays(year: number, month: number): CalendarDayCell[] {
  const firstOfMonth = new Date(year, month, 1)
  const startOffset = (firstOfMonth.getDay() + 6) % 7
  const gridStart = new Date(year, month, 1 - startOffset)
  const todayKey = getToday()

  return Array.from({ length: 42 }, (_, idx) => {
    const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + idx)
    const key = toDateKey(date)
    return {
      date,
      key,
      dayNumber: date.getDate(),
      inCurrentMonth: date.getMonth() === month && date.getFullYear() === year,
      isToday: key === todayKey,
    }
  })
}

/** Opens a real pre-filled event inside Google Calendar with no OAuth keys required. */
export function buildGoogleCalendarUrl(task: Task): string {
  const start = formatLocalIcsDateTime(task.date, task.time, 0)
  const end = formatLocalIcsDateTime(task.date, task.time, 30)
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: task.title,
    dates: `${start}/${end}`,
    details: `LifeSync task · Priority: ${task.priority}`,
  })
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

/** Builds a daily recurring Google Calendar reminder URL. */
export function buildGoogleReminderUrl(reminder: DailyReminder): string {
  const today = getToday()
  const start = formatLocalIcsDateTime(today, reminder.time, 0)
  const end = formatLocalIcsDateTime(today, reminder.time, 15)
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: reminder.title,
    dates: `${start}/${end}`,
    details: 'Daily reminder from LifeSync',
    recur: 'RRULE:FREQ=DAILY',
  })
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

/** Downloads an RFC 5545 .ics calendar file compatible with Google, Apple, and Outlook calendars. */
export function downloadIcsFile(filename: string, events: CalendarEventInput[]) {
  const stamp = formatUtcStamp()
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LifeSync//Calendar & Reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:LifeSync',
  ]

  for (const event of events) {
    const start = formatLocalIcsDateTime(event.date, event.time, 0)
    const end = formatLocalIcsDateTime(event.date, event.time, event.durationMinutes ?? 30)
    lines.push('BEGIN:VEVENT')
    lines.push(`UID:${event.uid}@lifesync.local`)
    lines.push(`DTSTAMP:${stamp}`)
    lines.push(`DTSTART:${start}`)
    lines.push(`DTEND:${end}`)
    if (event.daily) lines.push('RRULE:FREQ=DAILY')
    lines.push(`SUMMARY:${escapeIcsText(event.title)}`)
    if (event.description) lines.push(`DESCRIPTION:${escapeIcsText(event.description)}`)
    lines.push('BEGIN:VALARM')
    lines.push('ACTION:DISPLAY')
    lines.push(`DESCRIPTION:${escapeIcsText(event.title)}`)
    lines.push(event.daily ? 'TRIGGER:PT0M' : 'TRIGGER:-PT10M')
    lines.push('END:VALARM')
    lines.push('END:VEVENT')
  }

  lines.push('END:VCALENDAR')
  const blob = new Blob([`${lines.join('\r\n')}\r\n`], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename.endsWith('.ics') ? filename : `${filename}.ics`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

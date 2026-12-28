import { useCallback, useEffect, useState } from 'react'
import { getToday } from '../utils/storage'
import type { DailyReminder, Task } from '../types'

export type NotificationStatus = 'default' | 'granted' | 'denied' | 'unsupported'

export type ActiveAlert = {
  key: string
  kind: 'task' | 'reminder'
  id: number
  title: string
  time: string
}

const FIRED_PREFIX = 'ls-fired-alerts:'
const CATCHUP_WINDOW_MINUTES = 15

const getPermission = (): NotificationStatus => {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
  return Notification.permission
}

const readFired = (today: string): Set<string> => {
  try {
    const raw = JSON.parse(localStorage.getItem(`${FIRED_PREFIX}${today}`) || '[]')
    return new Set(Array.isArray(raw) ? raw.filter((v): v is string => typeof v === 'string') : [])
  } catch {
    return new Set()
  }
}

const writeFired = (today: string, fired: Set<string>) => {
  try {
    localStorage.setItem(`${FIRED_PREFIX}${today}`, JSON.stringify([...fired]))
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i)
      if (k && k.startsWith(FIRED_PREFIX) && k !== `${FIRED_PREFIX}${today}`) {
        localStorage.removeItem(k)
      }
    }
  } catch {
    /* ignore storage errors */
  }
}

const toMinutes = (hhmm: string): number | null => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim())
  if (!match) return null
  const h = Number(match[1])
  const m = Number(match[2])
  if (h < 0 || h > 23 || m < 0 || m > 59) return null
  return h * 60 + m
}

const isDueNow = (scheduledHHMM: string, nowMinutes: number): boolean => {
  const target = toMinutes(scheduledHHMM)
  if (target === null) return false
  const diff = nowMinutes - target
  return diff >= 0 && diff <= CATCHUP_WINDOW_MINUTES
}

const showNativeNotification = async (title: string, body: string, tag: string) => {
  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') return
  const options: NotificationOptions = {
    body,
    icon: '/icon-192.png',
    badge: '/favicon.png',
    tag,
  }
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration()
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options)
        return
      }
    }
  } catch {
    /* fall through to direct Notification API */
  }
  try {
    new Notification(title, options)
  } catch {
    /* some mobile webviews disallow direct Notification constructor */
  }
}

export function useReminderAlerts(tasks: Task[], reminders: DailyReminder[]) {
  const [permission, setPermission] = useState<NotificationStatus>(getPermission)
  const [activeAlert, setActiveAlert] = useState<ActiveAlert | null>(null)

  const enableAlerts = useCallback(async (): Promise<NotificationStatus> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported')
      return 'unsupported'
    }
    try {
      const result = await Notification.requestPermission()
      setPermission(result)
      return result
    } catch {
      const current = getPermission()
      setPermission(current)
      return current
    }
  }, [])

  const dismissAlert = useCallback(() => setActiveAlert(null), [])

  useEffect(() => {
    const checkDueItems = () => {
      const today = getToday()
      const now = new Date()
      const nowMinutes = now.getHours() * 60 + now.getMinutes()
      const fired = readFired(today)

      for (const reminder of reminders) {
        if (reminder.doneDate === today || !isDueNow(reminder.time, nowMinutes)) continue
        const key = `${today}|reminder|${reminder.id}|${reminder.time}`
        if (fired.has(key)) continue
        fired.add(key)
        writeFired(today, fired)
        setActiveAlert({ key, kind: 'reminder', id: reminder.id, title: reminder.title, time: reminder.time })
        void showNativeNotification('Daily Reminder', `${reminder.title} · ${reminder.time}`, key)
        return
      }

      for (const task of tasks) {
        if (task.done || task.date !== today || !isDueNow(task.time, nowMinutes)) continue
        const key = `${today}|task|${task.id}|${task.time}`
        if (fired.has(key)) continue
        fired.add(key)
        writeFired(today, fired)
        setActiveAlert({ key, kind: 'task', id: task.id, title: task.title, time: task.time })
        void showNativeNotification('Task Due', `${task.title} · ${task.time}`, key)
        return
      }
    }

    checkDueItems()
    const timer = window.setInterval(checkDueItems, 15_000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') checkDueItems()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [tasks, reminders])

  return { permission, enableAlerts, activeAlert, dismissAlert }
}

import { useCallback, useEffect, useState } from 'react'
import { getToday } from '../utils/storage'
import type { DailyReminder, Task } from '../types'

export type NotificationStatus = 'default' | 'granted' | 'denied' | 'unsupported'

export type ActiveAlert = {
  key: string
  kind: 'task' | 'reminder' | 'test'
  id?: number
  title: string
  time: string
}

const getPermission = (): NotificationStatus => {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
  return Notification.permission
}

const readFired = (today: string): Set<string> => {
  try {
    const raw = JSON.parse(sessionStorage.getItem(`ls-fired-alerts:${today}`) || '[]')
    return new Set(Array.isArray(raw) ? raw.filter((v): v is string => typeof v === 'string') : [])
  } catch {
    return new Set()
  }
}

const writeFired = (today: string, fired: Set<string>) => {
  try {
    sessionStorage.setItem(`ls-fired-alerts:${today}`, JSON.stringify([...fired]))
  } catch { /* ignore storage errors */ }
}

const nowTimeHHMM = () => {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

const showNativeNotification = (title: string, body: string) => {
  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') return
  try {
    new Notification(title, { body, icon: '/favicon.svg', tag: `lifesync-${title}-${body}` })
  } catch { /* some mobile webviews disallow direct Notification constructor */ }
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
      if (result === 'granted') {
        showNativeNotification('LifeSync alerts enabled', 'You will receive reminders for scheduled tasks and daily check-ins.')
      }
      return result
    } catch {
      const current = getPermission()
      setPermission(current)
      return current
    }
  }, [])

  const sendTestAlert = useCallback(() => {
    const alert: ActiveAlert = {
      key: `test-${Date.now()}`,
      kind: 'test',
      title: 'Test reminder from LifeSync',
      time: nowTimeHHMM(),
    }
    setActiveAlert(alert)
    showNativeNotification('LifeSync Reminder', `Alerts are working (${alert.time}).`)
  }, [])

  const dismissAlert = useCallback(() => setActiveAlert(null), [])

  useEffect(() => {
    const checkDueItems = () => {
      const today = getToday()
      const currentHHMM = nowTimeHHMM()
      const fired = readFired(today)

      for (const reminder of reminders) {
        if (reminder.doneDate === today || reminder.time !== currentHHMM) continue
        const key = `${today}|reminder|${reminder.id}|${reminder.time}`
        if (fired.has(key)) continue
        fired.add(key)
        writeFired(today, fired)
        setActiveAlert({ key, kind: 'reminder', id: reminder.id, title: reminder.title, time: reminder.time })
        showNativeNotification('Daily Reminder', `${reminder.title} (${reminder.time})`)
        return
      }

      for (const task of tasks) {
        if (task.done || task.date !== today || task.time !== currentHHMM) continue
        const key = `${today}|task|${task.id}|${task.time}`
        if (fired.has(key)) continue
        fired.add(key)
        writeFired(today, fired)
        setActiveAlert({ key, kind: 'task', id: task.id, title: task.title, time: task.time })
        showNativeNotification('Task Due Now', `${task.title} (${task.time} · ${task.priority})`)
        return
      }
    }

    checkDueItems()
    const timer = window.setInterval(checkDueItems, 20_000)
    return () => window.clearInterval(timer)
  }, [tasks, reminders])

  return { permission, enableAlerts, sendTestAlert, activeAlert, dismissAlert }
}

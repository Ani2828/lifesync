import { useCallback, useEffect, useState } from 'react'
import { getToday } from '../utils/storage'
import {
  readPixelMap,
  savePixelMap,
  stepCategoryFor,
  type PixelCellEntry,
  type YearPixelMap,
} from '../utils/yearTrackers'

const STEPS_KEY = 'lifesync-steps'
const STEP_GOAL_KEY = 'lifesync-step-goal'
const ANDROID_SENSOR_KEY = 'ls-android-sensor-status'
const STEPS_UPDATED_EVENT = 'lifesync-steps-updated'
const DEFAULT_STEP_GOAL = 10000

export type AndroidSensorStatus = 'on' | 'off' | 'unavailable' | null

function readStepGoal(): number {
  try {
    const raw = Number(JSON.parse(localStorage.getItem(STEP_GOAL_KEY) || 'null'))
    return Number.isFinite(raw) && raw >= 500 && raw <= 100000 ? Math.round(raw) : DEFAULT_STEP_GOAL
  } catch {
    return DEFAULT_STEP_GOAL
  }
}

function writeStepGoal(goal: number) {
  try {
    localStorage.setItem(STEP_GOAL_KEY, JSON.stringify(goal))
  } catch {
    /* ignore storage errors */
  }
}

function readSensorStatus(): AndroidSensorStatus {
  try {
    const raw = localStorage.getItem(ANDROID_SENSOR_KEY)
    if (raw === 'on' || raw === 'off' || raw === 'unavailable') return raw
    return null
  } catch {
    return null
  }
}

function emitStepsUpdated() {
  try {
    window.dispatchEvent(new CustomEvent(STEPS_UPDATED_EVENT))
  } catch {
    /* ignore */
  }
}

/**
 * Ingests hardware step totals passed by the native LifeSync Android APK
 * via query parameters (?ls_steps=YYYY-MM-DD:COUNT,...&ls_sensor=on|off|unavailable)
 * without any third-party health app. Safe to call once on app mount.
 */
export function ingestAndroidStepParams(): boolean {
  if (typeof window === 'undefined') return false
  const params = new URLSearchParams(window.location.search)
  const rawSteps = params.get('ls_steps')
  const rawSensor = params.get('ls_sensor')
  const hasT = params.has('ls_t')

  if (rawSteps === null && rawSensor === null && !hasT) return false

  let changed = false

  if (rawSensor === 'on' || rawSensor === 'off' || rawSensor === 'unavailable') {
    try {
      localStorage.setItem(ANDROID_SENSOR_KEY, rawSensor)
      changed = true
    } catch {
      /* ignore */
    }
  }

  if (rawSteps) {
    const current = readPixelMap(STEPS_KEY)
    const next: YearPixelMap = { ...current }
    for (const pair of rawSteps.split(',')) {
      const [dateKey, countStr] = pair.split(':')
      if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) continue
      const parsed = Number(countStr)
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 250000) continue
      const count = Math.round(parsed)
      const prev = next[dateKey]
      const prevCount = prev?.value ?? 0
      const finalCount = Math.max(prevCount, count)
      if (!prev || finalCount !== prevCount || prev.categoryId !== stepCategoryFor(finalCount)) {
        next[dateKey] = {
          ...(prev ?? {}),
          value: finalCount,
          categoryId: stepCategoryFor(finalCount),
        }
        changed = true
      }
    }
    if (changed) {
      savePixelMap(STEPS_KEY, next)
    }
  }

  params.delete('ls_steps')
  params.delete('ls_sensor')
  params.delete('ls_t')
  const cleanSearch = params.toString()
  const cleanUrl = `${window.location.pathname}${cleanSearch ? `?${cleanSearch}` : ''}${window.location.hash}`
  try {
    window.history.replaceState(null, '', cleanUrl)
  } catch {
    /* ignore */
  }

  if (changed) emitStepsUpdated()
  return changed
}

export function useStepsTracker() {
  const [map, setMap] = useState<YearPixelMap>(() => readPixelMap(STEPS_KEY))
  const [goal, setGoalState] = useState<number>(() => readStepGoal())
  const [sensorStatus, setSensorStatus] = useState<AndroidSensorStatus>(() => readSensorStatus())

  const reload = useCallback(() => {
    setMap(readPixelMap(STEPS_KEY))
    setGoalState(readStepGoal())
    setSensorStatus(readSensorStatus())
  }, [])

  useEffect(() => {
    const onCustom = () => reload()
    const onStorage = (event: StorageEvent) => {
      if (
        !event.key ||
        event.key === STEPS_KEY ||
        event.key === STEP_GOAL_KEY ||
        event.key === ANDROID_SENSOR_KEY
      ) {
        reload()
      }
    }
    window.addEventListener(STEPS_UPDATED_EVENT, onCustom)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(STEPS_UPDATED_EVENT, onCustom)
      window.removeEventListener('storage', onStorage)
    }
  }, [reload])

  const setDayEntry = useCallback((dateKey: string, entry: PixelCellEntry) => {
    const current = readPixelMap(STEPS_KEY)
    const count = entry.value !== undefined ? Math.max(0, Math.round(entry.value)) : undefined
    const categoryId = count !== undefined ? stepCategoryFor(count) : entry.categoryId
    const next: YearPixelMap = {
      ...current,
      [dateKey]: { ...entry, ...(count !== undefined ? { value: count } : {}), categoryId },
    }
    savePixelMap(STEPS_KEY, next)
    setMap(next)
    emitStepsUpdated()
  }, [])

  const setDaySteps = useCallback((dateKey: string, rawCount: number) => {
    const count = Math.max(0, Math.min(250000, Math.round(rawCount)))
    const current = readPixelMap(STEPS_KEY)
    const next: YearPixelMap = { ...current }
    if (count === 0) {
      delete next[dateKey]
    } else {
      const prev = next[dateKey]
      next[dateKey] = {
        ...(prev ?? {}),
        value: count,
        categoryId: stepCategoryFor(count),
      }
    }
    savePixelMap(STEPS_KEY, next)
    setMap(next)
    emitStepsUpdated()
  }, [])

  const clearDay = useCallback((dateKey: string) => {
    const current = readPixelMap(STEPS_KEY)
    if (!(dateKey in current)) return
    const next: YearPixelMap = { ...current }
    delete next[dateKey]
    savePixelMap(STEPS_KEY, next)
    setMap(next)
    emitStepsUpdated()
  }, [])

  const setGoal = useCallback((nextGoal: number) => {
    const clamped = Math.max(500, Math.min(100000, Math.round(nextGoal)))
    writeStepGoal(clamped)
    setGoalState(clamped)
    emitStepsUpdated()
  }, [])

  const todayKey = getToday()
  const todaySteps = map[todayKey]?.value ?? 0
  const addTodaySteps = useCallback(
    (delta: number) => {
      const latest = readPixelMap(STEPS_KEY)[getToday()]?.value ?? 0
      setDaySteps(getToday(), Math.max(0, latest + delta))
    },
    [setDaySteps],
  )

  return {
    map,
    goal,
    setGoal,
    todayKey,
    todaySteps,
    addTodaySteps,
    setDaySteps,
    setDayEntry,
    clearDay,
    sensorStatus,
  }
}

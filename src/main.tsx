import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import './theme.css'
import './components/visuals/visuals.css'
import './components/worlds/worlds.css'
import './components/worlds/worlds-3d.css'
import './pages/calendar.css'
import './pages/vision-studio.css'
import './pages/journal-diary.css'
import './pages/settings.css'
import './pinterest-themes.css'
import { ErrorBoundary, LoadingScreen } from './AppStates.tsx'
import { initializeCloudData } from './lib/supabase.ts'
import { clampTextSize, isThemePresetId } from './utils/themes.ts'

// Apply saved theme, preset, text size, and motion preferences immediately before first paint to avoid flash.
try {
  const savedTheme = localStorage.getItem('ls-theme')
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches
  document.documentElement.dataset.theme =
    savedTheme === 'dark' || savedTheme === 'light' ? savedTheme : prefersDark ? 'dark' : 'light'
  const savedPreset = localStorage.getItem('ls-theme-preset')
  document.documentElement.dataset.preset = isThemePresetId(savedPreset) ? savedPreset : 'crimson'
  const rawWorld = localStorage.getItem('lifesync-world-theme')
  let parsedWorld = 'dressup'
  if (rawWorld) {
    try {
      const val = JSON.parse(rawWorld)
      if (typeof val === 'string') parsedWorld = val
    } catch {
      parsedWorld = rawWorld.replace(/^"|"$/g, '')
    }
  }
  document.documentElement.dataset.worldTheme =
    parsedWorld === 'dressup' || parsedWorld === 'creatures' || parsedWorld === 'anime' || parsedWorld === 'garage' || parsedWorld === 'lotus'
      ? parsedWorld
      : 'dressup'
  const savedSize = clampTextSize(localStorage.getItem('ls-text-size') ?? 100)
  document.documentElement.style.setProperty('--ls-text-scale', String(savedSize / 100))
  document.documentElement.dataset.textScaled = savedSize === 100 ? 'false' : 'true'
  if (localStorage.getItem('ls-reduced-motion') === 'true') {
    document.documentElement.dataset.motion = 'reduced'
  }
} catch {
  document.documentElement.dataset.theme = 'light'
  document.documentElement.dataset.preset = 'crimson'
  document.documentElement.dataset.worldTheme = 'dressup'
  document.documentElement.style.setProperty('--ls-text-scale', '1')
}

const root = createRoot(document.getElementById('root')!)
root.render(<LoadingScreen />)

const startupTimeout = new Promise<void>(resolve => {
  window.setTimeout(resolve, 5000)
})

void Promise.race([
  initializeCloudData().catch(error => console.error('LifeSync cloud data could not load:', error)),
  startupTimeout,
]).finally(() => {
  root.render(
    <StrictMode>
      <ErrorBoundary>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ErrorBoundary>
    </StrictMode>,
  )
})

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // Service worker registration is optional; app still works online without it.
    })
  })
}

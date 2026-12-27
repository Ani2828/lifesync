import {
  ArrowRight,
  Check,
  Minus,
  Moon,
  Palette,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Type,
  Users,
} from 'lucide-react'
import { TEXT_SIZE_PRESETS, THEME_PRESETS, clampTextSize } from '../utils/themes'
import { WORLD_META } from '../components/worlds/GrowingWorldCard'
import AccountAuthCard from '../components/AccountAuthCard'
import type { ThemePresetId, WorldThemeId } from '../types'

const THEME_GROUPS: ('Editorial' | 'Funk & Playful' | 'Age & Comfort')[] = [
  'Editorial',
  'Funk & Playful',
  'Age & Comfort',
]

export default function SettingsPage({
  theme,
  setTheme,
  preset,
  setPreset,
  textSize,
  setTextSize,
  reducedMotion,
  setReducedMotion,
  worldTheme,
  setWorldTheme,
  setActive,
}: {
  theme: 'light' | 'dark'
  setTheme: (next: 'light' | 'dark') => void
  preset: ThemePresetId
  setPreset: (next: ThemePresetId) => void
  textSize: number
  setTextSize: (next: number) => void
  reducedMotion: boolean
  setReducedMotion: (next: boolean) => void
  worldTheme: WorldThemeId
  setWorldTheme: (next: WorldThemeId) => void
  setActive: (page: string) => void
}) {
  function resetAppearance() {
    setTheme('light')
    setPreset('crimson')
    setTextSize(100)
    setReducedMotion(false)
  }

  return (
    <section className="settings-page">
      <div className="settings-hero">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-line" /> SETTINGS
          </span>
          <h1>
            Settings<span className="title-period">.</span>
          </h1>
        </div>
        <span className="settings-hero-badge" aria-hidden="true">
          <SlidersHorizontal size={24} strokeWidth={1.7} />
        </span>
      </div>

      <AccountAuthCard onOpenFriends={() => setActive('Family & Friends')} />

      {/* TEXT SIZE */}
      <article className="panel settings-card">
        <div className="settings-card-head">
          <div>
            <span className="section-kicker">
              <Type size={12} /> TEXT SIZE
            </span>
            <h2>Display scale</h2>
          </div>
          <span className="settings-size-pill">{textSize}%</span>
        </div>

        <div className="settings-size-controls">
          <div className="settings-size-presets" role="group" aria-label="Text size presets">
            {TEXT_SIZE_PRESETS.map(opt => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={textSize === opt.value}
                className={textSize === opt.value ? 'is-active' : ''}
                onClick={() => setTextSize(opt.value)}
              >
                <strong style={{ fontSize: `${Math.round(13 * (opt.value / 100))}px` }}>Aa</strong>
                <span>{opt.label}</span>
                <small>{opt.note}</small>
              </button>
            ))}
          </div>

          <div className="settings-slider-row">
            <button
              type="button"
              className="settings-step-btn"
              aria-label="Decrease text size"
              onClick={() => setTextSize(clampTextSize(textSize - 5))}
            >
              <Minus size={14} /> A
            </button>
            <input
              type="range"
              min={85}
              max={135}
              step={1}
              value={textSize}
              aria-label="Text size percentage"
              onChange={e => setTextSize(clampTextSize(e.target.value))}
            />
            <button
              type="button"
              className="settings-step-btn"
              aria-label="Increase text size"
              onClick={() => setTextSize(clampTextSize(textSize + 5))}
            >
              A <Plus size={14} />
            </button>
          </div>

          {textSize !== 100 && (
            <div className="settings-inline-foot">
              <button type="button" className="settings-reset-link" onClick={() => setTextSize(100)}>
                <RotateCcw size={12} /> Reset to 100%
              </button>
            </div>
          )}
        </div>
      </article>

      {/* THEMES */}
      <article className="panel settings-card">
        <div className="settings-card-head">
          <div>
            <span className="section-kicker">
              <Palette size={12} /> APPEARANCE
            </span>
            <h2>Themes</h2>
          </div>
          <div className="settings-mode-toggle" role="group" aria-label="Appearance mode">
            <button
              type="button"
              className={theme === 'light' ? 'is-active' : ''}
              onClick={() => setTheme('light')}
            >
              <Sun size={14} /> Light
            </button>
            <button
              type="button"
              className={theme === 'dark' ? 'is-active' : ''}
              onClick={() => setTheme('dark')}
            >
              <Moon size={14} /> Dark
            </button>
          </div>
        </div>

        <div className="settings-theme-groups">
          {THEME_GROUPS.map(group => {
            const items = THEME_PRESETS.filter(item => item.group === group)
            return (
              <div key={group} className="settings-theme-group">
                <div className="settings-group-label">{group}</div>
                <div className="settings-theme-grid">
                  {items.map(item => {
                    const active = preset === item.id
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={active}
                        className={`settings-theme-card ${active ? 'is-active' : ''}`}
                        onClick={() => setPreset(item.id)}
                      >
                        <div className="settings-theme-preview">
                          <span style={{ background: item.lightBg }} />
                          <span style={{ background: item.darkBg }} />
                          <i className="stp-dot" style={{ background: item.swatch }} />
                          <i className="stp-dot is-two" style={{ background: item.secondary }} />
                        </div>
                        <div className="settings-theme-copy">
                          <div className="settings-theme-title">
                            <strong>{item.name}</strong>
                            {active && (
                              <span className="settings-active-tag">
                                <Check size={11} strokeWidth={2.5} /> Active
                              </span>
                            )}
                          </div>
                          <span className="settings-audience">{item.audience}</span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </article>

      {/* XP WORLD & PREFERENCES */}
      <div className="settings-bottom-grid">
        <article className="panel settings-card">
          <div className="settings-card-head">
            <div>
              <span className="section-kicker">
                <Sparkles size={12} /> XP WORLD
              </span>
              <h2>Active world</h2>
            </div>
          </div>
          <div className="settings-world-pills">
            {WORLD_META.map(w => {
              const Icon = w.icon
              return (
                <button
                  key={w.id}
                  type="button"
                  aria-pressed={worldTheme === w.id}
                  className={worldTheme === w.id ? 'is-active' : ''}
                  onClick={() => setWorldTheme(w.id)}
                >
                  <Icon size={15} /> {w.name}
                </button>
              )
            })}
          </div>
        </article>

        <article className="panel settings-card">
          <div className="settings-card-head">
            <div>
              <span className="section-kicker">
                <SlidersHorizontal size={12} /> PREFERENCES
              </span>
              <h2>Motion &amp; reset</h2>
            </div>
          </div>

          <label className="settings-switch-row">
            <strong>Reduce motion</strong>
            <input
              type="checkbox"
              checked={reducedMotion}
              onChange={e => setReducedMotion(e.target.checked)}
            />
          </label>

          <div className="settings-action-row">
            <button type="button" className="health-secondary" onClick={() => setActive('Family & Friends')}>
              <Users size={14} /> Family &amp; Friends <ArrowRight size={13} />
            </button>
            <button type="button" className="settings-reset-btn" onClick={resetAppearance}>
              <RotateCcw size={13} /> Reset defaults
            </button>
          </div>
        </article>
      </div>
    </section>
  )
}

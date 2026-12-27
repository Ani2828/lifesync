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
  const activePreset = THEME_PRESETS.find(item => item.id === preset) ?? THEME_PRESETS[0]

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
            Make LifeSync yours<span className="title-period">.</span>
          </h1>
          <p>
            Choose a theme for your mood or age group, adjust text size for easy reading, and tune comfort preferences on this device.
          </p>
        </div>
        <span className="settings-hero-badge" aria-hidden="true">
          <SlidersHorizontal size={24} strokeWidth={1.7} />
        </span>
      </div>

      {/* ACCOUNT & CLOUD SYNC */}
      <AccountAuthCard onOpenFriends={() => setActive('Family & Friends')} />

      {/* TEXT SIZE CONTROL */}
      <article className="panel settings-card">
        <div className="settings-card-head">
          <div>
            <span className="section-kicker">
              <Type size={12} /> TEXT SIZE & READABILITY
            </span>
            <h2>Adjust reading size</h2>
            <p>Scales headings, task lists, notes, buttons, and labels across the app without distorting charts or the Vision Board.</p>
          </div>
          <span className="settings-size-pill">{textSize}%</span>
        </div>

        <div className="settings-size-layout">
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

            <div className="settings-inline-foot">
              <small>Saved automatically on this device ({textSize}% scale).</small>
              {textSize !== 100 && (
                <button type="button" className="settings-reset-link" onClick={() => setTextSize(100)}>
                  <RotateCcw size={12} /> Reset to 100%
                </button>
              )}
            </div>
          </div>

          <div className="settings-preview-card" aria-label="Live text size preview">
            <span className="settings-preview-kicker" style={{ fontSize: `calc(10px * ${textSize / 100})` }}>
              LIVE PREVIEW · {activePreset.name.toUpperCase()}
            </span>
            <h3 style={{ fontSize: `calc(20px * ${textSize / 100})` }}>
              Morning plan looks clear
            </h3>
            <p style={{ fontSize: `calc(13px * ${textSize / 100})` }}>
              Drink water, read 10 pages, and finish one meaningful task before evening.
            </p>
            <div className="settings-preview-row">
              <span className="settings-preview-chip" style={{ fontSize: `calc(11px * ${textSize / 100})` }}>
                +15 XP Habit
              </span>
              <span className="settings-preview-btn" style={{ fontSize: `calc(11.5px * ${textSize / 100})` }}>
                Mark done
              </span>
            </div>
          </div>
        </div>
      </article>

      {/* THEME GALLERY */}
      <article className="panel settings-card">
        <div className="settings-card-head">
          <div>
            <span className="section-kicker">
              <Palette size={12} /> THEMES & VIBES ({THEME_PRESETS.length})
            </span>
            <h2>Pick a theme for your vibe or age group</h2>
            <p>Every theme works in both Light and Dark mode with readable contrast.</p>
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
                          <small>{item.description}</small>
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

      {/* COMFORT, XP WORLD & ACCOUNT */}
      <div className="settings-bottom-grid">
        <article className="panel settings-card">
          <div className="settings-card-head">
            <div>
              <span className="section-kicker">
                <Sparkles size={12} /> XP WORLD THEME
              </span>
              <h2>Living progress world</h2>
              <p>Choose what grows as you earn XP from tasks and habits.</p>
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
                <SlidersHorizontal size={12} /> COMFORT & ACCOUNT
              </span>
              <h2>Accessibility & sync</h2>
            </div>
          </div>

          <label className="settings-switch-row">
            <div>
              <strong>Reduce animations</strong>
              <small>Calmer screens with minimal motion (easier on eyes & battery).</small>
            </div>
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
              <RotateCcw size={13} /> Reset look & text size
            </button>
          </div>
        </article>
      </div>
    </section>
  )
}

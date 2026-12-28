import { useEffect } from 'react'
import { CarFront, Check, Flower2, Sparkles, WandSparkles, X } from 'lucide-react'
import { WORLD_THEME_META } from '../../utils/tokenEconomy'
import type { WorldThemeId } from '../../types'

const WORLD_ICONS: Record<WorldThemeId, typeof Sparkles> = {
  dressup: WandSparkles,
  creatures: Sparkles,
  garage: CarFront,
  lotus: Flower2,
  anime: Sparkles,
}

export default function WorldOnboardingModal({
  currentWorld,
  allowClose,
  onSelect,
  onClose,
}: {
  currentWorld: WorldThemeId
  allowClose: boolean
  onSelect: (world: WorldThemeId) => void
  onClose?: () => void
}) {
  useEffect(() => {
    if (!allowClose || !onClose) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [allowClose, onClose])

  return (
    <div
      className="ls-celebrate-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Choose your virtual world"
      onClick={allowClose ? onClose : undefined}
    >
      <div className="panel ls-onboard-card" onClick={e => e.stopPropagation()}>
        <div className="ls-onboard-head">
          <div>
            <span className="section-kicker">YOUR WORLD</span>
            <h2>{allowClose ? 'Switch world' : 'Choose your world'}</h2>
          </div>
          {allowClose && onClose && (
            <button type="button" className="fp-close" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>
          )}
        </div>

        <div className="ls-onboard-grid">
          {WORLD_THEME_META.map(world => {
            const Icon = WORLD_ICONS[world.id]
            const active = world.id === currentWorld
            return (
              <button
                key={world.id}
                type="button"
                className={`ls-onboard-tile ${active ? 'is-active' : ''}`}
                style={{ ['--tile-accent' as string]: world.presetAccent }}
                onClick={() => onSelect(world.id)}
              >
                <div className="ls-onboard-media">
                  {world.preview ? (
                    <img src={world.preview} alt={world.name} loading="lazy" />
                  ) : (
                    <div
                      className="ls-onboard-gradient"
                      style={{
                        background: `radial-gradient(circle at 30% 25%, ${world.presetAccent}55, #18181b 85%)`,
                      }}
                    >
                      <Icon size={28} strokeWidth={1.6} />
                    </div>
                  )}
                  <span className="ls-onboard-badge">{world.badge}</span>
                  {active && (
                    <span className="ls-onboard-check">
                      <Check size={12} strokeWidth={2.8} />
                    </span>
                  )}
                </div>
                <strong>{world.name}</strong>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

import { useEffect } from 'react'
import { Coins, Sparkles } from 'lucide-react'
import { LeagueTrophy, LevelMedal } from '../visuals/TrophyEmblem'
import type { LeagueInfo } from '../../utils/tokenEconomy'

export type CelebrationEvent = {
  kind: 'level' | 'league'
  level: number
  league: LeagueInfo
  bonusTokens: number
}

const CONFETTI_COLORS = ['#facc15', '#f43f5e', '#38bdf8', '#4ade80', '#a78bfa', '#fb923c']

export default function LevelUpCelebration({
  event,
  onClose,
}: {
  event: CelebrationEvent
  onClose: () => void
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="ls-celebrate-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={event.kind === 'league' ? `Promoted to ${event.league.name} League` : `Reached Level ${event.level}`}
      onClick={onClose}
    >
      <div className="ls-confetti-layer" aria-hidden="true">
        {Array.from({ length: 28 }, (_, i) => (
          <span
            key={i}
            className="ls-confetti-piece"
            style={{
              left: `${(i * 3.7 + (i % 5) * 1.4) % 98}%`,
              background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
              animationDelay: `${(i % 7) * 0.09}s`,
              animationDuration: `${1.8 + (i % 4) * 0.35}s`,
              transform: `rotate(${(i * 37) % 360}deg)`,
            }}
          />
        ))}
      </div>

      <div
        className="ls-celebrate-card"
        style={{
          ['--league-color' as string]: event.league.color,
          ['--league-glow' as string]: event.league.glow,
        }}
        onClick={e => e.stopPropagation()}
      >
        <div className="ls-celebrate-halo" aria-hidden="true">
          {event.kind === 'league' ? (
            <LeagueTrophy leagueId={event.league.id} size={86} />
          ) : (
            <LevelMedal level={event.level} size={78} />
          )}
        </div>

        <span className="ls-celebrate-kicker">
          <Sparkles size={13} />
          {event.kind === 'league' ? 'LEAGUE PROMOTION' : 'LEVEL UP'}
        </span>

        <h2>
          {event.kind === 'league'
            ? `${event.league.name} League`
            : `Level ${event.level}`}
        </h2>

        <p className="ls-celebrate-sub">
          {event.kind === 'league'
            ? `Ranked in ${event.league.name} · Level ${event.level}`
            : `${event.league.name} League`}
        </p>

        {event.bonusTokens > 0 && (
          <div className="ls-celebrate-reward">
            <Coins size={16} />
            <strong>+{event.bonusTokens} Tokens</strong>
          </div>
        )}

        <button type="button" className="ls-celebrate-btn" onClick={onClose}>
          Collect &amp; Continue
        </button>
      </div>
    </div>
  )
}

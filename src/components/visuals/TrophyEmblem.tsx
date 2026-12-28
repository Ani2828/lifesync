import { Lock } from 'lucide-react'
import {
  LEAGUES,
  getLeagueForLevel,
  getLevelFromXp,
  getNextLeague,
  type LeagueId,
} from '../../utils/tokenEconomy'
import './trophy.css'

type Palette = {
  hi: string
  mid: string
  lo: string
  rim: string
  gem: string
  base: string
  ink: string
  chipBg: string
}

const PALETTES: Record<LeagueId, Palette> = {
  bronze: {
    hi: '#f2b77e',
    mid: '#cd7f32',
    lo: '#7c4316',
    rim: '#ffe1bd',
    gem: '#fb923c',
    base: '#4a2a12',
    ink: '#6b340c',
    chipBg: 'rgba(205, 127, 50, 0.16)',
  },
  silver: {
    hi: '#f8fafc',
    mid: '#94a3b8',
    lo: '#475569',
    rim: '#ffffff',
    gem: '#cbd5e1',
    base: '#334155',
    ink: '#334155',
    chipBg: 'rgba(148, 163, 184, 0.2)',
  },
  gold: {
    hi: '#fef08a',
    mid: '#eab308',
    lo: '#854d0e',
    rim: '#fffbeb',
    gem: '#facc15',
    base: '#5c3406',
    ink: '#854d0e',
    chipBg: 'rgba(234, 179, 8, 0.2)',
  },
  platinum: {
    hi: '#e0f2fe',
    mid: '#38bdf8',
    lo: '#0369a1',
    rim: '#f0f9ff',
    gem: '#7dd3fc',
    base: '#0c4a6e',
    ink: '#075985',
    chipBg: 'rgba(56, 189, 248, 0.18)',
  },
  diamond: {
    hi: '#f3e8ff',
    mid: '#8b5cf6',
    lo: '#4c1d95',
    rim: '#faf5ff',
    gem: '#c4b5fd',
    base: '#2e1065',
    ink: '#5b21b6',
    chipBg: 'rgba(139, 92, 246, 0.18)',
  },
  mythic: {
    hi: '#ffe4e6',
    mid: '#e11d48',
    lo: '#881337',
    rim: '#fef08a',
    gem: '#facc15',
    base: '#4c0519',
    ink: '#9f1239',
    chipBg: 'rgba(225, 29, 72, 0.18)',
  },
}

export function getLeagueBadgeStyle(id: LeagueId) {
  const p = PALETTES[id]
  return {
    background: p.chipBg,
    borderColor: p.mid,
    color: p.ink,
  }
}

/** Bespoke metallic SVG trophy cup with unique silhouette per League tier. */
export function LeagueTrophy({
  leagueId,
  size = 44,
  locked = false,
  className = '',
}: {
  leagueId: LeagueId
  size?: number
  locked?: boolean
  className?: string
}) {
  const p = PALETTES[leagueId]
  const gid = `ls-cup-${leagueId}-${size}`
  const lockedStyle = locked ? { filter: 'grayscale(0.95) opacity(0.38)' } : undefined

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={`ls-trophy-svg is-${leagueId} ${locked ? 'is-locked' : ''} ${className}`}
      style={lockedStyle}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${gid}-metal`} x1="12" y1="8" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.hi} />
          <stop offset="48%" stopColor={p.mid} />
          <stop offset="100%" stopColor={p.lo} />
        </linearGradient>
        <linearGradient id={`${gid}-shine`} x1="18" y1="10" x2="34" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${gid}-base`} x1="18" y1="48" x2="46" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.mid} />
          <stop offset="100%" stopColor={p.base} />
        </linearGradient>
      </defs>

      {/* Mythic & Gold wings / crown accents */}
      {(leagueId === 'gold' || leagueId === 'mythic') && (
        <g opacity={0.9}>
          <path d="M18 18C9 15 6 20 8 27C10 31 15 32 19 30" fill={`url(#${gid}-metal)`} stroke={p.lo} strokeWidth="1.2" />
          <path d="M46 18C55 15 58 20 56 27C54 31 49 32 45 30" fill={`url(#${gid}-metal)`} stroke={p.lo} strokeWidth="1.2" />
        </g>
      )}
      {leagueId === 'bronze' || leagueId === 'silver' ? (
        <>
          <path d="M19 18C12 18 10 24 12 29C13.5 32 16.5 33 20 32" stroke={`url(#${gid}-metal)`} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M45 18C52 18 54 24 52 29C50.5 32 47.5 33 44 32" stroke={`url(#${gid}-metal)`} strokeWidth="3.5" strokeLinecap="round" />
        </>
      ) : null}

      {/* Pedestal base */}
      <rect x="20" y="52" width="24" height="6" rx="2.5" fill={`url(#${gid}-base)`} stroke={p.lo} strokeWidth="1" />
      <rect x="24" y="48" width="16" height="5" rx="2" fill={`url(#${gid}-metal)`} stroke={p.lo} strokeWidth="1" />
      <rect x="29" y="38" width="6" height="11" rx="2" fill={`url(#${gid}-metal)`} stroke={p.lo} strokeWidth="1" />

      {/* Cup body silhouette */}
      {leagueId === 'platinum' ? (
        <path
          d="M17 13H47L42 33C40.5 38 36 41 32 41C28 41 23.5 38 22 33L17 13Z"
          fill={`url(#${gid}-metal)`}
          stroke={p.lo}
          strokeWidth="1.2"
        />
      ) : leagueId === 'diamond' ? (
        <path
          d="M21 11H43L49 21L38 39C35.8 41.5 28.2 41.5 26 39L15 21L21 11Z"
          fill={`url(#${gid}-metal)`}
          stroke={p.lo}
          strokeWidth="1.2"
        />
      ) : (
        <path
          d="M18 14H46V24C46 33.5 39.8 40.5 32 40.5C24.2 40.5 18 33.5 18 24V14Z"
          fill={`url(#${gid}-metal)`}
          stroke={p.lo}
          strokeWidth="1.2"
        />
      )}

      {/* Rim highlight */}
      <rect x="16" y="11" width="32" height="5" rx="2.5" fill={p.rim} stroke={p.lo} strokeWidth="1" />

      {/* Specular gloss streak */}
      <path d="M22 17H28L26.5 35C24 33 22.5 29 22 24V17Z" fill={`url(#${gid}-shine)`} />

      {/* Center crest gem / emblem */}
      {leagueId === 'mythic' && (
        <path d="M24 11L27.5 4L32 9L36.5 4L40 11H24Z" fill="#facc15" stroke="#854d0e" strokeWidth="1.1" strokeLinejoin="round" />
      )}
      {leagueId === 'diamond' || leagueId === 'platinum' ? (
        <polygon points="32,20 37,26 32,32 27,26" fill={p.gem} stroke="#ffffff" strokeWidth="1.2" />
      ) : (
        <circle cx="32" cy="26" r="5.5" fill={p.rim} fillOpacity="0.92" stroke={p.lo} strokeWidth="1.1" />
      )}
      {leagueId === 'gold' && (
        <polygon points="32,22.5 33.1,24.8 35.6,25.1 33.8,26.8 34.2,29.2 32,28 29.8,29.2 30.2,26.8 28.4,25.1 30.9,24.8" fill="#d97706" />
      )}
      {leagueId === 'silver' && (
        <circle cx="32" cy="26" r="2.6" fill="#64748b" />
      )}
      {leagueId === 'bronze' && (
        <circle cx="32" cy="26" r="2.4" fill="#9a3412" />
      )}
    </svg>
  )
}

/** Faceted numeric level shield medal matched to the user's league metal. */
export function LevelMedal({
  level,
  size = 42,
  locked = false,
}: {
  level: number
  size?: number
  locked?: boolean
}) {
  const league = getLeagueForLevel(level)
  const p = PALETTES[league.id]
  const gid = `ls-mdl-${league.id}-${level}-${size}`

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={`ls-medal-svg ${locked ? 'is-locked' : ''}`}
      style={locked ? { filter: 'grayscale(0.92) opacity(0.36)' } : undefined}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gid} x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.hi} />
          <stop offset="52%" stopColor={p.mid} />
          <stop offset="100%" stopColor={p.lo} />
        </linearGradient>
      </defs>
      <path
        d="M24 3L41 10.5V23.5C41 34 33.4 41.2 24 45C14.6 41.2 7 34 7 23.5V10.5L24 3Z"
        fill={`url(#${gid})`}
        stroke={p.lo}
        strokeWidth="1.6"
      />
      <path
        d="M24 7.5L36.8 13V23C36.8 31.1 31 36.8 24 40C17 36.8 11.2 31.1 11.2 23V13L24 7.5Z"
        fill={p.rim}
        fillOpacity="0.22"
        stroke={p.rim}
        strokeOpacity="0.7"
        strokeWidth="1"
      />
      <text
        x="24"
        y="29"
        textAnchor="middle"
        fill={league.id === 'silver' || league.id === 'gold' ? '#18181b' : '#ffffff'}
        fontSize={level >= 100 ? '13' : '16'}
        fontWeight="800"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        {level}
      </text>
    </svg>
  )
}

const LEVEL_MILESTONES = [1, 2, 3, 5, 10, 15, 20, 35, 50]

/** Visual-first Trophy Case shown at the bottom of Analytics (and accessible from the topbar pill). */
export function TrophyShowcase({ totalXp }: { totalXp: number }) {
  const level = getLevelFromXp(totalXp)
  const league = getLeagueForLevel(level)
  const nextLeague = getNextLeague(level)
  const leaguePct = nextLeague
    ? Math.min(100, Math.round(((level - league.minLevel) / Math.max(1, nextLeague.minLevel - league.minLevel)) * 100))
    : 100

  return (
    <section id="trophies" className="panel trophy-showcase" aria-label="Trophies and leagues">
      <div className="trophy-showcase-head">
        <div className="trophy-hero-meta">
          <div className="trophy-hero-cup">
            <LeagueTrophy leagueId={league.id} size={62} />
          </div>
          <div>
            <span className="section-kicker">TROPHY CASE</span>
            <h3>
              {league.name} · Lv {level}
            </h3>
            <div className="trophy-next-bar-row">
              <div className="trophy-next-track" aria-hidden="true">
                <div style={{ width: `${leaguePct}%`, background: PALETTES[league.id].mid }} />
              </div>
              <small className="tabular">
                {nextLeague ? `Lv ${nextLeague.minLevel} ${nextLeague.name}` : 'MAX'}
              </small>
            </div>
          </div>
        </div>
        <div className="trophy-counter-pill tabular">
          <LevelMedal level={level} size={28} />
          <span>{totalXp.toLocaleString()} XP</span>
        </div>
      </div>

      {/* 6 League Trophies Shelf */}
      <div className="trophy-shelf-grid">
        {LEAGUES.map(item => {
          const unlocked = level >= item.minLevel
          const isCurrent = item.id === league.id
          return (
            <div
              key={item.id}
              className={`trophy-tile ${unlocked ? 'is-unlocked' : 'is-locked'} ${isCurrent ? 'is-current' : ''}`}
              title={`${item.name} League · Unlock Lv ${item.minLevel}`}
            >
              <div className="trophy-tile-art">
                <LeagueTrophy leagueId={item.id} size={50} locked={!unlocked} />
                {!unlocked && (
                  <span className="trophy-lock-dot" aria-hidden="true">
                    <Lock size={11} />
                  </span>
                )}
              </div>
              <strong>{item.name}</strong>
              <small className="tabular">Lv {item.minLevel}</small>
            </div>
          )
        })}
      </div>

      {/* Level Milestone Medals Strip */}
      <div className="trophy-medals-strip" aria-label="Level medals">
        {LEVEL_MILESTONES.map(lv => {
          const earned = level >= lv
          return (
            <div
              key={lv}
              className={`trophy-medal-chip ${earned ? 'is-earned' : ''}`}
              title={`Level ${lv}${earned ? ' earned' : ' locked'}`}
            >
              <LevelMedal level={lv} size={38} locked={!earned} />
              <small className="tabular">Lv {lv}</small>
            </div>
          )
        })}
      </div>
    </section>
  )
}

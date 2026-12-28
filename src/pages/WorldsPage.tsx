import { useEffect, useState } from 'react'
import { Coins, Layers, RefreshCw, Trophy } from 'lucide-react'
import { LeagueTrophy, LevelMedal } from '../components/visuals/TrophyEmblem'
import GrowingWorldCard, { WORLD_META, useWorldEconomy } from '../components/worlds/GrowingWorldCard'
import WorldOnboardingModal from '../components/worlds/WorldOnboardingModal'
import {
  getLeagueForLevel,
  getLevelFromXp,
  getNextLeague,
} from '../utils/tokenEconomy'
import {
  databaseRequest,
  getUserDisplayLabel,
  readSession,
  type LifeSyncProfile,
} from '../lib/supabase'
import type { WorldThemeId } from '../types'

type LeaderboardEntry = {
  id: string
  name: string
  handle: string
  xp: number
  level: number
  league: string
  isMe?: boolean
}

export default function WorldsPage({
  worldTheme,
  onSelectWorld,
  totalXp,
  habitsDone,
  habitsTotal,
}: {
  worldTheme: WorldThemeId
  onSelectWorld: (next: WorldThemeId) => void
  totalXp: number
  habitsDone: number
  habitsTotal: number
}) {
  const [switcherOpen, setSwitcherOpen] = useState(false)
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>([])
  const [loadingBoard, setLoadingBoard] = useState(false)
  const { economy } = useWorldEconomy(totalXp)

  const level = getLevelFromXp(totalXp)
  const league = getLeagueForLevel(level)
  const nextLeague = getNextLeague(level)
  const meta = WORLD_META.find(w => w.id === worldTheme) ?? WORLD_META[0]
  const session = readSession()

  useEffect(() => {
    let active = true
    const myEntry: LeaderboardEntry = {
      id: session?.user.id || 'local-me',
      name: getUserDisplayLabel(session?.user),
      handle:
        typeof session?.user.user_metadata?.username === 'string'
          ? `@${session.user.user_metadata.username}`
          : 'You',
      xp: totalXp,
      level,
      league: league.name,
      isMe: true,
    }

    async function loadBoard() {
      if (!session) {
        if (active) setLeaders([myEntry])
        return
      }
      setLoadingBoard(true)
      try {
        const rows = await databaseRequest<
          Array<{ user_id: string; snapshot: { xp?: number; level?: number } }>
        >('shared_profile_snapshots?select=user_id,snapshot')
        const ids = rows.map(r => r.user_id).filter(Boolean)
        const profiles = ids.length
          ? await databaseRequest<LifeSyncProfile[]>(
              `profiles?id=in.(${ids.join(',')})&select=id,username,display_name`,
            )
          : []
        const byId = new Map(profiles.map(p => [p.id, p]))
        const mapped: LeaderboardEntry[] = rows
          .filter(r => typeof r.snapshot?.xp === 'number')
          .map(r => {
            const p = byId.get(r.user_id)
            const xpVal = r.snapshot.xp ?? 0
            const lv = r.snapshot.level ?? getLevelFromXp(xpVal)
            return {
              id: r.user_id,
              name: p?.display_name || p?.username || 'Member',
              handle: p ? `@${p.username}` : '',
              xp: xpVal,
              level: lv,
              league: getLeagueForLevel(lv).name,
              isMe: r.user_id === session.user.id,
            }
          })
        if (!mapped.some(e => e.isMe)) mapped.push(myEntry)
        mapped.sort((a, b) => b.xp - a.xp)
        if (active) setLeaders(mapped)
      } catch {
        if (active) setLeaders([myEntry])
      } finally {
        if (active) setLoadingBoard(false)
      }
    }
    void loadBoard()
    return () => {
      active = false
    }
  }, [session?.user.id, totalXp, level, league.name])

  return (
    <section className="worlds-page">
      <div className="page-intro">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-line" /> MY WORLD
          </span>
          <h1>
            {meta.name}
            <span className="title-period">.</span>
          </h1>
        </div>
        <button type="button" className="date-chip" onClick={() => setSwitcherOpen(true)} style={{ cursor: 'pointer' }}>
          <Layers size={16} strokeWidth={1.75} />
          <span>Switch World</span>
        </button>
      </div>

      {/* Live Token, League & Rank Strip (NO other worlds shown side-by-side) */}
      <div className="worlds-hud-bar">
        <article className="panel worlds-hud-card">
          <span className="worlds-hud-icon is-coin">
            <Coins size={20} />
          </span>
          <div>
            <span className="section-kicker">TOKENS</span>
            <strong className="tabular">{economy.balance.toLocaleString()}</strong>
            <small className="tabular">
              {economy.earned.toLocaleString()} earned · {economy.spent.toLocaleString()} spent
            </small>
          </div>
        </article>

        <article className="panel worlds-hud-card">
          <span className="worlds-hud-icon" style={{ borderColor: league.color, background: 'var(--surface-alt)' }}>
            <LeagueTrophy leagueId={league.id} size={28} />
          </span>
          <div>
            <span className="section-kicker">LEAGUE</span>
            <strong>{league.name}</strong>
            <small>
              {nextLeague
                ? `Lv ${nextLeague.minLevel} → ${nextLeague.name}`
                : 'Top league'}
            </small>
          </div>
        </article>

        <article className="panel worlds-hud-card">
          <span className="worlds-hud-icon">
            <LevelMedal level={level} size={28} />
          </span>
          <div>
            <span className="section-kicker">RANKING XP</span>
            <strong className="tabular">Level {level}</strong>
            <small className="tabular">{totalXp.toLocaleString()} XP</small>
          </div>
        </article>
      </div>

      {/* Single Active World View + Store */}
      <GrowingWorldCard
        worldTheme={worldTheme}
        onSelectWorld={onSelectWorld}
        totalXp={totalXp}
        habitsDone={habitsDone}
        habitsTotal={habitsTotal}
        showExpandLink={false}
        onOpenSwitcher={() => setSwitcherOpen(true)}
      />

      {/* Token Breakdown & Friends League Leaderboard */}
      <div className="ls-lower-grid">
        <article className="panel" style={{ padding: 18 }}>
          <div className="panel-heading">
            <div>
              <span className="section-kicker">EARNED TOKENS</span>
              <h3>From real actions</h3>
            </div>
            <Coins size={18} />
          </div>
          <div className="ls-token-chips">
            {economy.breakdown.map(item => (
              <span className="ls-token-chip tabular" key={item.label}>
                {item.label} <strong>+{item.tokens}</strong>
              </span>
            ))}
          </div>
        </article>

        <article className="panel" style={{ padding: 18 }}>
          <div className="panel-heading">
            <div>
              <span className="section-kicker">LEADERBOARD</span>
              <h3>{league.name} Circle</h3>
            </div>
            {loadingBoard ? <RefreshCw size={15} /> : <Trophy size={18} />}
          </div>
          <div className="ls-leaderboard-list">
            {leaders.map((entry, idx) => (
              <div key={entry.id} className={`ls-lb-row ${entry.isMe ? 'is-me' : ''}`}>
                <span className="ls-lb-rank tabular">#{idx + 1}</span>
                <div className="ls-lb-info">
                  <strong>
                    {entry.name} {entry.isMe ? '(You)' : ''}
                  </strong>
                  <small>
                    {entry.handle} · Lv {entry.level} · {entry.league}
                  </small>
                </div>
                <span className="ls-lb-xp tabular">{entry.xp.toLocaleString()} XP</span>
              </div>
            ))}
          </div>
        </article>
      </div>

      {switcherOpen && (
        <WorldOnboardingModal
          currentWorld={worldTheme}
          allowClose
          onSelect={next => {
            onSelectWorld(next)
            setSwitcherOpen(false)
          }}
          onClose={() => setSwitcherOpen(false)}
        />
      )}
    </section>
  )
}

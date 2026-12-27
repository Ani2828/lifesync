import { Car, Flower2, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import LotusGarden from '../visuals/LotusGarden'
import AnimeWorld from './AnimeWorld'
import CarGarage from './CarGarage'
import type { WorldThemeId } from '../../types'

export const WORLD_META: {
  id: WorldThemeId
  name: string
  tagline: string
  icon: typeof Flower2
}[] = [
  { id: 'lotus', name: 'Lotus Garden', tagline: 'Grows with XP', icon: Flower2 },
  { id: 'anime', name: 'Anime World', tagline: '5 stages', icon: Sparkles },
  { id: 'garage', name: 'Car Garage', tagline: '1,000 XP / car', icon: Car },
]

export default function GrowingWorldCard({
  worldTheme,
  onSelectWorld,
  totalXp,
  habitsDone,
  habitsTotal,
  showExpandLink = true,
}: {
  worldTheme: WorldThemeId
  onSelectWorld: (next: WorldThemeId) => void
  totalXp: number
  habitsDone: number
  habitsTotal: number
  showExpandLink?: boolean
}) {
  return (
    <section className="world-shell" aria-label="XP Progress World">
      <div className="world-header">
        <div className="world-header-copy">
          <span className="section-kicker">XP WORLD</span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
            <h3>Progress world</h3>
            {showExpandLink && (
              <Link to="/worlds" className="text-link" style={{ margin: 0 }}>
                All worlds
              </Link>
            )}
          </div>
        </div>

        <div className="world-tabs" role="tablist" aria-label="Choose XP world theme">
          {WORLD_META.map(item => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={worldTheme === item.id}
                className={worldTheme === item.id ? 'is-active' : ''}
                onClick={() => onSelectWorld(item.id)}
              >
                <Icon size={14} strokeWidth={1.75} />
                <span>{item.name}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="world-body">
        {worldTheme === 'lotus' && (
          <LotusGarden totalXp={totalXp} habitsDone={habitsDone} habitsTotal={habitsTotal} />
        )}
        {worldTheme === 'anime' && <AnimeWorld totalXp={totalXp} />}
        {worldTheme === 'garage' && <CarGarage totalXp={totalXp} />}
      </div>
    </section>
  )
}

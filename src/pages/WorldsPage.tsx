import { Check, Layers } from 'lucide-react'
import GrowingWorldCard, { WORLD_META } from '../components/worlds/GrowingWorldCard'
import type { WorldThemeId } from '../types'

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
  const level = Math.floor(totalXp / 100) + 1
  const completedCars = Math.floor(totalXp / 100)
  const xpInLevel = totalXp % 100

  return (
    <section className="worlds-page">
      <div className="page-intro">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-line" /> XP WORLDS
          </span>
          <h1>
            Your growing worlds<span className="title-period">.</span>
          </h1>
          <p>
            Choose a living world powered by your real XP (task +10, habit +15). Missed days never erase what you built.
          </p>
        </div>
        <div className="date-chip">
          <Layers size={16} strokeWidth={1.75} />
          <span>
            Level {level} · {totalXp} XP
          </span>
        </div>
      </div>

      <div className="worlds-picker-grid" role="radiogroup" aria-label="Select your growing XP world">
        {WORLD_META.map(world => {
          const Icon = world.icon
          const selected = worldTheme === world.id
          const stat =
            world.id === 'lotus'
              ? `${Math.max(1, Math.min(8, Math.floor(totalXp / 50) + 1))} blooms unlocked`
              : world.id === 'anime'
                ? `Level ${level} · ${xpInLevel}/100 XP`
                : `${completedCars} ${completedCars === 1 ? 'car' : 'cars'} stored`
          return (
            <button
              key={world.id}
              type="button"
              role="radio"
              aria-checked={selected}
              className={`world-choice-card ${selected ? 'is-selected' : ''}`}
              onClick={() => onSelectWorld(world.id)}
            >
              <div className="world-choice-top">
                <span className="world-choice-badge">
                  <Icon size={18} strokeWidth={1.75} />
                </span>
                {selected && (
                  <span className="world-stat-pill">
                    <Check size={12} strokeWidth={2.5} /> Active
                  </span>
                )}
              </div>
              <h3>{world.name}</h3>
              <p>{world.tagline}</p>
              <span className="world-choice-tag">{stat}</span>
            </button>
          )
        })}
      </div>

      <GrowingWorldCard
        worldTheme={worldTheme}
        onSelectWorld={onSelectWorld}
        totalXp={totalXp}
        habitsDone={habitsDone}
        habitsTotal={habitsTotal}
        showExpandLink={false}
      />
    </section>
  )
}

import { useState } from 'react'
import { ArrowRight, CarFront, Coins, Flower2, Sparkles, WandSparkles } from 'lucide-react'
import LotusGarden from '../visuals/LotusGarden'
import AnimeWorld from './AnimeWorld'
import CarGarage from './CarGarage'
import DressUpRoom from './DressUpRoom'
import CreatureSanctuary from './CreatureSanctuary'
import {
  computeTokenEconomy,
  readWorldStore,
  saveWorldStore,
  WORLD_STORE_EVENT,
  type WorldStoreState,
} from '../../utils/tokenEconomy'
import type { WorldThemeId } from '../../types'
import { useEffect } from 'react'

export const WORLD_META: {
  id: WorldThemeId
  name: string
  tagline: string
  icon: typeof Flower2
}[] = [
  { id: 'dressup', name: 'Dress-Up Room', tagline: 'Style outfits & vanity', icon: WandSparkles },
  { id: 'creatures', name: 'Creature Sanctuary', tagline: 'Hatch, bond & evolve', icon: Sparkles },
  { id: 'garage', name: 'Car Garage', tagline: 'Assemble & collect cars', icon: CarFront },
  { id: 'lotus', name: 'Lotus Garden', tagline: 'Grow calm lotus blooms', icon: Flower2 },
  { id: 'anime', name: 'Anime World', tagline: 'Level up your hero', icon: Sparkles },
]

export function useWorldEconomy(totalXp: number) {
  const [store, setStore] = useState<WorldStoreState>(() => readWorldStore())
  const [economy, setEconomy] = useState(() => computeTokenEconomy(totalXp))

  useEffect(() => {
    const sync = () => {
      setStore(readWorldStore())
      setEconomy(computeTokenEconomy(totalXp))
    }
    sync()
    window.addEventListener(WORLD_STORE_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(WORLD_STORE_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [totalXp])

  const buyItem = (itemId: string, price: number, equipSlot: string): boolean => {
    const latestEco = computeTokenEconomy(totalXp)
    if (latestEco.balance < price) return false
    const current = readWorldStore()
    if (current.ownedIds.includes(itemId)) return true
    const next: WorldStoreState = {
      ...current,
      ownedIds: [...current.ownedIds, itemId],
      spent: current.spent + price,
      equipped: { ...current.equipped, [equipSlot]: itemId },
      creatureStats: itemId.startsWith('cr-') && !itemId.startsWith('cr-bg-')
        ? { ...current.creatureStats, [itemId]: current.creatureStats[itemId] ?? { bond: 0, stage: 1 } }
        : current.creatureStats,
    }
    saveWorldStore(next)
    return true
  }

  const equipItem = (slot: string, itemId: string) => {
    const current = readWorldStore()
    saveWorldStore({ ...current, equipped: { ...current.equipped, [slot]: itemId } })
  }

  const feedCreature = (creatureId: string, price: number): boolean => {
    const latestEco = computeTokenEconomy(totalXp)
    if (latestEco.balance < price) return false
    const current = readWorldStore()
    const stats = current.creatureStats[creatureId] ?? { bond: 0, stage: 1 }
    const rawBond = stats.bond + 35
    const evolved = rawBond >= 100 && stats.stage < 3
    const nextStats = {
      bond: evolved ? rawBond - 100 : Math.min(100, rawBond),
      stage: evolved ? stats.stage + 1 : stats.stage,
    }
    saveWorldStore({
      ...current,
      spent: current.spent + price,
      creatureStats: { ...current.creatureStats, [creatureId]: nextStats },
    })
    return true
  }

  const evolveCreature = (creatureId: string, price: number): boolean => {
    const latestEco = computeTokenEconomy(totalXp)
    if (latestEco.balance < price) return false
    const current = readWorldStore()
    const stats = current.creatureStats[creatureId] ?? { bond: 0, stage: 1 }
    if (stats.stage >= 3) return false
    saveWorldStore({
      ...current,
      spent: current.spent + price,
      creatureStats: { ...current.creatureStats, [creatureId]: { bond: 0, stage: stats.stage + 1 } },
    })
    return true
  }

  const hatchEgg = (unlockedId: string, price: number): boolean => {
    const latestEco = computeTokenEconomy(totalXp)
    if (latestEco.balance < price) return false
    const current = readWorldStore()
    const owned = current.ownedIds.includes(unlockedId) ? current.ownedIds : [...current.ownedIds, unlockedId]
    saveWorldStore({
      ...current,
      ownedIds: owned,
      spent: current.spent + price,
      equipped: { ...current.equipped, 'cr-active': unlockedId },
      creatureStats: {
        ...current.creatureStats,
        [unlockedId]: current.creatureStats[unlockedId] ?? { bond: 15, stage: 1 },
      },
      eggsHatched: current.eggsHatched + 1,
    })
    return true
  }

  return { store, economy, buyItem, equipItem, feedCreature, evolveCreature, hatchEgg }
}

export default function GrowingWorldCard({
  worldTheme,
  totalXp,
  habitsDone,
  habitsTotal,
  onOpenWorlds,
  onOpenSwitcher,
  showExpandLink = true,
}: {
  worldTheme: WorldThemeId
  onSelectWorld?: (next: WorldThemeId) => void
  totalXp: number
  habitsDone: number
  habitsTotal: number
  onOpenWorlds?: () => void
  onOpenSwitcher?: () => void
  showExpandLink?: boolean
}) {
  const { store, economy, buyItem, equipItem, feedCreature, evolveCreature, hatchEgg } = useWorldEconomy(totalXp)
  const meta = WORLD_META.find(w => w.id === worldTheme) ?? WORLD_META[0]

  return (
    <section className="panel growing-world-panel" aria-label={`Active world: ${meta.name}`}>
      <div className="growing-world-head">
        <div>
          <span className="section-kicker">MY WORLD</span>
          <h3>{meta.name}</h3>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {worldTheme !== 'dressup' && worldTheme !== 'creatures' && (
            <span className="ls-hud-pill is-coin tabular" style={{ padding: '5px 10px' }}>
              <Coins size={12} /> {economy.balance.toLocaleString()}
            </span>
          )}
          {onOpenSwitcher && (
            <button type="button" className="worlds-switch-btn" onClick={onOpenSwitcher}>
              Switch
            </button>
          )}
          {showExpandLink && onOpenWorlds && (
            <button type="button" className="text-link" onClick={onOpenWorlds}>
              Open <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="growing-world-stage">
        {worldTheme === 'dressup' && (
          <DressUpRoom store={store} balance={economy.balance} onBuy={buyItem} onEquip={equipItem} />
        )}
        {worldTheme === 'creatures' && (
          <CreatureSanctuary
            store={store}
            balance={economy.balance}
            onBuy={buyItem}
            onEquip={equipItem}
            onFeedCreature={feedCreature}
            onEvolveCreature={evolveCreature}
            onHatchEgg={hatchEgg}
          />
        )}
        {worldTheme === 'lotus' && (
          <LotusGarden totalXp={totalXp} habitsDone={habitsDone} habitsTotal={habitsTotal} />
        )}
        {worldTheme === 'anime' && <AnimeWorld totalXp={totalXp} />}
        {worldTheme === 'garage' && <CarGarage totalXp={totalXp} />}
      </div>
    </section>
  )
}

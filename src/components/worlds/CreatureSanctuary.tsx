import { useMemo, useState, type MouseEvent } from 'react'
import { Check, Coins, Heart, Lock, ShoppingBag, Sparkles, Zap } from 'lucide-react'
import {
  CREATURE_CATALOG,
  CREATURE_SUPPLY_PRICES,
  HABITAT_CATALOG,
  type CreatureItem,
  type WorldStoreState,
} from '../../utils/tokenEconomy'

export default function CreatureSanctuary({
  store,
  balance,
  onBuy,
  onEquip,
  onFeedCreature,
  onEvolveCreature,
  onHatchEgg,
}: {
  store: WorldStoreState
  balance: number
  onBuy: (itemId: string, price: number, equipSlot: string) => boolean
  onEquip: (slot: string, itemId: string) => void
  onFeedCreature: (creatureId: string, price: number) => boolean
  onEvolveCreature: (creatureId: string, price: number) => boolean
  onHatchEgg: (unlockedId: string, price: number) => boolean
}) {
  const [tab, setTab] = useState<'sanctuary' | 'dex' | 'habitats'>('sanctuary')
  const [hatching, setHatching] = useState(false)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 })
  const [toast, setToast] = useState('')

  const owned = useMemo(() => new Set(store.ownedIds), [store.ownedIds])
  const activeCreature =
    CREATURE_CATALOG.find(c => c.id === store.equipped['cr-active']) ?? CREATURE_CATALOG[0]
  const activeHabitat =
    HABITAT_CATALOG.find(h => h.id === store.equipped['cr-bg']) ?? HABITAT_CATALOG[0]

  const stats = store.creatureStats[activeCreature.id] ?? { bond: 0, stage: 1 }
  const stageIndex = Math.max(0, Math.min(2, stats.stage - 1))
  const evolvedName = activeCreature.evolvedNames[stageIndex]
  const stageRoman = ['I', 'II', 'III'][stageIndex]
  const unownedCreatures = CREATURE_CATALOG.filter(c => !owned.has(c.id))

  const flash = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(prev => (prev === msg ? '' : prev)), 2400)
  }

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width - 0.5
    const py = (e.clientY - rect.top) / rect.height - 0.5
    setTilt({ rx: -py * 4.5, ry: px * 6.5 })
  }

  const handleFeed = () => {
    if (balance < CREATURE_SUPPLY_PRICES.berry) {
      flash(`Need ${CREATURE_SUPPLY_PRICES.berry - balance} more tokens`)
      return
    }
    if (onFeedCreature(activeCreature.id, CREATURE_SUPPLY_PRICES.berry)) {
      flash(`Fed ${evolvedName} · +35 Bond`)
    }
  }

  const handleEvolve = () => {
    if (stats.stage >= 3) return
    if (balance < CREATURE_SUPPLY_PRICES.evoStone) {
      flash(`Need ${CREATURE_SUPPLY_PRICES.evoStone - balance} more tokens`)
      return
    }
    if (onEvolveCreature(activeCreature.id, CREATURE_SUPPLY_PRICES.evoStone)) {
      flash(`${evolvedName} evolved!`)
    }
  }

  const handleHatch = () => {
    if (!unownedCreatures.length) {
      flash('Dex complete!')
      return
    }
    if (balance < CREATURE_SUPPLY_PRICES.mysteryEgg) {
      flash(`Need ${CREATURE_SUPPLY_PRICES.mysteryEgg - balance} more tokens`)
      return
    }
    setHatching(true)
    const pick = unownedCreatures[Math.floor(Math.random() * unownedCreatures.length)]
    window.setTimeout(() => {
      setHatching(false)
      if (onHatchEgg(pick.id, CREATURE_SUPPLY_PRICES.mysteryEgg)) {
        flash(`Hatched ${pick.name}!`)
      }
    }, 950)
  }

  const handleCreatureCard = (c: CreatureItem) => {
    if (owned.has(c.id)) {
      onEquip('cr-active', c.id)
      flash(`${c.name} joined the sanctuary`)
      return
    }
    if (balance < c.price) {
      flash(`Need ${c.price - balance} more tokens`)
      return
    }
    if (onBuy(c.id, c.price, 'cr-active')) {
      flash(`Befriended ${c.name}!`)
    }
  }

  const HABITAT_PLACEMENTS: Record<string, { left: string; bottom: string; size: string }> = {
    'cr-bg-meadow': { left: '38%', bottom: '18%', size: '44%' },
    'cr-bg-crystal': { left: '28%', bottom: '14%', size: '43%' },
  }
  const placement = HABITAT_PLACEMENTS[activeHabitat.id] ?? HABITAT_PLACEMENTS['cr-bg-meadow']

  return (
    <div className="ls-world-shell is-creatures">
      <div className="ls-stage-column">
        <div
          className="ls-3d-stage"
          onMouseMove={handleMove}
          onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
          style={{
            ['--tilt-rx' as string]: `${tilt.rx.toFixed(2)}deg`,
            ['--tilt-ry' as string]: `${tilt.ry.toFixed(2)}deg`,
            ['--cr-color' as string]: activeCreature.color,
            ['--actor-left' as string]: placement.left,
            ['--actor-bottom' as string]: placement.bottom,
            ['--actor-size' as string]: placement.size,
          }}
        >
          <img
            src={activeHabitat.image}
            alt={activeHabitat.name}
            className="ls-stage-bg"
            loading="lazy"
          />
          <div className="ls-stage-vignette" aria-hidden="true" />
          <div className="ls-stage-sparkles" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>

          <div className="ls-stage-top-hud">
            <span className="ls-hud-pill">
              <Sparkles size={12} /> {activeHabitat.name}
            </span>
            <span className="ls-hud-pill is-coin tabular">
              <Coins size={12} /> {balance.toLocaleString()}
            </span>
          </div>

          <div className={`ls-stage-creature-wrap is-stage-${stats.stage}`}>
            {stats.stage >= 2 && <span className="ls-evo-aura" aria-hidden="true" />}
            <span className="ls-ground-shadow-wide is-creature" aria-hidden="true" />
            <span className="ls-ground-shadow-core is-creature" aria-hidden="true" />
            <img
              key={hatching ? 'egg' : activeCreature.id}
              src={hatching ? '/worlds/creature-egg.webp' : activeCreature.image}
              alt={hatching ? 'Hatching mystery egg' : evolvedName}
              className={`ls-stage-creature ${hatching ? 'is-shaking' : ''}`}
            />
          </div>

          {toast && (
            <div className="ls-stage-toast" role="status">
              {toast}
            </div>
          )}
        </div>

        <div className="ls-stage-dock">
          <div className="ls-dock-title">
            <small>
              {activeCreature.element.toUpperCase()} · STAGE {stageRoman}
            </small>
            <strong>{evolvedName}</strong>
          </div>
          <div className="ls-bond-box is-dock">
            <div className="ls-bond-meta tabular">
              <span>
                <Heart size={11} /> Bond
              </span>
              <strong>{stats.bond}/100</strong>
            </div>
            <div className="ls-bond-track">
              <span style={{ width: `${Math.min(100, stats.bond)}%`, background: activeCreature.color }} />
            </div>
          </div>
        </div>
      </div>

      {/* Sanctuary Care Actions + Store */}
      <div className="ls-store-panel">
        <div className="ls-care-row">
          <button type="button" className="ls-care-btn" onClick={handleFeed}>
            <Heart size={14} />
            <div>
              <strong>Feed Berry</strong>
              <small className="tabular">{CREATURE_SUPPLY_PRICES.berry} tokens · +35 Bond</small>
            </div>
          </button>
          <button
            type="button"
            className="ls-care-btn"
            disabled={stats.stage >= 3}
            onClick={handleEvolve}
          >
            <Zap size={14} />
            <div>
              <strong>{stats.stage >= 3 ? 'Max Stage' : 'Evolve'}</strong>
              <small className="tabular">
                {stats.stage >= 3 ? 'Stage III reached' : `${CREATURE_SUPPLY_PRICES.evoStone} tokens`}
              </small>
            </div>
          </button>
          <button
            type="button"
            className="ls-care-btn is-egg"
            disabled={!unownedCreatures.length || hatching}
            onClick={handleHatch}
          >
            <Sparkles size={14} />
            <div>
              <strong>{unownedCreatures.length ? 'Hatch Egg' : 'All Hatched'}</strong>
              <small className="tabular">
                {unownedCreatures.length ? `${CREATURE_SUPPLY_PRICES.mysteryEgg} tokens` : 'Dex complete'}
              </small>
            </div>
          </button>
        </div>

        <div className="ls-store-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'sanctuary'}
            className={tab === 'sanctuary' ? 'is-active' : ''}
            onClick={() => setTab('sanctuary')}
          >
            <ShoppingBag size={13} /> Creatures
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'dex'}
            className={tab === 'dex' ? 'is-active' : ''}
            onClick={() => setTab('dex')}
          >
            <Check size={13} /> Dex ({CREATURE_CATALOG.filter(c => owned.has(c.id)).length}/{CREATURE_CATALOG.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'habitats'}
            className={tab === 'habitats' ? 'is-active' : ''}
            onClick={() => setTab('habitats')}
          >
            <Sparkles size={13} /> Habitats
          </button>
        </div>

        {tab !== 'habitats' ? (
          <div className="ls-store-grid">
            {CREATURE_CATALOG.filter(c => (tab === 'dex' ? owned.has(c.id) : true)).map(c => {
              const isOwned = owned.has(c.id)
              const isActive = store.equipped['cr-active'] === c.id
              const cStats = store.creatureStats[c.id] ?? { bond: 0, stage: 1 }
              const canAfford = balance >= c.price
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`ls-item-card ${isActive ? 'is-equipped' : ''} ${!isOwned && !canAfford ? 'is-locked' : ''}`}
                  onClick={() => handleCreatureCard(c)}
                >
                  <div className="ls-item-media">
                    <img src={c.image} alt={c.name} loading="lazy" />
                    <span className={`ls-rarity is-${c.rarity.toLowerCase()}`}>{c.element}</span>
                  </div>
                  <strong>{isOwned ? c.evolvedNames[Math.min(2, cStats.stage - 1)] : c.name}</strong>
                  <small>{isOwned ? `Stage ${['I', 'II', 'III'][Math.min(2, cStats.stage - 1)]}` : c.species}</small>
                  <div className="ls-item-foot">
                    {isActive ? (
                      <span className="ls-price-pill is-equipped">
                        <Check size={11} /> Active
                      </span>
                    ) : isOwned ? (
                      <span className="ls-price-pill is-owned">Summon</span>
                    ) : (
                      <span className={`ls-price-pill tabular ${canAfford ? '' : 'is-short'}`}>
                        {canAfford ? <Coins size={11} /> : <Lock size={11} />} {c.price}
                      </span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="ls-store-grid">
            {HABITAT_CATALOG.map(h => {
              const isOwned = owned.has(h.id)
              const isActive = store.equipped['cr-bg'] === h.id
              const canAfford = balance >= h.price
              return (
                <button
                  key={h.id}
                  type="button"
                  className={`ls-item-card ${isActive ? 'is-equipped' : ''} ${!isOwned && !canAfford ? 'is-locked' : ''}`}
                  onClick={() => {
                    if (isOwned) {
                      onEquip('cr-bg', h.id)
                      flash(`Moved to ${h.name}`)
                    } else if (canAfford && onBuy(h.id, h.price, 'cr-bg')) {
                      flash(`Unlocked ${h.name}`)
                    } else {
                      flash(`Need ${h.price - balance} more tokens`)
                    }
                  }}
                >
                  <div className="ls-item-media is-wide">
                    <img src={h.image} alt={h.name} loading="lazy" />
                    <span className={`ls-rarity is-${h.rarity.toLowerCase()}`}>{h.rarity}</span>
                  </div>
                  <strong>{h.name}</strong>
                  <div className="ls-item-foot">
                    {isActive ? (
                      <span className="ls-price-pill is-equipped">
                        <Check size={11} /> Active
                      </span>
                    ) : isOwned ? (
                      <span className="ls-price-pill is-owned">Equip</span>
                    ) : (
                      <span className={`ls-price-pill tabular ${canAfford ? '' : 'is-short'}`}>
                        {canAfford ? <Coins size={11} /> : <Lock size={11} />} {h.price}
                      </span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

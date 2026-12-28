import { useMemo, useState, type MouseEvent } from 'react'
import { Check, Coins, Lock, ShoppingBag, Sparkles } from 'lucide-react'
import {
  DRESSUP_CATALOG,
  DRESSUP_SLOT_LABELS,
  type DressUpItem,
  type DressUpSlot,
  type WorldStoreState,
} from '../../utils/tokenEconomy'

export default function DressUpRoom({
  store,
  balance,
  onBuy,
  onEquip,
}: {
  store: WorldStoreState
  balance: number
  onBuy: (itemId: string, price: number, equipSlot: string) => boolean
  onEquip: (slot: string, itemId: string) => void
}) {
  const [slot, setSlot] = useState<DressUpSlot>('look')
  const [tab, setTab] = useState<'store' | 'collection'>('store')
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 })
  const [toast, setToast] = useState('')

  const owned = useMemo(() => new Set(store.ownedIds), [store.ownedIds])
  const equippedLook =
    DRESSUP_CATALOG.find(i => i.id === store.equipped['du-look']) ?? DRESSUP_CATALOG[0]
  const equippedBg =
    DRESSUP_CATALOG.find(i => i.id === store.equipped['du-bg']) ??
    DRESSUP_CATALOG.find(i => i.id === 'du-bg-studio')!

  const activeSlots = DRESSUP_SLOT_LABELS.filter(s => s.id !== 'look' && s.id !== 'bg').map(s => {
    const id = store.equipped[`du-${s.id}`]
    const item = DRESSUP_CATALOG.find(c => c.id === id)
    return { ...s, item }
  })

  const filteredItems = DRESSUP_CATALOG.filter(item => {
    if (tab === 'collection') return owned.has(item.id)
    return item.slot === slot
  })

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width - 0.5
    const py = (e.clientY - rect.top) / rect.height - 0.5
    setTilt({ rx: -py * 5, ry: px * 7 })
  }

  const flash = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(prev => (prev === msg ? '' : prev)), 2200)
  }

  const handleAction = (item: DressUpItem) => {
    const equipKey = `du-${item.slot}`
    if (owned.has(item.id)) {
      const currently = store.equipped[equipKey]
      // Optional slots can be unequipped on re-tap; Look & Room always keep one active.
      if (currently === item.id && item.slot !== 'look' && item.slot !== 'bg') {
        onEquip(equipKey, '')
        flash(`Removed ${item.name}`)
      } else {
        onEquip(equipKey, item.id)
        flash(`Equipped ${item.name}`)
      }
      return
    }
    if (balance < item.price) {
      flash(`Need ${item.price - balance} more tokens`)
      return
    }
    if (onBuy(item.id, item.price, equipKey)) {
      flash(`Unlocked ${item.name}`)
    }
  }

  const ROOM_PLACEMENTS: Record<string, { left: string; bottom: string; height: string }> = {
    'du-bg-studio': { left: '63%', bottom: '7%', height: '82%' },
    'du-bg-cafe': { left: '68%', bottom: '5%', height: '80%' },
    'du-bg-evening': { left: '24%', bottom: '4%', height: '84%' },
  }
  const placement = ROOM_PLACEMENTS[equippedBg.id] ?? ROOM_PLACEMENTS['du-bg-studio']

  return (
    <div className="ls-world-shell is-dressup">
      {/* 3D Interactive Stage + Separate Frosted Dock Below */}
      <div className="ls-stage-column">
        <div
          className="ls-3d-stage"
          onMouseMove={handleMove}
          onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
          style={{
            ['--tilt-rx' as string]: `${tilt.rx.toFixed(2)}deg`,
            ['--tilt-ry' as string]: `${tilt.ry.toFixed(2)}deg`,
            ['--actor-left' as string]: placement.left,
            ['--actor-bottom' as string]: placement.bottom,
            ['--actor-height' as string]: placement.height,
          }}
        >
          <img
            src={equippedBg.image}
            alt={equippedBg.name}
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
              <Sparkles size={12} /> {equippedBg.name}
            </span>
            <span className="ls-hud-pill is-coin tabular">
              <Coins size={12} /> {balance.toLocaleString()}
            </span>
          </div>

          <div className="ls-stage-model-wrap">
            <span className="ls-ground-shadow-wide" aria-hidden="true" />
            <span className="ls-ground-shadow-core" aria-hidden="true" />
            <img
              key={equippedLook.id}
              src={equippedLook.image}
              alt={equippedLook.name}
              className="ls-stage-model"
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
            <small>{equippedLook.rarity.toUpperCase()}</small>
            <strong>{equippedLook.name}</strong>
          </div>
          <div className="ls-equipped-chips">
            {activeSlots.map(s => (
              <button
                key={s.id}
                type="button"
                className={`ls-equip-chip ${s.item ? 'is-filled' : ''}`}
                onClick={() => {
                  setTab('store')
                  setSlot(s.id)
                }}
                title={`${s.label}: ${s.item?.name ?? 'Empty'}`}
              >
                {s.item?.swatch && <span style={{ background: s.item.swatch }} />}
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Boutique Store & Collection */}
      <div className="ls-store-panel">
        <div className="ls-store-head">
          <div className="ls-store-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'store'}
              className={tab === 'store' ? 'is-active' : ''}
              onClick={() => setTab('store')}
            >
              <ShoppingBag size={13} /> Boutique
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'collection'}
              className={tab === 'collection' ? 'is-active' : ''}
              onClick={() => setTab('collection')}
            >
              <Check size={13} /> Closet ({DRESSUP_CATALOG.filter(i => owned.has(i.id)).length}/{DRESSUP_CATALOG.length})
            </button>
          </div>
        </div>

        {tab === 'store' && (
          <div className="ls-slot-pills" role="tablist" aria-label="Dress-up slots">
            {DRESSUP_SLOT_LABELS.map(item => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={slot === item.id}
                className={slot === item.id ? 'is-active' : ''}
                onClick={() => setSlot(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        <div className="ls-store-grid">
          {filteredItems.map(item => {
            const isOwned = owned.has(item.id)
            const isEquipped = store.equipped[`du-${item.slot}`] === item.id
            const canAfford = balance >= item.price
            return (
              <button
                key={item.id}
                type="button"
                className={`ls-item-card ${isEquipped ? 'is-equipped' : ''} ${!isOwned && !canAfford ? 'is-locked' : ''}`}
                onClick={() => handleAction(item)}
              >
                <div className="ls-item-media">
                  {item.image ? (
                    <img src={item.image} alt={item.name} loading="lazy" />
                  ) : (
                    <span
                      className="ls-item-orb"
                      style={{
                        background: `radial-gradient(circle at 30% 30%, #ffffff88, ${item.swatch ?? '#e11d48'} 62%, #18181b66)`,
                      }}
                    />
                  )}
                  <span className={`ls-rarity is-${item.rarity.toLowerCase()}`}>{item.rarity}</span>
                </div>
                <strong>{item.name}</strong>
                {item.tag && <small>{item.tag}</small>}
                <div className="ls-item-foot">
                  {isEquipped ? (
                    <span className="ls-price-pill is-equipped">
                      <Check size={11} /> Wearing
                    </span>
                  ) : isOwned ? (
                    <span className="ls-price-pill is-owned">Equip</span>
                  ) : (
                    <span className={`ls-price-pill tabular ${canAfford ? '' : 'is-short'}`}>
                      {canAfford ? <Coins size={11} /> : <Lock size={11} />} {item.price}
                    </span>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

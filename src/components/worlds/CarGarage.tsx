const MODELS = [
  { name: 'Apex Coupe', body: '#b8292f', accent: '#d9a416' },
  { name: 'GT Touring', body: '#1f2428', accent: '#e2b53b' },
  { name: 'Rally Spec', body: '#8f3f2d', accent: '#f3d284' },
  { name: 'Roadster S', body: '#4b5c42', accent: '#d9a416' },
  { name: 'Concept X', body: '#7c3c4d', accent: '#e8c484' },
]

const PARTS = [
  { label: 'Frame & Chassis', min: 0 },
  { label: 'Wheels & Suspension', min: 20 },
  { label: 'Body Shell', min: 40 },
  { label: 'Glass & Headlights', min: 60 },
  { label: 'Spoiler & Paint Finish', min: 80 },
]

function MiniCarSvg({ body, accent }: { body: string; accent: string }) {
  return (
    <svg width="96" height="44" viewBox="0 0 120 56" aria-hidden="true">
      <path d="M16 36 L24 22 Q34 14 54 14 L78 14 Q92 16 98 26 L110 30 Q114 34 112 38 L14 38 Z" fill={body} />
      <path d="M36 22 L46 17 L74 17 L86 24 Z" fill="#18181b" opacity="0.82" />
      <circle cx="34" cy="40" r="9" fill="#141416" stroke="#d4d4d8" strokeWidth="2" />
      <circle cx="34" cy="40" r="3.5" fill={accent} />
      <circle cx="90" cy="40" r="9" fill="#141416" stroke="#d4d4d8" strokeWidth="2" />
      <circle cx="90" cy="40" r="3.5" fill={accent} />
      <rect x="102" y="29" width="8" height="4" rx="2" fill={accent} />
    </svg>
  )
}

export default function CarGarage({ totalXp }: { totalXp: number }) {
  const completedCars = Math.floor(totalXp / 100)
  const xpInCar = totalXp % 100
  const activeModel = MODELS[completedCars % MODELS.length]
  const unlockedParts = PARTS.filter(part => xpInCar >= part.min).length

  return (
    <div>
      <div className="world-stage-grid">
        <div className="world-canvas-wrap">
          <svg
            className="world-canvas-svg"
            viewBox="0 0 400 185"
            role="img"
            aria-label={`Build bay: ${activeModel.name}, ${unlockedParts} of 5 parts assembled (${xpInCar}% complete)`}
          >
            {/* Clean garage bay background */}
            <rect width="400" height="185" fill="#18181a" />
            <rect y="142" width="400" height="43" fill="#101012" />
            <line x1="0" y1="142" x2="400" y2="142" stroke="#d9a416" strokeWidth="1.5" opacity="0.45" />
            {/* Overhead shop lamps */}
            <rect x="70" y="14" width="76" height="5" rx="2" fill="#e2b53b" opacity="0.85" />
            <rect x="254" y="14" width="76" height="5" rx="2" fill="#e2b53b" opacity="0.85" />
            {/* Subtle bay wall grid */}
            <line x1="200" y1="14" x2="200" y2="142" stroke="#2c2c30" strokeWidth="1" strokeDasharray="4 6" />
            {/* Hydraulic lift platform */}
            <rect x="72" y="135" width="256" height="7" rx="3" fill="#3a3a40" />

            {/* Part 1: Frame & Chassis (always shown at 0+) */}
            <g>
              <rect x="92" y="114" width="216" height="10" rx="4" fill="#52525b" />
              <line x1="128" y1="114" x2="152" y2="92" stroke="#71717a" strokeWidth="3.5" />
              <line x1="264" y1="114" x2="244" y2="92" stroke="#71717a" strokeWidth="3.5" />
            </g>

            {/* Part 3: Body Shell (40+ XP) */}
            {xpInCar >= 40 && (
              <path
                d="M84 114 L100 84 Q126 60 176 60 L236 60 Q272 64 290 88 L318 98 Q328 106 324 118 L82 118 Z"
                fill={xpInCar >= 80 ? activeModel.body : '#52525b'}
                stroke={xpInCar >= 80 ? activeModel.accent : '#a1a1aa'}
                strokeWidth="2"
              />
            )}

            {/* Part 4: Windows & Headlights (60+ XP) */}
            {xpInCar >= 60 && (
              <g>
                <path d="M132 84 L162 68 L228 68 L260 86 Z" fill="#101012" opacity="0.88" stroke="#a1a1aa" strokeWidth="1.2" />
                <rect x="300" y="96" width="18" height="7" rx="3" fill="#facc15" />
                <polygon
                  className="car-headlight-beam"
                  points="318,96 392,84 392,124 318,103"
                  fill="#facc15"
                  opacity="0.28"
                />
              </g>
            )}

            {/* Part 5: Spoiler & Paint Racing Stripe (80+ XP) */}
            {xpInCar >= 80 && (
              <g>
                <rect x="78" y="82" width="10" height="16" fill={activeModel.accent} />
                <rect x="66" y="76" width="28" height="6" rx="2" fill={activeModel.body} stroke={activeModel.accent} strokeWidth="1.2" />
                <rect x="108" y="102" width="188" height="4" rx="2" fill={activeModel.accent} opacity="0.9" />
              </g>
            )}

            {/* Part 2: Wheels & Suspension (20+ XP) */}
            {xpInCar >= 20 && (
              <g>
                <circle cx="134" cy="122" r="20" fill="#141416" stroke="#d4d4d8" strokeWidth="4" />
                <circle cx="134" cy="122" r="8" fill={xpInCar >= 80 ? activeModel.accent : '#71717a'} />
                <circle cx="268" cy="122" r="20" fill="#141416" stroke="#d4d4d8" strokeWidth="4" />
                <circle cx="268" cy="122" r="8" fill={xpInCar >= 80 ? activeModel.accent : '#71717a'} />
              </g>
            )}

            {/* Bay number badge */}
            <rect x="16" y="18" width="94" height="24" rx="8" fill="#27272c" />
            <text x="63" y="34" textAnchor="middle" fontSize="11" fontWeight="700" fill="#f4f1ec">
              BAY #{completedCars + 1} · {xpInCar}%
            </text>
          </svg>
        </div>

        <div className="world-info-col">
          <span className="section-kicker">CAR GARAGE · ACTIVE BUILD</span>
          <h3>{activeModel.name}</h3>
          <p>
            Every 20 XP snaps a new part into place. At 100 XP, this car parks permanently in your garage storage and the next build starts.
          </p>
          <div className="world-pill-row">
            <span className="world-stat-pill">Stored cars: {completedCars}</span>
            <span className="world-stat-pill">{xpInCar} / 100 XP this car</span>
          </div>
          <div className="world-checklist" aria-label="Car assembly progress">
            {PARTS.map(part => (
              <div key={part.label} className={`world-step ${xpInCar >= part.min ? 'is-unlocked' : ''}`}>
                <span className="world-step-dot" aria-hidden="true" />
                <span>{part.label}</span>
                <small>{part.min} XP</small>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="garage-storage">
        <div className="garage-storage-head">
          <strong>Garage Storage</strong>
          <span>{completedCars} {completedCars === 1 ? 'car' : 'cars'} parked</span>
        </div>
        {completedCars === 0 ? (
          <div className="garage-bay-empty">
            Complete your first 100 XP to park <strong>{MODELS[0].name}</strong> in Bay 1.
          </div>
        ) : (
          <div className="garage-bays">
            {Array.from({ length: completedCars }, (_, idx) => {
              const model = MODELS[idx % MODELS.length]
              return (
                <article className="garage-bay-card" key={`bay-${idx}`}>
                  <MiniCarSvg body={model.body} accent={model.accent} />
                  <strong>{model.name}</strong>
                  <small>Bay #{idx + 1} · Built</small>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

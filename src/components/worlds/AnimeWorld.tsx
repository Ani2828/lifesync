const STAGES = [
  { min: 0, title: 'Rooftop Dawn', detail: 'Your traveler begins the journey on a quiet city rooftop.' },
  { min: 50, title: 'Courtyard Training', detail: 'Lanterns light the path as your scarf and focus awaken.' },
  { min: 150, title: 'Hillside Shrine', detail: 'A torii gate and blossom branch unlock beside the path.' },
  { min: 300, title: 'Lantern Town', detail: 'Warm evening rooftops glow below with crescent moonlight.' },
  { min: 500, title: 'Sky Sanctuary', detail: 'Floating island crest, full blossoms, and radiant aura.' },
]

export default function AnimeWorld({ totalXp }: { totalXp: number }) {
  const stageIndex = STAGES.reduce((acc, s, i) => (totalXp >= s.min ? i : acc), 0)
  const stage = STAGES[stageIndex]
  const nextStage = STAGES[stageIndex + 1]
  const level = Math.floor(totalXp / 100) + 1

  return (
    <div className="world-stage-grid">
      <div className="world-canvas-wrap">
        <svg className="world-canvas-svg" viewBox="0 0 400 190" role="img" aria-label={`Anime World stage ${stageIndex + 1}: ${stage.title}`}>
          <defs>
            <linearGradient id="aw-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={stageIndex >= 3 ? '#18141c' : '#262129'} />
              <stop offset="100%" stopColor={stageIndex >= 4 ? '#3b242a' : '#3a2d2f'} />
            </linearGradient>
          </defs>

          {/* Sky */}
          <rect width="400" height="190" fill="url(#aw-sky)" />

          {/* Moon / Sun */}
          <circle cx="322" cy="44" r={stageIndex >= 3 ? 22 : 18} fill="#f0cf6e" opacity="0.92" />
          {stageIndex >= 3 && <circle cx="330" cy="40" r="18" fill="#18141c" />}

          {/* Stage 5 floating island crest */}
          {stageIndex >= 4 && (
            <g opacity="0.9">
              <path d="M40 58 Q88 46 126 60 L108 78 L58 76 Z" fill="#2d262c" />
              <circle cx="80" cy="52" r="2.5" fill="#f0cf6e" />
              <circle cx="102" cy="46" r="2" fill="#f0cf6e" />
            </g>
          )}

          {/* Distant hills & Stage 4 lantern town skyline */}
          <path d="M0 132 Q95 96 200 124 T400 116 L400 190 L0 190 Z" fill="#1a161b" />
          {stageIndex >= 3 && (
            <g fill="#f0cf6e" opacity="0.8">
              <rect x="44" y="132" width="12" height="18" fill="#110f12" />
              <rect x="48" y="137" width="4" height="5" />
              <rect x="278" y="128" width="18" height="24" fill="#110f12" />
              <rect x="282" y="134" width="4" height="4" />
              <rect x="288" y="134" width="4" height="4" />
              <rect x="312" y="122" width="22" height="28" fill="#110f12" />
              <rect x="317" y="129" width="4" height="5" />
              <rect x="325" y="129" width="4" height="5" />
            </g>
          )}

          {/* Stage 3 torii gate */}
          {stageIndex >= 2 && (
            <g transform="translate(245 92)">
              <rect x="8" y="16" width="6" height="44" fill="#b8292f" />
              <rect x="46" y="16" width="6" height="44" fill="#b8292f" />
              <rect x="0" y="8" width="60" height="7" rx="2" fill="#c93b3f" />
              <rect x="4" y="20" width="52" height="5" rx="1" fill="#941f25" />
            </g>
          )}

          {/* Ground terrace / rooftop */}
          <path d="M0 148 L400 148 L400 190 L0 190 Z" fill="#121113" />
          <path d="M0 148 L400 148" stroke="#d9a416" strokeWidth="1.5" opacity="0.45" />

          {/* Stage 2 glowing lanterns */}
          {stageIndex >= 1 && (
            <g>
              <line x1="92" y1="148" x2="92" y2="112" stroke="#524a48" strokeWidth="2.5" />
              <circle cx="92" cy="112" r="7" fill="#e2b53b" />
              <circle cx="92" cy="112" r="14" fill="#e2b53b" opacity="0.2" />
              <line x1="348" y1="148" x2="348" y2="116" stroke="#524a48" strokeWidth="2.5" />
              <circle cx="348" cy="116" r="6.5" fill="#e2b53b" />
              <circle cx="348" cy="116" r="13" fill="#e2b53b" opacity="0.18" />
            </g>
          )}

          {/* Stage 3+ blossom branch & drifting petals */}
          {stageIndex >= 2 && (
            <g>
              <path d="M0 44 Q55 34 102 64" stroke="#4a3938" strokeWidth="4" fill="none" strokeLinecap="round" />
              <circle cx="28" cy="36" r="9" fill="#d97b84" opacity="0.88" />
              <circle cx="52" cy="40" r="11" fill="#e39ba2" opacity="0.85" />
              <circle cx="76" cy="50" r="8" fill="#d97b84" opacity="0.9" />
              <circle cx="98" cy="60" r="7" fill="#f0c0c4" opacity="0.86" />
              <circle className="anime-petal" cx="92" cy="74" r="3" fill="#f0c0c4" />
              <circle className="anime-petal p2" cx="144" cy="62" r="2.6" fill="#e39ba2" />
              <circle className="anime-petal p3" cx="212" cy="76" r="2.8" fill="#f0c0c4" />
            </g>
          )}

          {/* Aura ring unlocked from Stage 2+ */}
          {stageIndex >= 1 && (
            <circle
              cx="190"
              cy="118"
              r={26 + stageIndex * 7}
              fill="none"
              stroke={stageIndex >= 4 ? '#e2b53b' : '#c93b3f'}
              strokeWidth={stageIndex >= 4 ? 2.2 : 1.5}
              strokeDasharray="6 6"
              opacity={0.42 + stageIndex * 0.09}
            />
          )}

          {/* Original stylized traveler character growing taller & more equipped with XP */}
          <g transform={`translate(0 ${-stageIndex * 2})`}>
            {/* Flowing crimson scarf */}
            <path
              className="anime-scarf"
              d="M184 104 Q162 108 148 118 Q166 116 184 111 Z"
              fill="#c93b3f"
            />
            {/* Cape/coat grows at Stage 3+ */}
            {stageIndex >= 2 && (
              <path d="M178 106 L168 142 L212 142 L202 106 Z" fill="#2b2429" stroke="#c93b3f" strokeWidth="1" />
            )}
            {/* Legs */}
            <rect x="182" y="132" width="6" height="18" rx="2" fill="#e8e2da" />
            <rect x="193" y="132" width="6" height="18" rx="2" fill="#e8e2da" />
            {/* Torso */}
            <rect x="179" y="106" width="22" height="28" rx="6" fill="#1f1c20" stroke="#e2b53b" strokeWidth="1.2" />
            {/* Backpack */}
            <rect x="172" y="109" width="8" height="18" rx="3" fill="#5e4b3c" />
            {/* Head & stylized hair silhouette */}
            <circle cx="190" cy="94" r="11" fill="#f4dfd0" />
            <path d="M178 93 Q180 80 192 80 Q204 82 203 95 Q196 88 190 89 Q183 89 178 93 Z" fill="#1c191c" />
            {/* Stage 5 golden crest */}
            {stageIndex >= 4 && (
              <path d="M184 74 L190 66 L196 74 L190 71 Z" fill="#e2b53b" />
            )}
          </g>
        </svg>
      </div>

      <div className="world-info-col">
        <span className="section-kicker">ANIME WORLD · STAGE {stageIndex + 1} OF {STAGES.length}</span>
        <h3>{stage.title}</h3>
        <p>{stage.detail}</p>
        <div className="world-pill-row">
          <span className="world-stat-pill">Level {level}</span>
          <span className="world-stat-pill">{totalXp} XP</span>
          {nextStage && (
            <span className="world-stat-pill">{nextStage.min - totalXp} XP to {nextStage.title}</span>
          )}
        </div>
        <div className="world-checklist" aria-label="Anime World evolution milestones">
          {STAGES.map((item, idx) => (
            <div key={item.title} className={`world-step ${idx <= stageIndex ? 'is-unlocked' : ''}`}>
              <span className="world-step-dot" aria-hidden="true" />
              <span>{item.title}</span>
              <small>{item.min} XP</small>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

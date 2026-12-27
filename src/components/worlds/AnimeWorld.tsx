const STAGES = [
  { min: 0, title: 'Rooftop Dawn', detail: 'Your traveler begins on a quiet city rooftop as soft clouds drift by.' },
  { min: 150, title: 'Lantern Courtyard', detail: 'Warm lanterns sway in the wind and spirit fireflies awaken around you.' },
  { min: 350, title: 'Hillside Shrine', detail: 'A crimson torii gate and blooming sakura branch unlock along the path.' },
  { min: 650, title: 'Moonlit Town', detail: 'Evening rooftops glow beneath crescent moonlight and drifting mist.' },
  { min: 1000, title: 'Sky Sanctuary', detail: 'Floating island crest, full sakura shower, and radiant golden aura.' },
]

const STARS = [
  { cx: 48, cy: 26, r: 1.3, d: '0s' },
  { cx: 112, cy: 18, r: 1, d: '0.8s' },
  { cx: 174, cy: 32, r: 1.4, d: '1.6s' },
  { cx: 238, cy: 20, r: 1.1, d: '0.4s' },
  { cx: 288, cy: 48, r: 1.2, d: '2.1s' },
  { cx: 364, cy: 28, r: 1.5, d: '1.2s' },
  { cx: 416, cy: 52, r: 1, d: '2.6s' },
  { cx: 492, cy: 24, r: 1.3, d: '0.9s' },
  { cx: 528, cy: 64, r: 1.1, d: '1.8s' },
  { cx: 74, cy: 62, r: 0.9, d: '2.4s' },
  { cx: 326, cy: 22, r: 1, d: '1.4s' },
]

export default function AnimeWorld({ totalXp }: { totalXp: number }) {
  const stageIndex = STAGES.reduce((acc, s, i) => (totalXp >= s.min ? i : acc), 0)
  const stage = STAGES[stageIndex]
  const nextStage = STAGES[stageIndex + 1]
  const level = Math.floor(totalXp / 100) + 1

  return (
    <div className="world-stage-grid">
      <div className="world-canvas-wrap">
        <svg
          className="world-canvas-svg"
          viewBox="0 0 560 264"
          role="img"
          aria-label={`Anime World stage ${stageIndex + 1}: ${stage.title}`}
        >
          <defs>
            <linearGradient id="aw-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={stageIndex >= 3 ? '#10101d' : '#1d1a2b'} />
              <stop offset="52%" stopColor={stageIndex >= 4 ? '#352236' : '#312332'} />
              <stop offset="100%" stopColor={stageIndex >= 3 ? '#4c2c34' : '#573636'} />
            </linearGradient>
            <radialGradient id="aw-moon-halo" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0%" stopColor="#fde6a8" stopOpacity="0.48" />
              <stop offset="55%" stopColor="#f0cf6e" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#f0cf6e" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="aw-lantern-glow" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0%" stopColor="#ffd77a" stopOpacity="0.56" />
              <stop offset="100%" stopColor="#e2a83b" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="aw-mist" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#f4e6dc" stopOpacity="0" />
              <stop offset="50%" stopColor="#f4e6dc" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#f4e6dc" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="aw-water" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1b1824" />
              <stop offset="100%" stopColor="#0f0d13" />
            </linearGradient>
          </defs>

          {/* Deep living sky */}
          <rect width="560" height="264" fill="url(#aw-sky)" />

          {/* Twinkling starfield */}
          {STARS.map((star, idx) => (
            <circle
              key={idx}
              className="aw-star"
              cx={star.cx}
              cy={star.cy}
              r={star.r}
              fill="#fff5dc"
              style={{ animationDelay: star.d }}
            />
          ))}

          {/* Moon / Sun with breathing atmospheric halo */}
          <circle cx="442" cy="64" r="68" fill="url(#aw-moon-halo)" className="aw-halo-pulse" />
          <circle cx="442" cy="64" r={stageIndex >= 3 ? 28 : 24} fill="#f7dfa0" opacity="0.96" />
          {stageIndex >= 3 && <circle cx="452" cy="58" r="24" fill="#131222" />}

          {/* Drifting layered clouds */}
          <g className="aw-cloud-drift" opacity="0.6">
            <ellipse cx="140" cy="76" rx="74" ry="12" fill="url(#aw-mist)" />
            <ellipse cx="360" cy="108" rx="92" ry="14" fill="url(#aw-mist)" />
          </g>
          <g className="aw-cloud-drift slow" opacity="0.55">
            <ellipse cx="260" cy="150" rx="135" ry="16" fill="url(#aw-mist)" />
          </g>

          {/* Stage 5 Floating Sanctuary Island */}
          {stageIndex >= 4 && (
            <g className="aw-island-float">
              <path d="M56 84 Q124 62 182 86 L154 114 L92 110 Z" fill="#231c29" stroke="#e6c56e" strokeWidth="0.9" opacity="0.95" />
              <rect x="108" y="64" width="6" height="20" fill="#c93b3f" />
              <rect x="128" y="64" width="6" height="20" fill="#c93b3f" />
              <rect x="100" y="60" width="42" height="5" rx="2" fill="#e6c56e" />
              <circle cx="94" cy="76" r="2.2" fill="#f0cf6e" />
              <circle cx="150" cy="74" r="2.4" fill="#f0cf6e" />
            </g>
          )}

          {/* Far mountain range silhouette */}
          <path d="M0 176 Q110 112 224 156 Q348 104 468 150 Q520 132 560 154 L560 264 L0 264 Z" fill="#171320" opacity="0.88" />
          {/* Mid hills */}
          <path d="M0 188 Q145 144 282 178 T560 166 L560 264 L0 264 Z" fill="#121018" />

          {/* Stage 4+ Moonlit Town skyline with softly glowing windows */}
          {stageIndex >= 3 && (
            <g>
              <rect x="52" y="168" width="24" height="36" fill="#0d0b12" />
              <rect x="58" y="176" width="5" height="6" fill="#f5d487" opacity="0.85" />
              <rect x="66" y="176" width="5" height="6" fill="#f5d487" opacity="0.5" />
              <rect x="404" y="162" width="28" height="42" fill="#0d0b12" />
              <rect x="411" y="171" width="5" height="6" fill="#f5d487" opacity="0.85" />
              <rect x="420" y="171" width="5" height="6" fill="#f5d487" opacity="0.7" />
              <rect x="442" y="152" width="32" height="52" fill="#0d0b12" />
              <rect x="450" y="162" width="6" height="7" fill="#f5d487" opacity="0.8" />
              <rect x="460" y="162" width="6" height="7" fill="#f5d487" opacity="0.45" />
              <rect x="450" y="176" width="6" height="7" fill="#f5d487" opacity="0.65" />
            </g>
          )}

          {/* Stage 3+ Hillside Crimson Torii Gate */}
          {stageIndex >= 2 && (
            <g transform="translate(338 118)">
              <rect x="12" y="22" width="8" height="66" fill="#b8292f" />
              <rect x="68" y="22" width="8" height="66" fill="#b8292f" />
              <path d="M-4 14 Q44 4 92 14 L88 23 Q44 15 0 23 Z" fill="#c93b3f" />
              <rect x="4" y="29" width="80" height="6" rx="2" fill="#8f1e24" />
              <rect x="40" y="18" width="8" height="12" rx="1" fill="#181214" stroke="#e6c56e" strokeWidth="1" />
            </g>
          )}

          {/* Terrace ground & shimmering reflective edge */}
          <rect y="204" width="560" height="60" fill="url(#aw-water)" />
          <line x1="0" y1="204" x2="560" y2="204" stroke="#d9a416" strokeWidth="1.4" opacity="0.5" />
          {/* Moon reflection ripples on water/stone */}
          <g className="aw-ripple" fill="#f5d487" opacity="0.2">
            <ellipse cx="442" cy="220" rx="34" ry="2.4" />
            <ellipse cx="442" cy="232" rx="24" ry="1.8" />
            <ellipse cx="442" cy="244" rx="14" ry="1.4" />
          </g>

          {/* Stage 2+ Swinging Glowing Paper Lanterns */}
          {stageIndex >= 1 && (
            <g>
              <line x1="128" y1="204" x2="128" y2="146" stroke="#5a504e" strokeWidth="3" />
              <line x1="128" y1="146" x2="144" y2="146" stroke="#5a504e" strokeWidth="2.5" />
              <g className="aw-lantern-sway" style={{ transformOrigin: '144px 146px' }}>
                <circle cx="144" cy="158" r="24" fill="url(#aw-lantern-glow)" />
                <line x1="144" y1="146" x2="144" y2="151" stroke="#332c2b" strokeWidth="1.5" />
                <rect x="137" y="151" width="14" height="16" rx="6" fill="#f0c869" stroke="#996420" strokeWidth="1" />
              </g>
              <line x1="488" y1="204" x2="488" y2="150" stroke="#5a504e" strokeWidth="3" />
              <line x1="488" y1="150" x2="472" y2="150" stroke="#5a504e" strokeWidth="2.5" />
              <g className="aw-lantern-sway alt" style={{ transformOrigin: '472px 150px' }}>
                <circle cx="472" cy="162" r="22" fill="url(#aw-lantern-glow)" />
                <line x1="472" y1="150" x2="472" y2="155" stroke="#332c2b" strokeWidth="1.5" />
                <rect x="466" y="155" width="12" height="15" rx="5" fill="#f0c869" stroke="#996420" strokeWidth="1" />
              </g>
            </g>
          )}

          {/* Stage 3+ Swaying Sakura Branch & Floating Petals */}
          {stageIndex >= 2 && (
            <g className="aw-branch-sway" style={{ transformOrigin: '0px 58px' }}>
              <path d="M-8 60 Q72 46 148 86" stroke="#3e2d2d" strokeWidth="5.5" fill="none" strokeLinecap="round" />
              <path d="M74 58 Q104 34 134 38" stroke="#3e2d2d" strokeWidth="3" fill="none" strokeLinecap="round" />
              <circle cx="38" cy="48" r="14" fill="#d97b84" opacity="0.9" />
              <circle cx="72" cy="52" r="16" fill="#e5a0a7" opacity="0.88" />
              <circle cx="106" cy="40" r="12" fill="#d97b84" opacity="0.92" />
              <circle cx="116" cy="68" r="13" fill="#f2c4c8" opacity="0.88" />
              <circle cx="144" cy="82" r="11" fill="#e5a0a7" opacity="0.9" />
            </g>
          )}
          {stageIndex >= 2 && (
            <g aria-hidden="true">
              <ellipse className="anime-petal" cx="122" cy="96" rx="4.5" ry="2.2" fill="#f3c2c7" />
              <ellipse className="anime-petal p2" cx="204" cy="76" rx="4" ry="2" fill="#e69ca4" />
              <ellipse className="anime-petal p3" cx="288" cy="108" rx="4.8" ry="2.3" fill="#f6d2d6" />
              <ellipse className="anime-petal p4" cx="372" cy="86" rx="3.8" ry="1.9" fill="#e69ca4" />
            </g>
          )}

          {/* Breathing golden/crimson Aura Ring from Stage 2+ */}
          {stageIndex >= 1 && (
            <circle
              className="aw-aura-ring"
              cx="266"
              cy="160"
              r={36 + stageIndex * 9}
              fill="none"
              stroke={stageIndex >= 4 ? '#e6c56e' : '#c93b3f'}
              strokeWidth={stageIndex >= 4 ? 2.4 : 1.7}
              strokeDasharray="7 7"
              opacity={0.46 + stageIndex * 0.08}
            />
          )}

          {/* Floating golden fireflies / embers */}
          <g fill="#fde08d" aria-hidden="true">
            <circle className="aw-firefly" cx="196" cy="176" r="2.2" />
            <circle className="aw-firefly f2" cx="316" cy="166" r="1.8" />
            <circle className="aw-firefly f3" cx="232" cy="136" r="1.5" />
            <circle className="aw-firefly f4" cx="348" cy="186" r="2" />
          </g>

          {/* Original stylized traveler evolving with XP */}
          <g transform={`translate(266 ${206 - stageIndex * 2}) scale(${1.05 + stageIndex * 0.04})`}>
            {/* Ground shadow */}
            <ellipse cx="0" cy="0" rx="22" ry="4" fill="#000" opacity="0.55" />
            {/* Billowing crimson scarf */}
            <path
              className="anime-scarf"
              d="M-6 -56 Q-34 -50 -52 -36 Q-28 -38 -6 -46 Z"
              fill="#c93b3f"
            />
            <path
              className="anime-scarf alt"
              d="M-4 -54 Q-26 -42 -42 -26 Q-22 -30 -4 -44 Z"
              fill="#9e1f25"
            />
            {/* Cape/coat unlocked Stage 3+ */}
            {stageIndex >= 2 && (
              <path
                className="aw-cape-sway"
                d="M-12 -52 L-24 -6 L22 -6 L12 -52 Z"
                fill="#221b26"
                stroke="#c93b3f"
                strokeWidth="1.2"
              />
            )}
            {/* Boots / legs */}
            <rect x="-8" y="-22" width="6.5" height="22" rx="2.5" fill="#e8e1d9" />
            <rect x="2" y="-22" width="6.5" height="22" rx="2.5" fill="#e8e1d9" />
            {/* Armored/tailored jacket torso */}
            <rect x="-12" y="-54" width="24" height="34" rx="6" fill="#1c1820" stroke="#e6c56e" strokeWidth="1.3" />
            {/* Traveler backpack */}
            <rect x="-19" y="-50" width="8" height="22" rx="3" fill="#5e493b" />
            {/* Head & windswept hair */}
            <circle cx="0" cy="-68" r="12" fill="#f5dfd0" />
            <path d="M-13 -69 Q-11 -84 2 -84 Q15 -82 14 -67 Q6 -75 0 -73 Q-8 -73 -13 -69 Z" fill="#19161c" />
            {/* Stage 5 golden crown crest */}
            {stageIndex >= 4 && (
              <path d="M-7 -90 L0 -100 L7 -90 L0 -94 Z" fill="#e6c56e" />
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

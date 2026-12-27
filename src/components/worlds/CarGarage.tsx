import { useState } from 'react'
import { Gauge, Lightbulb, Sparkles, Wrench } from 'lucide-react'

const XP_PER_CAR = 1000

type CarModel = {
  id: string
  name: string
  series: string
  bodyTop: string
  bodyMid: string
  bodyLow: string
  accent: string
  caliper: string
  glassTint: string
}

const MODELS: CarModel[] = [
  {
    id: 'apex-gtr',
    name: 'Apex GT-R Coupe',
    series: 'Track Edition',
    bodyTop: '#e04f54',
    bodyMid: '#a61f26',
    bodyLow: '#540d11',
    accent: '#e6b84c',
    caliper: '#f5b82e',
    glassTint: '#25313d',
  },
  {
    id: 'obsidian-v12',
    name: 'Obsidian V12 Touring',
    series: 'Midnight Spec',
    bodyTop: '#4a4e57',
    bodyMid: '#1f2228',
    bodyLow: '#0d0e11',
    accent: '#e6c56e',
    caliper: '#d9363e',
    glassTint: '#1f2a33',
  },
  {
    id: 'terra-rs',
    name: 'Terra RS Stradale',
    series: 'Mountain Spec',
    bodyTop: '#d47c55',
    bodyMid: '#984226',
    bodyLow: '#471c0e',
    accent: '#f0d8a8',
    caliper: '#f0b429',
    glassTint: '#283038',
  },
  {
    id: 'verde-spyder',
    name: 'Verde GT Spyder',
    series: 'Endurance Spec',
    bodyTop: '#768f63',
    bodyMid: '#455739',
    bodyLow: '#202b1a',
    accent: '#e6c56e',
    caliper: '#d9a416',
    glassTint: '#202c28',
  },
  {
    id: 'rouge-hyper',
    name: 'Rouge Hyper-X',
    series: 'Flagship Concept',
    bodyTop: '#c46c80',
    bodyMid: '#823447',
    bodyLow: '#3d1620',
    accent: '#f0d4b0',
    caliper: '#facc15',
    glassTint: '#2b2430',
  },
]

const STAGES = [
  { label: 'Carbon Monocoque Chassis', min: 0, note: 'Foundation & roll frame' },
  { label: 'Forged Wheels & Brembo Brakes', min: 125, note: 'Concave rims & calipers' },
  { label: 'Twin-Turbo Engine & Exhaust', min: 250, note: 'V8 bay & titanium tips' },
  { label: 'Sculpted Widebody Shell', min: 375, note: 'Aerodynamic panels & intakes' },
  { label: 'Cabin Glass & Aero Mirrors', min: 500, note: 'Tinted greenhouse & cockpit' },
  { label: 'Matrix LED Headlights & Tailbar', min: 625, note: 'Volumetric road lighting' },
  { label: 'Carbon Rear Wing & Diffuser', min: 750, note: 'Track downforce kit' },
  { label: 'Metallic Paint & Ceramic Coat', min: 875, note: 'Showroom specular gloss' },
]

/** Detailed multi-spoke concave forged alloy wheel with slotted brake rotor & painted caliper. */
function DetailedWheel({
  cx,
  cy,
  r,
  caliper,
  accent,
  spinning,
}: {
  cx: number
  cy: number
  r: number
  caliper: string
  accent: string
  spinning: boolean
}) {
  const rimR = r * 0.72
  const spokes = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324]
  return (
    <g transform={`translate(${cx} ${cy})`}>
      {/* Ground tire contact shadow */}
      <ellipse cx="0" cy={r - 1} rx={r * 1.15} ry="3.5" fill="#000" opacity="0.65" />
      {/* Michelin-style low-profile tire */}
      <circle r={r} fill="url(#cg-tire)" stroke="#08080a" strokeWidth="1.5" />
      <circle r={r - 3} fill="none" stroke="#2f3238" strokeWidth="1.2" opacity="0.7" />
      {/* Slotted brake rotor (stationary behind spokes) */}
      <circle r={rimR * 0.84} fill="#5e6470" stroke="#363a42" strokeWidth="1.2" />
      <circle r={rimR * 0.68} fill="none" stroke="#2c3038" strokeWidth="1" strokeDasharray="3 3" />
      {/* Painted Brembo brake caliper */}
      <path
        d={`M ${-rimR * 0.56} ${-rimR * 0.36} A ${rimR * 0.7} ${rimR * 0.7} 0 0 1 ${-rimR * 0.12} ${-rimR * 0.76} L ${-rimR * 0.04} ${-rimR * 0.52} A ${rimR * 0.48} ${rimR * 0.48} 0 0 0 ${-rimR * 0.36} ${-rimR * 0.24} Z`}
        fill={caliper}
        stroke="#111"
        strokeWidth="0.8"
      />
      {/* Rotating forged alloy rim */}
      <g className={spinning ? 'cg-wheel-spin' : undefined}>
        <circle r={rimR} fill="none" stroke="#c8ced6" strokeWidth="2.4" />
        <circle r={rimR - 1.8} fill="none" stroke="#454a54" strokeWidth="1.2" />
        {spokes.map(angle => (
          <line
            key={angle}
            x1="0"
            y1="0"
            x2="0"
            y2={-(rimR - 1)}
            stroke={angle % 72 === 0 ? '#e4e8ee' : '#9ca3af'}
            strokeWidth={angle % 72 === 0 ? '2.4' : '1.4'}
            strokeLinecap="round"
            transform={`rotate(${angle})`}
          />
        ))}
        {/* Center lock nut */}
        <circle r={rimR * 0.24} fill="#1e2024" stroke={accent} strokeWidth="1.8" />
        <circle r={rimR * 0.09} fill={accent} />
      </g>
    </g>
  )
}

function MiniShowroomCar({ model }: { model: CarModel }) {
  const gradId = `mini-${model.id}`
  return (
    <svg width="128" height="58" viewBox="0 0 180 82" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={model.bodyTop} />
          <stop offset="55%" stopColor={model.bodyMid} />
          <stop offset="100%" stopColor={model.bodyLow} />
        </linearGradient>
      </defs>
      {/* Floor reflection */}
      <ellipse cx="92" cy="67" rx="68" ry="6" fill="#000" opacity="0.45" />
      <ellipse cx="92" cy="66" rx="52" ry="3" fill={model.bodyMid} opacity="0.25" />
      {/* Rear GT wing */}
      <path d="M22 36 L26 28 L42 29 L38 38 Z" fill="#181a1f" stroke={model.accent} strokeWidth="0.8" />
      <rect x="17" y="25" width="22" height="3.5" rx="1.5" fill="#181a1f" />
      {/* Body */}
      <path
        d="M22 52 C21 43 26 37 39 35 L58 32 C68 23 82 18 106 18 C122 18 134 25 144 34 L162 39 C168 41 170 48 166 55 L154 57 L26 57 Z"
        fill={`url(#${gradId})`}
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="0.8"
      />
      {/* Specular shoulder highlight */}
      <path d="M40 37 C72 34 118 35 152 40" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" fill="none" />
      {/* Glass greenhouse */}
      <path d="M62 32 C72 24 85 20 105 20 C118 20 128 25 137 33 Z" fill="#141b24" stroke="rgba(255,255,255,0.28)" strokeWidth="0.7" />
      {/* Headlight + taillight */}
      <path d="M150 40 L163 42 L159 45 L149 43 Z" fill="#fff6cc" />
      <rect x="23" y="42" width="12" height="2.8" rx="1.4" fill="#ff3b3b" />
      {/* Wheels */}
      <circle cx="54" cy="56" r="12" fill="#111215" stroke="#c8ced6" strokeWidth="2" />
      <circle cx="54" cy="56" r="4" fill={model.accent} />
      <circle cx="136" cy="56" r="12" fill="#111215" stroke="#c8ced6" strokeWidth="2" />
      <circle cx="136" cy="56" r="4" fill={model.accent} />
    </svg>
  )
}

export default function CarGarage({ totalXp }: { totalXp: number }) {
  const [lightsOn, setLightsOn] = useState(true)
  const [dynoTest, setDynoTest] = useState(false)

  const completedCars = Math.floor(totalXp / XP_PER_CAR)
  const xpInCar = totalXp % XP_PER_CAR
  const pct = Math.min(100, Math.round((xpInCar / XP_PER_CAR) * 100))
  const activeModel = MODELS[completedCars % MODELS.length]
  const unlockedStages = STAGES.filter(s => xpInCar >= s.min).length
  const nextStage = STAGES.find(s => xpInCar < s.min)
  const xpRemaining = XP_PER_CAR - xpInCar
  const tasksLeft = Math.ceil(xpRemaining / 10)
  const habitsLeft = Math.ceil(xpRemaining / 15)

  const hasWheels = xpInCar >= 125
  const hasEngine = xpInCar >= 250
  const hasBody = xpInCar >= 375
  const hasGlass = xpInCar >= 500
  const hasLights = xpInCar >= 625
  const hasAero = xpInCar >= 750
  const hasPaint = xpInCar >= 875

  const showLights = hasLights && lightsOn
  const wheelsSpinning = hasWheels && (dynoTest || hasPaint)
  const engineActive = hasEngine && (dynoTest || hasLights)

  // Where active assembly sparks pulse on the current unfinished section
  const sparkPos = !hasWheels
    ? { x: 170, y: 178 }
    : !hasEngine
      ? { x: 248, y: 138 }
      : !hasBody
        ? { x: 310, y: 122 }
        : !hasGlass
          ? { x: 280, y: 100 }
          : !hasLights
            ? { x: 446, y: 142 }
            : !hasAero
              ? { x: 102, y: 100 }
              : { x: 356, y: 136 }

  return (
    <div className="cg-root">
      <div className="world-stage-grid cg-stage-grid">
        <div className="world-canvas-wrap cg-canvas-frame">
          <svg
            className="world-canvas-svg"
            viewBox="0 0 560 264"
            role="img"
            aria-label={`Luxury garage bay ${completedCars + 1}: ${activeModel.name}, ${unlockedStages} of ${STAGES.length} stages built (${pct}% complete, ${xpInCar} of ${XP_PER_CAR} XP)`}
          >
            <defs>
              {/* Deep architectural showroom backdrop */}
              <linearGradient id="cg-wall" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#121316" />
                <stop offset="68%" stopColor="#1c1e24" />
                <stop offset="100%" stopColor="#14151a" />
              </linearGradient>
              <linearGradient id="cg-floor" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1b1d22" />
                <stop offset="40%" stopColor="#121317" />
                <stop offset="100%" stopColor="#090a0c" />
              </linearGradient>
              {/* Overhead studio softbox volumetric beam */}
              <linearGradient id="cg-softbox" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fff3d4" stopOpacity="0.22" />
                <stop offset="65%" stopColor="#f7e5be" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#fff3d4" stopOpacity="0" />
              </linearGradient>
              {/* Volumetric headlight cone */}
              <linearGradient id="cg-beam" x1="0" y1="0.5" x2="1" y2="0.5">
                <stop offset="0%" stopColor="#fff7d6" stopOpacity="0.62" />
                <stop offset="45%" stopColor="#ffe8a3" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#ffe8a3" stopOpacity="0" />
              </linearGradient>
              {/* Rear LED taillight glow */}
              <radialGradient id="cg-tailglow" cx="0.5" cy="0.5" r="0.5">
                <stop offset="0%" stopColor="#ff3b3b" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#ff3b3b" stopOpacity="0" />
              </radialGradient>
              {/* Tire rubber gradient */}
              <radialGradient id="cg-tire" cx="0.45" cy="0.35" r="0.65">
                <stop offset="0%" stopColor="#2c2e34" />
                <stop offset="70%" stopColor="#15161a" />
                <stop offset="100%" stopColor="#08080a" />
              </radialGradient>
              {/* Car metallic lacquer paint (primer before 875 XP) */}
              <linearGradient id="cg-paint" x1="0" y1="0" x2="0.1" y2="1">
                <stop offset="0%" stopColor={hasPaint ? activeModel.bodyTop : '#6c727e'} />
                <stop offset="38%" stopColor={hasPaint ? activeModel.bodyMid : '#4a4f59'} />
                <stop offset="78%" stopColor={hasPaint ? activeModel.bodyLow : '#2e3239'} />
                <stop offset="100%" stopColor={hasPaint ? '#120b0d' : '#1e2026'} />
              </linearGradient>
              {/* Tinted cockpit glass */}
              <linearGradient id="cg-glass" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#6c8094" stopOpacity="0.82" />
                <stop offset="36%" stopColor={activeModel.glassTint} stopOpacity="0.92" />
                <stop offset="100%" stopColor="#0c0f14" stopOpacity="0.98" />
              </linearGradient>
              {/* Sweeping clearcoat studio sheen */}
              <linearGradient id="cg-sheen" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#fff" stopOpacity="0" />
                <stop offset="46%" stopColor="#fff" stopOpacity="0.46" />
                <stop offset="56%" stopColor="#fff" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#fff" stopOpacity="0" />
              </linearGradient>
              {/* Clip path matching the car silhouette for sheen sweep */}
              <clipPath id="cg-body-clip">
                <path d="M98 164 C94 148 106 130 132 126 L176 121 C204 94 242 82 298 82 C338 82 368 100 392 122 L438 134 C462 140 470 156 462 174 L444 180 L108 180 Z" />
              </clipPath>
              {/* Exhaust heat gradient */}
              <linearGradient id="cg-exhaust" x1="1" y1="0.5" x2="0" y2="0.5">
                <stop offset="0%" stopColor="#d4dde8" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#d4dde8" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Showroom Walls & Ribbed Acoustic Panels */}
            <rect width="560" height="196" fill="url(#cg-wall)" />
            {Array.from({ length: 14 }, (_, idx) => (
              <rect
                key={idx}
                x={idx * 42 + 6}
                y="0"
                width="2"
                height="196"
                fill="#0b0c0f"
                opacity="0.55"
              />
            ))}
            {/* Subtle backlit wall horizon strip */}
            <rect x="0" y="192" width="560" height="4" fill={activeModel.accent} opacity="0.24" />
            <rect x="0" y="195" width="560" height="1" fill="#fff3d4" opacity="0.35" />

            {/* Overhead Studio LED Light Bar + Soft Volumetric Cones */}
            <polygon points="88,18 472,18 528,196 32,196" fill="url(#cg-softbox)" className="cg-ambient-glow" />
            <rect x="92" y="14" width="166" height="5" rx="2.5" fill="#fff3d4" opacity="0.92" />
            <rect x="302" y="14" width="166" height="5" rx="2.5" fill="#fff3d4" opacity="0.92" />
            <rect x="88" y="12" width="174" height="9" rx="4.5" fill="#ffe7ad" opacity="0.18" />
            <rect x="298" y="12" width="174" height="9" rx="4.5" fill="#ffe7ad" opacity="0.18" />

            {/* Wall Diagnostic Tool Rack (adds real garage depth) */}
            <g opacity="0.48">
              <rect x="24" y="96" width="54" height="82" rx="4" fill="#18191e" stroke="#2f323b" strokeWidth="1" />
              <line x1="28" y1="118" x2="74" y2="118" stroke="#2f323b" strokeWidth="1.5" />
              <line x1="28" y1="138" x2="74" y2="138" stroke="#2f323b" strokeWidth="1.5" />
              <line x1="28" y1="158" x2="74" y2="158" stroke="#2f323b" strokeWidth="1.5" />
              <rect x="30" y="102" width="12" height="10" rx="2" fill="#a61f26" opacity="0.7" />
              <rect x="46" y="102" width="22" height="10" rx="2" fill="#3a3f4a" />
            </g>

            {/* Polished Wet Epoxy Floor + Perspective Tiles */}
            <rect y="196" width="560" height="68" fill="url(#cg-floor)" />
            <g stroke="#2a2d35" strokeWidth="0.9" opacity="0.38">
              <line x1="0" y1="220" x2="560" y2="220" />
              <line x1="0" y1="246" x2="560" y2="246" />
              <line x1="110" y1="196" x2="40" y2="264" />
              <line x1="220" y1="196" x2="188" y2="264" />
              <line x1="340" y1="196" x2="372" y2="264" />
              <line x1="450" y1="196" x2="520" y2="264" />
            </g>

            {/* Dyno / Hydraulic Platform */}
            <rect x="66" y="196" width="428" height="10" rx="3" fill="#292c34" stroke="#3c404b" strokeWidth="1" />
            <rect x="76" y="200" width="408" height="2" fill={activeModel.accent} opacity="0.45" />
            {/* Floor mirror reflection under completed paint */}
            {hasBody && (
              <ellipse
                cx="282"
                cy="218"
                rx="172"
                ry="12"
                fill={hasPaint ? activeModel.bodyMid : '#4a4f59'}
                opacity={hasPaint ? 0.28 : 0.14}
              />
            )}
            <ellipse cx="282" cy="197" rx="176" ry="7" fill="#000" opacity="0.65" />

            {/* Exhaust heat shimmer / puff when engine active */}
            {engineActive && (
              <g className="cg-exhaust-group">
                <ellipse cx="76" cy="176" rx="28" ry="5" fill="url(#cg-exhaust)" />
                <ellipse cx="52" cy="173" rx="20" ry="3.5" fill="url(#cg-exhaust)" />
              </g>
            )}

            {/* CAR ASSEMBLY (subtle chassis vibration while revving/dyno) */}
            <g className={dynoTest && hasEngine ? 'cg-car-rev' : 'cg-car-idle'}>
              {/* STAGE 1 (0+ XP): Carbon Monocoque Chassis & Roll Frame */}
              <g>
                <rect x="116" y="168" width="332" height="12" rx="4" fill="#262930" stroke="#5c6270" strokeWidth="1.2" />
                {/* Carbon cross-truss tubes */}
                <g stroke="#717886" strokeWidth="2.4" strokeLinecap="round" opacity={hasBody ? 0.22 : 0.92}>
                  <line x1="158" y1="168" x2="212" y2="122" />
                  <line x1="212" y1="122" x2="328" y2="122" />
                  <line x1="328" y1="122" x2="378" y2="168" />
                  <line x1="230" y1="168" x2="262" y2="122" />
                  <line x1="298" y1="168" x2="278" y2="122" />
                  <line x1="184" y1="152" x2="366" y2="152" strokeDasharray="5 4" />
                </g>
              </g>

              {/* STAGE 3 (250+ XP): Mid/Rear Twin-Turbo V8 Block & Titanium Exhaust Tips */}
              {hasEngine && (
                <g>
                  <rect x="206" y="128" width="66" height="30" rx="4" fill="#2e333c" stroke="#7d8594" strokeWidth="1.2" />
                  <rect x="214" y="132" width="50" height="8" rx="2" fill={activeModel.accent} opacity="0.72" />
                  <rect x="92" y="170" width="22" height="8" rx="3" fill="#8b93a2" stroke="#222" strokeWidth="1" />
                  <circle cx="96" cy="174" r="2.6" fill={dynoTest ? '#ff7b2e' : '#181a1f'} />
                </g>
              )}

              {/* STAGE 7 (750+ XP): Swan-Neck Carbon Rear GT Wing */}
              {hasAero && (
                <g>
                  <path d="M108 134 L118 106 L132 106 L124 134 Z" fill="#181a1f" stroke="#525866" strokeWidth="1" />
                  <path
                    d="M84 99 L142 102 C145 103 145 109 141 109 L83 106 C80 105 80 100 84 99 Z"
                    fill="#16181c"
                    stroke={hasPaint ? activeModel.accent : '#8b93a2'}
                    strokeWidth="1.2"
                  />
                  {/* Rear venturi diffuser fins */}
                  <path d="M96 174 L114 184 L126 184 L120 174 Z" fill="#14161a" stroke="#3c424f" strokeWidth="1" />
                </g>
              )}

              {/* STAGE 4 (375+ XP): Sculpted Widebody Aerodynamic Shell */}
              {hasBody && (
                <g>
                  <path
                    d="M98 164 C94 148 106 130 132 126 L176 121 C204 94 242 82 298 82 C338 82 368 100 392 122 L438 134 C462 140 470 156 462 174 L444 180 L108 180 Z"
                    fill="url(#cg-paint)"
                    stroke={hasPaint ? 'rgba(255,255,255,0.28)' : '#7f8694'}
                    strokeWidth="1.2"
                  />
                  {/* Sculpted shoulder crease line */}
                  <path
                    d="M124 138 C196 131 322 132 436 144"
                    stroke="rgba(255,255,255,0.42)"
                    strokeWidth="1.6"
                    fill="none"
                  />
                  {/* Deep side air intake scoop */}
                  <path d="M238 144 L298 144 L286 168 L228 168 Z" fill="#0d0e12" opacity="0.88" />
                  <line x1="242" y1="154" x2="290" y2="154" stroke="#323640" strokeWidth="1.4" />
                  {/* Door panel seam */}
                  <path d="M294 126 L284 176" stroke="#0b0c0f" strokeWidth="1.4" opacity="0.65" />
                  {/* Front splitter lip & side skirt */}
                  <path d="M214 176 L354 176 L350 183 L210 183 Z" fill="#16181c" />
                  <path d="M428 175 L470 175 L466 183 L424 183 Z" fill="#16181c" stroke={hasPaint ? activeModel.accent : '#3e424c'} strokeWidth="0.9" />
                  {/* Recessed dark wheel arches */}
                  <circle cx="170" cy="176" r="34" fill="#0c0d10" />
                  <circle cx="388" cy="176" r="34" fill="#0c0d10" />
                  {/* Metallic gold/accent racing stripe at Stage 8 */}
                  {hasPaint && (
                    <path
                      d="M132 162 L448 162"
                      stroke={activeModel.accent}
                      strokeWidth="2.4"
                      opacity="0.88"
                    />
                  )}
                </g>
              )}

              {/* STAGE 8 (875+ XP): Sweeping Showroom Clearcoat Specular Sheen */}
              {hasPaint && (
                <g clipPath="url(#cg-body-clip)">
                  <rect
                    className="cg-paint-sheen"
                    x="-120"
                    y="70"
                    width="90"
                    height="120"
                    transform="skewX(-22)"
                    fill="url(#cg-sheen)"
                  />
                </g>
              )}

              {/* STAGE 5 (500+ XP): Tinted Cabin Glass, Pillar & Aero Wing Mirror */}
              {hasGlass && (
                <g>
                  <path
                    d="M192 121 C212 97 245 87 296 87 C332 87 358 102 380 122 Z"
                    fill="url(#cg-glass)"
                    stroke="rgba(255,255,255,0.34)"
                    strokeWidth="1"
                  />
                  {/* Diagonal sky reflection across cabin glass */}
                  <polygon points="242,88 268,88 232,121 214,121" fill="#ffffff" opacity="0.16" />
                  {/* Carbon B-pillar */}
                  <line x1="292" y1="88" x2="284" y2="122" stroke="#15171c" strokeWidth="5" />
                  {/* Sculpted wing mirror */}
                  <path d="M326 122 L346 116 L350 124 L330 127 Z" fill={hasPaint ? activeModel.bodyMid : '#4a4f59'} stroke="rgba(255,255,255,0.28)" strokeWidth="0.7" />
                </g>
              )}

              {/* STAGE 6 (625+ XP): Matrix LED Headlights, DRL Blades & Rear Lightbar */}
              {hasLights && (
                <g>
                  {/* Rear glowing lightbar */}
                  {showLights && <ellipse cx="104" cy="145" rx="22" ry="11" fill="url(#cg-tailglow)" />}
                  <rect x="97" y="142" width="26" height="4.5" rx="2" fill={showLights ? '#ff3d3d' : '#5e1e20'} />
                  {/* Sharp front LED DRL blade */}
                  <path d="M432 141 L460 146 L454 152 L428 147 Z" fill={showLights ? '#fff8d9' : '#6c6e75'} />
                  {showLights && (
                    <>
                      <polygon className="cg-beam-cone" points="458,144 560,118 560,198 456,154" fill="url(#cg-beam)" />
                      <ellipse cx="452" cy="148" rx="10" ry="6" fill="#fff8d9" opacity="0.55" />
                    </>
                  )}
                </g>
              )}

              {/* STAGE 2 (125+ XP): Concave Forged Alloy Wheels & Brembo Calipers */}
              {hasWheels && (
                <g>
                  <DetailedWheel cx={170} cy={178} r={28} caliper={activeModel.caliper} accent={activeModel.accent} spinning={wheelsSpinning} />
                  <DetailedWheel cx={388} cy={178} r={28} caliper={activeModel.caliper} accent={activeModel.accent} spinning={wheelsSpinning} />
                </g>
              )}
            </g>

            {/* Active Construction Welding Sparks on Next Unfinished Part */}
            {nextStage && (
              <g transform={`translate(${sparkPos.x} ${sparkPos.y})`} className="cg-spark-cluster" aria-hidden="true">
                <circle r="4" fill="#fff4bd" />
                <circle r="11" fill="#f5b82e" opacity="0.32" />
                <line x1="-10" y1="-8" x2="-3" y2="-2" stroke="#ffd86b" strokeWidth="1.6" strokeLinecap="round" />
                <line x1="8" y1="-11" x2="2" y2="-3" stroke="#fff3c4" strokeWidth="1.5" strokeLinecap="round" />
                <line x1="12" y1="2" x2="4" y2="1" stroke="#f5b82e" strokeWidth="1.5" strokeLinecap="round" />
                <line x1="-8" y1="7" x2="-3" y2="3" stroke="#ffd86b" strokeWidth="1.3" strokeLinecap="round" />
              </g>
            )}

            {/* Floating Showroom Dust Motes */}
            <g fill="#fff5d9" opacity="0.45" aria-hidden="true">
              <circle className="cg-mote" cx="132" cy="64" r="1.4" />
              <circle className="cg-mote m2" cx="248" cy="50" r="1.1" />
              <circle className="cg-mote m3" cx="352" cy="70" r="1.5" />
              <circle className="cg-mote m4" cx="426" cy="54" r="1.2" />
              <circle className="cg-mote m2" cx="192" cy="84" r="1" />
            </g>

            {/* Top HUD Badges */}
            <rect x="16" y="16" width="144" height="26" rx="13" fill="rgba(12,13,16,0.78)" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
            <text x="88" y="33" textAnchor="middle" fontSize="11" fontWeight="700" fill="#f4f1ec">
              BAY #{completedCars + 1} · {pct}% BUILT
            </text>
            <rect x="434" y="16" width="110" height="26" rx="13" fill="rgba(12,13,16,0.78)" stroke="rgba(230,184,76,0.38)" strokeWidth="1" />
            <text x="489" y="33" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#e6c56e">
              {xpInCar} / {XP_PER_CAR} XP
            </text>
          </svg>

          {/* Interactive Showroom Controls */}
          <div className="cg-controls-bar">
            <button
              type="button"
              className={`cg-ctrl-btn ${lightsOn ? 'is-on' : ''}`}
              disabled={!hasLights}
              onClick={() => setLightsOn(v => !v)}
              title={hasLights ? 'Toggle matrix LED headlights' : 'Unlock at 625 XP'}
            >
              <Lightbulb size={13} /> Lights {hasLights ? (lightsOn ? 'ON' : 'OFF') : '(625 XP)'}
            </button>
            <button
              type="button"
              className={`cg-ctrl-btn ${dynoTest ? 'is-on' : ''}`}
              disabled={!hasEngine}
              onClick={() => setDynoTest(v => !v)}
              title={hasEngine ? 'Test engine rev & dyno spin' : 'Unlock at 250 XP'}
            >
              <Gauge size={13} /> {dynoTest ? 'Stop Rev' : hasEngine ? 'Rev & Dyno' : 'Engine (250 XP)'}
            </button>
            <span className="cg-ctrl-status">
              <Wrench size={12} />
              {nextStage ? `Building: ${nextStage.label}` : 'Showroom Ready!'}
            </span>
          </div>
        </div>

        {/* Info & Real-Life Effort Breakdown */}
        <div className="world-info-col">
          <span className="section-kicker">CAR GARAGE · {activeModel.series.toUpperCase()}</span>
          <h3>{activeModel.name}</h3>
          <p>
            Every car takes <strong>{XP_PER_CAR.toLocaleString()} XP</strong> of real daily discipline across 8 engineering stages. Keep finishing tasks and habits to assemble, paint, and permanently park each car.
          </p>

          <div className="cg-progress-track" role="progressbar" aria-valuenow={xpInCar} aria-valuemin={0} aria-valuemax={XP_PER_CAR}>
            <span style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${activeModel.bodyMid}, ${activeModel.accent})` }} />
          </div>

          <div className="world-pill-row">
            <span className="world-stat-pill">Stored: {completedCars}</span>
            <span className="world-stat-pill">{xpRemaining} XP left</span>
            <span className="world-stat-pill">~{tasksLeft} tasks or {habitsLeft} habits</span>
          </div>

          <div className="world-checklist cg-checklist" aria-label="Car assembly progress">
            {STAGES.map(stage => {
              const unlocked = xpInCar >= stage.min
              const isNext = nextStage?.min === stage.min
              return (
                <div
                  key={stage.label}
                  className={`world-step ${unlocked ? 'is-unlocked' : ''} ${isNext ? 'is-building' : ''}`}
                >
                  <span className="world-step-dot" aria-hidden="true" />
                  <span className="cg-step-copy">
                    <strong>{stage.label}</strong>
                    <small className="cg-step-sub">{stage.note}</small>
                  </span>
                  <small className="cg-step-xp">{stage.min} XP</small>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Permanent Showroom Storage */}
      <div className="garage-storage">
        <div className="garage-storage-head">
          <strong>Showroom Storage</strong>
          <span>{completedCars} {completedCars === 1 ? 'supercar' : 'supercars'} earned</span>
        </div>
        {completedCars === 0 ? (
          <div className="garage-bay-empty">
            <Sparkles size={15} strokeWidth={1.75} />
            <span>
              Earn <strong>{XP_PER_CAR.toLocaleString()} XP</strong> to finish and permanently park <strong>{MODELS[0].name}</strong> in Bay #1.
            </span>
          </div>
        ) : (
          <div className="garage-bays cg-showroom-grid">
            {Array.from({ length: completedCars }, (_, idx) => {
              const model = MODELS[idx % MODELS.length]
              return (
                <article className="garage-bay-card cg-showroom-card" key={`bay-${idx}`}>
                  <MiniShowroomCar model={model} />
                  <strong>{model.name}</strong>
                  <small>Bay #{idx + 1} · {model.series} · 1,000 XP</small>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

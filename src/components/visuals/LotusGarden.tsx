import { useState } from 'react'

function LotusFlower({
  x,
  y,
  scale = 1,
  color = '#ef4444',
  inner = '#facc15',
  label,
  delayClass = '',
  onHover,
}: {
  x: number
  y: number
  scale?: number
  color?: string
  inner?: string
  label: string
  delayClass?: string
  onHover: (label: string | null) => void
}) {
  return (
    <g
      className="lotus-bloom-item"
      transform={`translate(${x} ${y}) scale(${scale})`}
      role="img"
      aria-label={label}
      onMouseEnter={() => onHover(label)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(label)}
      onBlur={() => onHover(null)}
      tabIndex={0}
    >
      <g className={`lotus-sway ${delayClass}`}>
        <ellipse cx="0" cy="4" rx="22" ry="6.5" fill="#27272c" opacity="0.92" />
        <path d="M0 4 L14 8" stroke="#52525b" strokeWidth="1.4" opacity="0.7" />
        <path d="M0 2 C-16 -2 -22 -14 -12 -22 C-5 -16 -2 -8 0 2 Z" fill={color} opacity="0.86" />
        <path d="M0 2 C16 -2 22 -14 12 -22 C5 -16 2 -8 0 2 Z" fill={color} opacity="0.86" />
        <path d="M0 2 C-12 -8 -13 -24 -4 -30 C0 -20 0 -10 0 2 Z" fill={color} />
        <path d="M0 2 C12 -8 13 -24 4 -30 C0 -20 0 -10 0 2 Z" fill={color} />
        <path d="M0 2 C-7 -12 -6 -28 0 -34 C6 -28 7 -12 0 2 Z" fill="#fafafa" />
        <path d="M0 2 C-5 -10 -4 -22 0 -27 C4 -22 5 -10 0 2 Z" fill={color} opacity="0.45" />
        <circle cx="0" cy="-6" r="4.4" fill={inner} />
      </g>
    </g>
  )
}

export default function LotusGarden({
  totalXp,
  habitsDone,
  habitsTotal,
}: {
  totalXp: number
  habitsDone: number
  habitsTotal: number
}) {
  const [hovered, setHovered] = useState<string | null>(null)
  const level = Math.floor(totalXp / 100) + 1
  const bloomCount = Math.min(5, Math.max(1, Math.floor(totalXp / 40) + 1))
  const todayPct = habitsTotal > 0 ? Math.round((habitsDone / habitsTotal) * 100) : 0

  const blooms = [
    { x: 105, y: 112, scale: 0.95, color: '#dc2626', inner: '#facc15', label: `First sprout bloom · ${totalXp} XP`, delay: '' },
    { x: 190, y: 98, scale: 1.08, color: '#ef4444', inner: '#fde047', label: `Steady ritual bloom · Level ${level}`, delay: 'delay-1' },
    { x: 278, y: 116, scale: 0.92, color: '#facc15', inner: '#dc2626', label: `Golden momentum bloom`, delay: 'delay-2' },
    { x: 146, y: 132, scale: 0.82, color: '#b91c1c', inner: '#facc15', label: `Deep roots bloom`, delay: 'delay-3' },
    { x: 238, y: 134, scale: 0.86, color: '#eab308', inner: '#111113', label: `Calm waters bloom`, delay: 'delay-1' },
  ]

  return (
    <section className="lotus-garden-card" aria-label="Lotus Garden progress">
      <div className="lotus-scene-wrap">
        <svg className="lotus-scene-svg" viewBox="0 0 380 165" aria-hidden="true">
          {/* Flat high-contrast sky & pond */}
          <rect width="380" height="78" fill="var(--surface-alt)" />
          <circle cx="315" cy="34" r="22" fill="#facc15" />

          {/* Pond */}
          <rect y="72" width="380" height="93" fill="#141416" />
          <ellipse cx="190" cy="112" rx="145" ry="12" fill="#facc15" opacity="0.08" />
          <ellipse cx="132" cy="134" rx="52" ry="6" fill="#fff" opacity="0.08" />
          <ellipse cx="268" cy="100" rx="44" ry="5" fill="#fff" opacity="0.08" />

          {/* Waiting lily pads */}
          {blooms.slice(bloomCount).map((pad, idx) => (
            <g key={`pad-${idx}`} transform={`translate(${pad.x} ${pad.y})`}>
              <ellipse cx="0" cy="4" rx="18" ry="5.5" fill="#27272c" />
              <circle cx="0" cy="-2" r="4" fill="#52525b" />
            </g>
          ))}

          {/* Unlocked blooming lotuses */}
          {blooms.slice(0, bloomCount).map(bloom => (
            <LotusFlower
              key={bloom.label}
              x={bloom.x}
              y={bloom.y}
              scale={bloom.scale}
              color={bloom.color}
              inner={bloom.inner}
              label={bloom.label}
              delayClass={bloom.delay}
              onHover={setHovered}
            />
          ))}

          {habitsDone > 0 && (
            <>
              <circle cx="72" cy="48" r="3" fill="#facc15" />
              <circle cx="230" cy="42" r="2.5" fill="#ef4444" />
              <circle cx="164" cy="32" r="2" fill="#facc15" />
            </>
          )}
        </svg>
      </div>

      <div className="lotus-garden-copy">
        <span className="section-kicker">YOUR LOTUS GARDEN</span>
        <h3>{bloomCount} of 5 lotuses blooming</h3>
        <p>
          {hovered ??
            'Every task (+10 XP) and habit (+15 XP) helps your garden grow. Missed days never wilt a bloom.'}
        </p>
        <div className="lotus-stats-row">
          <span className="lotus-pill">Level {level}</span>
          <span className="lotus-pill">{totalXp} XP</span>
          <span className="lotus-pill">
            Today: {habitsDone}/{habitsTotal} habits ({todayPct}%)
          </span>
        </div>
      </div>
    </section>
  )
}

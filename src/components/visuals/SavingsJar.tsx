import { useId } from 'react'

export default function SavingsJar({
  percent,
  label,
}: {
  percent: number
  label: string
}) {
  const clipId = useId().replace(/:/g, '')
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0))
  const coinCount = Math.round((clamped / 100) * 10)
  const fillHeight = (clamped / 100) * 86

  const coins = [
    { x: 46, y: 122 }, { x: 68, y: 124 }, { x: 90, y: 121 },
    { x: 56, y: 110 }, { x: 80, y: 110 }, { x: 46, y: 98 },
    { x: 69, y: 96 }, { x: 92, y: 99 }, { x: 60, y: 84 }, { x: 82, y: 82 },
  ]

  return (
    <div className="savings-jar-wrap" role="img" aria-label={label}>
      <svg className="savings-jar-svg" viewBox="0 0 140 154" aria-hidden="true">
        <defs>
          <clipPath id={clipId}>
            <rect x="28" y="42" width="84" height="94" rx="22" />
          </clipPath>
        </defs>

        {/* Lid */}
        <rect x="38" y="14" width="64" height="16" rx="6" fill="#18181b" stroke="#3a3a42" strokeWidth="1.5" />
        <rect x="34" y="27" width="72" height="11" rx="5" fill="#facc15" stroke="#ca8a04" strokeWidth="1.4" />
        <rect x="58" y="19" width="24" height="4" rx="2" fill="#facc15" opacity="0.85" />

        {/* Jar body */}
        <rect
          x="26"
          y="40"
          width="88"
          height="98"
          rx="24"
          fill="var(--surface-alt)"
          fillOpacity="0.7"
          stroke="var(--ink)"
          strokeWidth="2.6"
        />

        {/* Solid yellow fill + gold coins */}
        <g clipPath={`url(#${clipId})`}>
          {clamped > 0 && (
            <rect
              x="28"
              y={136 - fillHeight}
              width="84"
              height={fillHeight}
              fill="#facc15"
              fillOpacity="0.35"
            />
          )}
          {coins.slice(0, coinCount).map((coin, index) => (
            <g
              key={index}
              className={`jar-coin ${index === coinCount - 1 ? 'jar-coin-top' : ''}`}
              transform={`translate(${coin.x} ${coin.y})`}
            >
              <ellipse cx="0" cy="0" rx="13" ry="6.5" fill="#facc15" stroke="#a16207" strokeWidth="1.4" />
              <ellipse cx="0" cy="-1.5" rx="8" ry="3.2" fill="#fef08a" opacity="0.8" />
            </g>
          ))}
        </g>

        {/* Red ribbon tag */}
        <rect x="45" y="54" width="50" height="22" rx="8" fill="#dc2626" />
        <text x="70" y="69" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff">
          {Math.round(clamped)}%
        </text>

        <path d="M38 56 L38 112" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" opacity="0.5" />
      </svg>
    </div>
  )
}

import { useId } from 'react'

export default function WaterGlass({
  count,
  goal = 8,
}: {
  count: number
  goal?: number
}) {
  const clipId = useId().replace(/:/g, '')
  const ratio = Math.max(0, Math.min(1, goal > 0 ? count / goal : 0))
  const offsetY = 76 - ratio * 76

  return (
    <div className="water-glass-wrap" role="img" aria-label={`${count} of ${goal} glasses of water`}>
      <svg className="water-glass-svg" viewBox="0 0 110 124" aria-hidden="true">
        <defs>
          <clipPath id={clipId}>
            <path d="M22 28 L80 28 L73 102 Q72 110 64 110 L38 110 Q30 110 29 102 Z" />
          </clipPath>
        </defs>

        {/* Lemon slice tucked on the rim */}
        <g transform="translate(76 28) rotate(22)">
          <circle r="16" fill="#eab308" stroke="#111113" strokeWidth="1.4" />
          <circle r="13" fill="#fde047" />
          <path d="M0 -11 L0 11 M-11 0 L11 0 M-8 -8 L8 8 M8 -8 L-8 8" stroke="#ca8a04" strokeWidth="1.5" strokeLinecap="round" />
          <circle r="2.2" fill="#eab308" />
        </g>

        {/* Red striped straw */}
        <g transform="rotate(-14 42 36)">
          <rect x="35" y="4" width="6" height="58" rx="3" fill="#dc2626" />
          <path d="M35 12 L41 8 M35 22 L41 18 M35 32 L41 28 M35 42 L41 38" stroke="#fff" strokeWidth="2.2" />
        </g>

        {/* Glass back silhouette */}
        <path
          d="M20 26 L82 26 L75 103 Q74 112 65 112 L37 112 Q28 112 27 103 Z"
          fill="var(--surface-alt)"
          fillOpacity="0.65"
        />

        {/* Animated water fill clipped inside the glass — crisp yellow lemon-water tint */}
        <g clipPath={`url(#${clipId})`}>
          <g className="water-level-group" style={{ transform: `translateY(${offsetY}px)` }}>
            <path
              className="water-wave-path"
              d="M8 32 Q24 27 40 32 T72 32 T104 32 L104 128 L8 128 Z"
              fill="#facc15"
              fillOpacity="0.72"
            />
            <path
              className="water-wave-path"
              d="M8 33 Q24 29 40 33 T72 33 T104 33"
              fill="none"
              stroke="#fef08a"
              strokeWidth="2.4"
            />

            {/* Floating ice cubes */}
            {count > 0 && (
              <>
                <g className="ice-cube">
                  <rect x="32" y="39" width="16" height="16" rx="4" fill="#ffffff" fillOpacity="0.88" stroke="#d4d4d8" strokeWidth="1.2" />
                  <path d="M35 43 L41 43" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
                </g>
                <g className="ice-cube c2">
                  <rect x="52" y="45" width="14" height="14" rx="4" fill="#fafafa" fillOpacity="0.82" stroke="#d4d4d8" strokeWidth="1.2" />
                  <path d="M55 49 L60 49" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
                </g>
              </>
            )}

            {/* Subtle bubbles */}
            {count > 0 && (
              <>
                <circle className="water-bubble" cx="42" cy="84" r="2.2" fill="#fff" opacity="0.85" />
                <circle className="water-bubble b2" cx="59" cy="92" r="1.7" fill="#fff" opacity="0.75" />
                <circle className="water-bubble b3" cx="48" cy="98" r="2" fill="#fff" opacity="0.7" />
              </>
            )}
          </g>
        </g>

        {/* Glass outline */}
        <path
          d="M20 26 L82 26 L75 103 Q74 112 65 112 L37 112 Q28 112 27 103 Z"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="2.6"
          strokeLinejoin="round"
          opacity="0.72"
        />
        <ellipse cx="51" cy="26" rx="31" ry="4" fill="none" stroke="var(--ink)" strokeWidth="2" opacity="0.5" />
        <path d="M29 38 L33 95" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
      </svg>
    </div>
  )
}

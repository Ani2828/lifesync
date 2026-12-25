import { useId, type ReactNode } from 'react'

type ProgressRingProps = {
  percent: number
  size?: number
  stroke?: number
  from?: string
  to?: string
  trackColor?: string
  label: string
  children?: ReactNode
}

export default function ProgressRing({
  percent,
  size = 64,
  stroke = 7,
  from = '#ef4444',
  to = '#facc15',
  trackColor = 'var(--surface-alt)',
  label,
  children,
}: ProgressRingProps) {
  const gradId = useId().replace(/:/g, '')
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0))
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (clamped / 100) * circumference

  return (
    <div
      className="progress-ring"
      style={{ width: size, height: size }}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={from} />
            <stop offset="100%" stopColor={to} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={stroke}
        />
        <circle
          className="progress-ring-arc"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <div className="progress-ring-center">
        {children ?? (
          <span className="progress-ring-value" style={{ fontSize: Math.max(11, Math.round(size * 0.24)) }}>
            {Math.round(clamped)}%
          </span>
        )}
      </div>
    </div>
  )
}

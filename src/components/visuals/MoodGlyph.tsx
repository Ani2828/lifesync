export default function MoodGlyph({
  mood,
  size = 20,
}: {
  mood: string
  size?: number
}) {
  const key = mood.toLowerCase()

  if (key.includes('great')) {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <circle cx="14" cy="14" r="6" fill="#facc15" stroke="#ca8a04" strokeWidth="1.4" />
        <path d="M14 2v3M14 23v3M2 14h3M23 14h3M5.5 5.5l2.2 2.2M20.3 20.3l2.2 2.2M22.5 5.5l-2.2 2.2M7.7 20.3l-2.2 2.2" stroke="#eab308" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    )
  }

  if (key.includes('good')) {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <circle cx="18" cy="10" r="5" fill="#facc15" />
        <path d="M8 21h12a4.2 4.2 0 0 0 .5-8.4A5.5 5.5 0 0 0 9.8 11 4.2 4.2 0 0 0 8 21Z" fill="var(--ink)" opacity="0.82" />
      </svg>
    )
  }

  if (key.includes('okay')) {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <circle cx="14" cy="14" r="9" fill="none" stroke="var(--muted)" strokeWidth="2.2" />
        <circle cx="11" cy="12" r="1.4" fill="var(--ink)" />
        <circle cx="17" cy="12" r="1.4" fill="var(--ink)" />
        <path d="M10 17h8" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  }

  if (key.includes('off')) {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <path d="M7 20h13.5a4 4 0 0 0 .3-8A5.4 5.4 0 0 0 10.4 11 4 4 0 0 0 7 20Z" fill="#ef4444" opacity="0.82" />
      </svg>
    )
  }

  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <path d="M6.5 16.5h14.5a3.7 3.7 0 0 0 .2-7.4A5 5 0 0 0 11 8.5a3.8 3.8 0 0 0-4.5 8Z" fill="#b91c1c" />
      <path d="M10 20l-1 3M15 20l-1 3M20 20l-1 3" stroke="#facc15" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

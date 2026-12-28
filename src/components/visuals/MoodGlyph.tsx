export default function MoodGlyph({
  mood,
  size = 20,
}: {
  mood: string
  size?: number
}) {
  const key = mood.toLowerCase()

  if (key.includes('joy') || key.includes('great')) {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <circle cx="14" cy="14" r="6" fill="#fde047" stroke="#ca8a04" strokeWidth="1.4" />
        <path d="M14 2v3M14 23v3M2 14h3M23 14h3M5.5 5.5l2.2 2.2M20.3 20.3l2.2 2.2M22.5 5.5l-2.2 2.2M7.7 20.3l-2.2 2.2" stroke="#eab308" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    )
  }

  if (key.includes('calm') || key.includes('good')) {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <circle cx="14" cy="14" r="9.5" fill="#6ee7b7" opacity="0.28" stroke="#10b981" strokeWidth="1.8" />
        <path d="M9.5 13c.8-1 2.2-1 3 0M15.5 13c.8-1 2.2-1 3 0" stroke="#065f46" strokeWidth="1.9" strokeLinecap="round" fill="none" />
        <path d="M10.5 17.5c1.2 1.4 5.8 1.4 7 0" stroke="#065f46" strokeWidth="1.9" strokeLinecap="round" fill="none" />
      </svg>
    )
  }

  if (key.includes('excite')) {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <path d="M14 3.5l2.8 6.4 6.9.7-5.2 4.6 1.5 6.8L14 18.4 8 22l1.5-6.8-5.2-4.6 6.9-.7Z" fill="#f9a8d4" stroke="#db2777" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    )
  }

  if (key.includes('angry')) {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <circle cx="14" cy="14" r="9.5" fill="#fb923c" opacity="0.28" stroke="#ea580c" strokeWidth="1.8" />
        <path d="M8.5 11l4 1.6M19.5 11l-4 1.6" stroke="#9a3412" strokeWidth="1.9" strokeLinecap="round" />
        <circle cx="11" cy="14.2" r="1.2" fill="#9a3412" />
        <circle cx="17" cy="14.2" r="1.2" fill="#9a3412" />
        <path d="M10 19.2c1.4-1.2 6.6-1.2 8 0" stroke="#9a3412" strokeWidth="1.9" strokeLinecap="round" fill="none" />
      </svg>
    )
  }

  if (key.includes('anxious') || key.includes('off')) {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <circle cx="14" cy="14" r="9.5" fill="#c4b5fd" opacity="0.34" stroke="#7c3aed" strokeWidth="1.8" />
        <circle cx="10.8" cy="12.5" r="1.3" fill="#4c1d95" />
        <circle cx="17.2" cy="12.5" r="1.3" fill="#4c1d95" />
        <path d="M9 17.8c1.2-1 2.2 1 3.3 0s2.2-1 3.4 0 2.2 1 3.3 0" stroke="#4c1d95" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      </svg>
    )
  }

  if (key.includes('tired') || key.includes('okay')) {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <circle cx="14" cy="14" r="9.5" fill="#a1a1aa" opacity="0.22" stroke="#71717a" strokeWidth="1.8" />
        <path d="M9 12.8h3.5M15.5 12.8H19" stroke="#3f3f46" strokeWidth="1.9" strokeLinecap="round" />
        <path d="M10.5 17.8h7" stroke="#3f3f46" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    )
  }

  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <path d="M6.5 16.5h14.5a3.7 3.7 0 0 0 .2-7.4A5 5 0 0 0 11 8.5a3.8 3.8 0 0 0-4.5 8Z" fill="#60a5fa" />
      <path d="M10 20l-1 3M15 20l-1 3M20 20l-1 3" stroke="#2563eb" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  )
}

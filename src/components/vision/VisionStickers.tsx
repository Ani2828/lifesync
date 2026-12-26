/** Original vector SVG stickers, washi tapes, pins, and stamp badges for Vision Board Studio. */
export function VisionStickerSvg({
  stickerId,
  color = '#b8292f',
  accent = '#f7eccb',
}: {
  stickerId: string
  color?: string
  accent?: string
}) {
  switch (stickerId) {
    case 'sparkle':
      return (
        <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
          <path d="M44 8 C46 31 53 38 76 40 C53 42 46 49 44 72 C42 49 35 42 12 40 C35 38 42 31 44 8Z" fill={color} />
          <path d="M74 52 C75.5 64 79 67.5 91 69 C79 70.5 75.5 74 74 86 C72.5 74 69 70.5 57 69 C69 67.5 72.5 64 74 52Z" fill={accent} />
          <circle cx="24" cy="76" r="5" fill={accent} opacity="0.85" />
        </svg>
      )
    case 'starburst':
      return (
        <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
          <polygon
            points="50,4 61,27 86,20 75,43 96,58 70,63 72,89 50,74 28,89 30,63 4,58 25,43 14,20 39,27"
            fill={color}
          />
          <circle cx="50" cy="50" r="14" fill={accent} />
        </svg>
      )
    case 'lotus':
      return (
        <svg viewBox="0 0 120 96" fill="none" aria-hidden="true">
          <path d="M60 12 C46 32 42 54 60 72 C78 54 74 32 60 12Z" fill={color} />
          <path d="M60 72 C42 64 26 50 22 30 C39 36 52 52 60 72Z" fill={color} opacity="0.82" />
          <path d="M60 72 C78 64 94 50 98 30 C81 36 68 52 60 72Z" fill={color} opacity="0.82" />
          <path d="M60 74 C36 74 16 66 8 50 C28 50 46 58 60 74Z" fill={accent} stroke={color} strokeWidth="2.5" />
          <path d="M60 74 C84 74 104 66 112 50 C92 50 74 58 60 74Z" fill={accent} stroke={color} strokeWidth="2.5" />
          <path d="M32 82 Q60 88 88 82" stroke={color} strokeWidth="3" strokeLinecap="round" opacity="0.55" />
        </svg>
      )
    case 'heart':
      return (
        <svg viewBox="0 0 100 94" fill="none" aria-hidden="true">
          <path
            d="M50 86 C46 82 10 58 10 31 C10 17 21 8 33 8 C41 8 47 13 50 19 C53 13 59 8 67 8 C79 8 90 17 90 31 C90 58 54 82 50 86Z"
            fill={color}
          />
          <path d="M27 25 C27 19 32 16 37 16" stroke={accent} strokeWidth="4" strokeLinecap="round" opacity="0.8" />
        </svg>
      )
    case 'crown':
      return (
        <svg viewBox="0 0 120 88" fill="none" aria-hidden="true">
          <path d="M12 68 L18 22 L44 44 L60 12 L76 44 L102 22 L108 68 Z" fill={color} stroke={accent} strokeWidth="3.5" strokeLinejoin="round" />
          <rect x="14" y="68" width="92" height="10" rx="5" fill={accent} />
          <circle cx="18" cy="18" r="6" fill={color} stroke={accent} strokeWidth="2.5" />
          <circle cx="60" cy="10" r="6.5" fill={color} stroke={accent} strokeWidth="2.5" />
          <circle cx="102" cy="18" r="6" fill={color} stroke={accent} strokeWidth="2.5" />
        </svg>
      )
    case 'sun':
      return (
        <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
          {Array.from({ length: 12 }, (_, idx) => {
            const angle = idx * 30
            return (
              <line
                key={angle}
                x1="50"
                y1="8"
                x2="50"
                y2="20"
                stroke={color}
                strokeWidth="4.5"
                strokeLinecap="round"
                transform={`rotate(${angle} 50 50)`}
              />
            )
          })}
          <circle cx="50" cy="50" r="24" fill={color} />
          <circle cx="50" cy="50" r="15" fill={accent} opacity="0.55" />
        </svg>
      )
    case 'moon':
      return (
        <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
          <path d="M68 12 A38 38 0 1 0 88 68 A30 30 0 1 1 68 12Z" fill={color} />
          <circle cx="72" cy="30" r="5" fill={accent} />
          <circle cx="82" cy="46" r="3" fill={accent} opacity="0.8" />
        </svg>
      )
    case 'flame':
      return (
        <svg viewBox="0 0 86 104" fill="none" aria-hidden="true">
          <path
            d="M44 6 C54 24 76 38 76 62 C76 83 61 98 43 98 C25 98 10 83 10 62 C10 47 19 36 27 28 C27 38 31 44 34 45 C31 28 36 16 44 6Z"
            fill={color}
          />
          <path d="M44 48 C52 57 59 64 59 75 C59 85 52 92 43 92 C34 92 27 85 27 75 C27 65 36 56 44 48Z" fill={accent} />
        </svg>
      )
    case 'butterfly':
      return (
        <svg viewBox="0 0 120 96" fill="none" aria-hidden="true">
          <path d="M58 46 C44 12 8 10 10 38 C12 56 38 56 58 50Z" fill={color} />
          <path d="M62 46 C76 12 112 10 110 38 C108 56 82 56 62 50Z" fill={color} />
          <path d="M58 52 C38 54 18 66 24 80 C30 92 52 78 58 58Z" fill={color} opacity="0.82" />
          <path d="M62 52 C82 54 102 66 96 80 C90 92 68 78 62 58Z" fill={color} opacity="0.82" />
          <circle cx="32" cy="34" r="6" fill={accent} opacity="0.7" />
          <circle cx="88" cy="34" r="6" fill={accent} opacity="0.7" />
          <rect x="57" y="28" width="6" height="44" rx="3" fill={accent} stroke={color} strokeWidth="2" />
          <path d="M58 29 Q50 14 42 12 M62 29 Q70 14 78 12" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )
    case 'compass':
      return (
        <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
          <circle cx="50" cy="50" r="42" fill="#fffdfa" stroke={color} strokeWidth="4" />
          <circle cx="50" cy="50" r="34" stroke={color} strokeWidth="1.5" strokeDasharray="3 4" opacity="0.5" />
          <polygon points="50,20 59,50 50,80 41,50" fill={color} />
          <polygon points="50,20 59,50 50,50 41,50" fill={accent} />
          <circle cx="50" cy="50" r="4.5" fill="#fffdfa" stroke={color} strokeWidth="2" />
        </svg>
      )
    case 'bow':
      return (
        <svg viewBox="0 0 132 88" fill="none" aria-hidden="true">
          <path d="M66 38 L42 82 L56 76 L64 84 L66 44Z" fill={color} opacity="0.88" />
          <path d="M66 38 L90 82 L76 76 L68 84 L66 44Z" fill={color} opacity="0.88" />
          <path d="M64 38 C42 10 8 10 12 36 C15 58 46 50 64 40Z" fill={color} />
          <path d="M68 38 C90 10 124 10 120 36 C117 58 86 50 68 40Z" fill={color} />
          <rect x="57" y="28" width="18" height="22" rx="7" fill={accent} stroke={color} strokeWidth="3" />
        </svg>
      )
    case 'leaf':
      return (
        <svg viewBox="0 0 128 96" fill="none" aria-hidden="true">
          <path d="M12 82 Q60 44 114 18" stroke={color} strokeWidth="4" strokeLinecap="round" />
          <path d="M36 62 C22 46 28 24 46 26 C48 44 46 54 36 62Z" fill={color} />
          <path d="M58 48 C48 28 56 10 74 16 C72 34 68 42 58 48Z" fill={color} opacity="0.86" />
          <path d="M84 34 C78 18 90 6 104 12 C98 24 92 30 84 34Z" fill={color} />
          <path d="M44 62 C64 56 78 66 74 82 C58 80 48 72 44 62Z" fill={accent} stroke={color} strokeWidth="2.5" />
          <path d="M72 44 C92 40 108 50 104 66 C88 64 78 56 72 44Z" fill={accent} stroke={color} strokeWidth="2.5" />
        </svg>
      )
    case 'diamond':
      return (
        <svg viewBox="0 0 100 90" fill="none" aria-hidden="true">
          <polygon points="24,14 76,14 94,34 50,82 6,34" fill={color} stroke={accent} strokeWidth="3" strokeLinejoin="round" />
          <polyline points="6,34 94,34" stroke={accent} strokeWidth="2.5" />
          <polyline points="24,14 36,34 50,82 64,34 76,14" stroke={accent} strokeWidth="2.5" fill="none" />
        </svg>
      )
    case 'coffee':
      return (
        <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
          <path d="M34 18 Q28 10 35 4 M50 18 Q44 10 51 4 M66 18 Q60 10 67 4" stroke={color} strokeWidth="3.5" strokeLinecap="round" opacity="0.7" />
          <path d="M72 40 H82 A10 10 0 0 1 82 62 H71" stroke={color} strokeWidth="5.5" strokeLinecap="round" />
          <path d="M22 32 H74 V60 C74 75 62 84 48 84 C34 84 22 75 22 60 Z" fill={accent} stroke={color} strokeWidth="4.5" strokeLinejoin="round" />
          <rect x="14" y="84" width="68" height="8" rx="4" fill={color} />
        </svg>
      )
    case 'camera':
      return (
        <svg viewBox="0 0 116 90" fill="none" aria-hidden="true">
          <path d="M36 22 L44 12 H72 L80 22 Z" fill={color} />
          <rect x="10" y="22" width="96" height="58" rx="12" fill={color} />
          <circle cx="58" cy="51" r="19" fill="#fffdfa" stroke={accent} strokeWidth="4.5" />
          <circle cx="58" cy="51" r="10" fill={color} />
          <circle cx="88" cy="36" r="5" fill={accent} />
        </svg>
      )
    case 'plane':
      return (
        <svg viewBox="0 0 120 88" fill="none" aria-hidden="true">
          <polygon points="10,44 110,12 82,78 52,54" fill={color} stroke={accent} strokeWidth="2.5" strokeLinejoin="round" />
          <polyline points="110,12 52,54 52,74 66,62" fill={accent} stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
      )
    case 'trophy':
      return (
        <svg viewBox="0 0 100 108" fill="none" aria-hidden="true">
          <path d="M24 22 H10 C10 42 20 50 28 50 M76 22 H90 C90 42 80 50 72 50" stroke={color} strokeWidth="5" strokeLinecap="round" />
          <path d="M24 14 H76 V42 C76 58 64 70 50 70 C36 70 24 58 24 42 Z" fill={color} />
          <rect x="44" y="70" width="12" height="16" fill={accent} />
          <rect x="28" y="86" width="44" height="12" rx="4" fill={accent} />
          <path d="M50 26 L53 35 H62 L55 41 L57 50 L50 45 L43 50 L45 41 L38 35 H47 Z" fill="#fffdfa" />
        </svg>
      )
    case 'flower':
      return (
        <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
          {[0, 60, 120, 180, 240, 300].map(angle => (
            <ellipse key={angle} cx="50" cy="24" rx="14" ry="20" fill={color} transform={`rotate(${angle} 50 50)`} opacity="0.92" />
          ))}
          <circle cx="50" cy="50" r="14" fill={accent} />
        </svg>
      )
    case 'arrow-curl':
      return (
        <svg viewBox="0 0 140 76" fill="none" aria-hidden="true">
          <path d="M12 60 C34 10 88 8 122 44" stroke={color} strokeWidth="5" strokeLinecap="round" />
          <path d="M104 42 L124 46 L118 26" stroke={accent} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'quote-mark':
      return (
        <svg viewBox="0 0 96 76" fill="none" aria-hidden="true">
          <path d="M22 66 C10 58 6 46 6 32 C6 18 16 8 30 8 C38 8 44 14 44 22 C44 30 38 35 30 35 C28 35 26 34 25 33 C24 42 29 50 38 56 Z" fill={color} />
          <path d="M70 66 C58 58 54 46 54 32 C54 18 64 8 78 8 C86 8 92 14 92 22 C92 30 86 35 78 35 C76 35 74 34 73 33 C72 42 77 50 86 56 Z" fill={color} />
        </svg>
      )
    case 'tape-cream':
    case 'tape-crimson':
    case 'tape-ochre':
    case 'tape-sage':
      return (
        <svg viewBox="0 0 160 40" preserveAspectRatio="none" fill="none" aria-hidden="true">
          <polygon points="4,2 156,0 160,12 154,20 159,30 155,39 3,37 0,27 5,18 1,9" fill={color} opacity="0.88" />
          <line x1="12" y1="9" x2="148" y2="9" stroke={accent} strokeWidth="1.5" strokeDasharray="8 6" opacity="0.65" />
          <line x1="12" y1="30" x2="148" y2="30" stroke={accent} strokeWidth="1.5" strokeDasharray="8 6" opacity="0.65" />
        </svg>
      )
    case 'tape-check':
      return (
        <svg viewBox="0 0 160 40" preserveAspectRatio="none" fill="none" aria-hidden="true">
          <defs>
            <pattern id="vs-gingham" width="16" height="16" patternUnits="userSpaceOnUse">
              <rect width="16" height="16" fill={accent} />
              <rect width="8" height="16" fill={color} opacity="0.45" />
              <rect width="16" height="8" fill={color} opacity="0.45" />
            </pattern>
          </defs>
          <polygon points="4,2 156,0 160,12 154,20 159,30 155,39 3,37 0,27 5,18 1,9" fill="url(#vs-gingham)" />
        </svg>
      )
    case 'pushpin':
      return (
        <svg viewBox="0 0 60 66" fill="none" aria-hidden="true">
          <ellipse cx="30" cy="56" rx="10" ry="4" fill="rgba(0,0,0,0.22)" />
          <line x1="30" y1="32" x2="30" y2="56" stroke="#8a827d" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="30" cy="22" r="16" fill={color} />
          <circle cx="24" cy="16" r="5" fill={accent} opacity="0.65" />
        </svg>
      )
    case 'paperclip':
      return (
        <svg viewBox="0 0 56 96" fill="none" aria-hidden="true">
          <path
            d="M36 22 V66 C36 78 16 78 16 66 V20 C16 8 44 8 44 20 V72 C44 88 8 88 8 72 V32"
            stroke={color}
            strokeWidth="4.5"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      )
    case 'stamp-dream':
      return (
        <svg viewBox="0 0 140 140" fill="none" aria-hidden="true">
          <circle cx="70" cy="70" r="62" stroke={color} strokeWidth="3.5" strokeDasharray="7 5" fill="rgba(255,253,250,0.14)" />
          <circle cx="70" cy="70" r="50" stroke={color} strokeWidth="2" />
          <text x="70" y="64" textAnchor="middle" fill={color} fontSize="18" fontWeight="800" letterSpacing="2">DREAM</text>
          <text x="70" y="88" textAnchor="middle" fill={color} fontSize="22" fontWeight="800" letterSpacing="3">BIG</text>
        </svg>
      )
    case 'stamp-focus':
      return (
        <svg viewBox="0 0 140 140" fill="none" aria-hidden="true">
          <circle cx="70" cy="70" r="62" fill={color} />
          <circle cx="70" cy="70" r="52" stroke={accent} strokeWidth="2" strokeDasharray="5 5" />
          <text x="70" y="64" textAnchor="middle" fill={accent} fontSize="14" fontWeight="700" letterSpacing="2.5">STAY</text>
          <text x="70" y="84" textAnchor="middle" fill={accent} fontSize="14" fontWeight="800" letterSpacing="1.6">FOCUSED</text>
        </svg>
      )
    case 'stamp-era':
      return (
        <svg viewBox="0 0 176 80" fill="none" aria-hidden="true">
          <rect x="4" y="4" width="168" height="72" rx="36" fill={color} />
          <rect x="12" y="12" width="152" height="56" rx="28" stroke={accent} strokeWidth="1.5" strokeDasharray="5 4" />
          <text x="88" y="46" textAnchor="middle" fill={accent} fontSize="16" fontWeight="800" letterSpacing="2">NEW CHAPTER</text>
        </svg>
      )
    case 'stamp-yes':
      return (
        <svg viewBox="0 0 160 66" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="154" height="60" rx="10" fill={color} stroke={accent} strokeWidth="2.5" />
          <text x="80" y="40" textAnchor="middle" fill={accent} fontSize="18" fontWeight="800" letterSpacing="3">PRIORITY</text>
        </svg>
      )
    case 'stamp-check':
      return (
        <svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
          <circle cx="48" cy="48" r="42" fill={color} />
          <circle cx="48" cy="48" r="34" stroke={accent} strokeWidth="2" strokeDasharray="4 4" />
          <polyline points="28,50 42,64 68,34" stroke={accent} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'stamp-2026':
      return (
        <svg viewBox="0 0 168 82" fill="none" aria-hidden="true">
          <rect x="4" y="4" width="160" height="74" rx="12" fill="none" stroke={color} strokeWidth="4" />
          <rect x="11" y="11" width="146" height="60" rx="8" fill={color} />
          <text x="84" y="42" textAnchor="middle" fill={accent} fontSize="24" fontWeight="800" letterSpacing="4">2026</text>
          <text x="84" y="60" textAnchor="middle" fill={accent} fontSize="9.5" fontWeight="700" letterSpacing="3" opacity="0.88">VISION</text>
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
          <circle cx="50" cy="50" r="38" fill={color} />
          <circle cx="50" cy="50" r="20" fill={accent} />
        </svg>
      )
  }
}

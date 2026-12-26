import type { VisionCard } from '../../types'

export type VisionElementKind = 'text' | 'image' | 'sticker' | 'shape' | 'note' | 'card'
export type VisionImageFrame = 'plain' | 'rounded' | 'polaroid' | 'circle' | 'arch' | 'taped'
export type VisionFontFamily = 'serif' | 'sans' | 'script' | 'mono'
export type VisionPattern =
  | 'none'
  | 'dots'
  | 'grid'
  | 'lined'
  | 'linen'
  | 'checkers'
  | 'diagonal'

export type VisionShapeKind =
  | 'rect'
  | 'pill'
  | 'circle'
  | 'arch'
  | 'diamond'
  | 'banner'
  | 'line'

export type VisionElement = {
  id: string
  kind: VisionElementKind
  x: number
  y: number
  width: number
  height: number
  rotation: number
  opacity: number
  flipX?: boolean
  locked?: boolean
  hidden?: boolean
  label?: string
  // Text / Note / Card fields
  text?: string
  subtext?: string
  kicker?: string
  fontFamily?: VisionFontFamily
  fontSize?: number
  fontWeight?: 400 | 600 | 700
  italic?: boolean
  uppercase?: boolean
  align?: 'left' | 'center' | 'right'
  color?: string
  bgColor?: string
  accentColor?: string
  borderColor?: string
  borderWidth?: number
  radius?: number
  shadow?: boolean
  // Image fields
  src?: string
  frame?: VisionImageFrame
  caption?: string
  fit?: 'cover' | 'contain'
  // Sticker / Shape fields
  stickerId?: string
  shapeKind?: VisionShapeKind
}

export type VisionBackground = {
  type: 'solid' | 'gradient' | 'image'
  color: string
  gradient?: string
  imageUrl?: string
  pattern: VisionPattern
  patternColor?: string
  overlay?: number
}

export type VisionBoard = {
  id: string
  name: string
  width: number
  height: number
  background: VisionBackground
  elements: VisionElement[]
  updatedAt: number
}

export type VisionStudioDoc = {
  version: 2
  activeBoardId: string
  boards: VisionBoard[]
}

export const BOARD_SIZE_PRESETS = [
  { id: 'wide', label: 'Wide (16:10)', width: 1080, height: 675 },
  { id: 'square', label: 'Square (1:1)', width: 820, height: 820 },
  { id: 'portrait', label: 'Story (4:5)', width: 680, height: 850 },
] as const

export const FONT_FAMILY_CSS: Record<VisionFontFamily, string> = {
  serif: "'Iowan Old Style', 'Palatino Linotype', Georgia, serif",
  sans: "'DM Sans', 'Segoe UI', system-ui, sans-serif",
  script: "'Segoe Print', 'Bradley Hand', 'Brush Script MT', Georgia, italic, cursive",
  mono: "ui-monospace, 'SFMono-Regular', Menlo, monospace",
}

export const SOLID_BACKGROUNDS = [
  { id: 'cream', label: 'Warm Cream', color: '#f8f3ea', patternColor: 'rgba(60,44,34,0.12)' },
  { id: 'paper', label: 'Editorial White', color: '#fffdfa', patternColor: 'rgba(26,24,23,0.10)' },
  { id: 'obsidian', label: 'Obsidian', color: '#141314', patternColor: 'rgba(255,255,255,0.11)' },
  { id: 'crimson', label: 'Crimson Velvet', color: '#5d171c', patternColor: 'rgba(255,244,230,0.13)' },
  { id: 'espresso', label: 'Espresso', color: '#2b1e17', patternColor: 'rgba(245,232,212,0.12)' },
  { id: 'blush', label: 'Dusty Blush', color: '#f4e4e4', patternColor: 'rgba(130,60,65,0.13)' },
  { id: 'sage', label: 'Soft Linen', color: '#e9ede2', patternColor: 'rgba(64,84,52,0.13)' },
  { id: 'ochre', label: 'Butter Ochre', color: '#f7eccb', patternColor: 'rgba(130,90,10,0.13)' },
  { id: 'sand', label: 'Warm Sand', color: '#ebe1d3', patternColor: 'rgba(70,52,38,0.12)' },
  { id: 'slate', label: 'Charcoal Slate', color: '#23272c', patternColor: 'rgba(255,255,255,0.10)' },
]

export const GRADIENT_BACKGROUNDS = [
  { id: 'sunrise', label: 'Editorial Dawn', css: 'linear-gradient(135deg, #f9ede4 0%, #f5dcd8 52%, #efe4c7 100%)', color: '#f5dcd8' },
  { id: 'velvet', label: 'Midnight Crimson', css: 'linear-gradient(145deg, #161416 0%, #361317 55%, #1d1714 100%)', color: '#361317' },
  { id: 'matcha', label: 'Linen & Sage', css: 'linear-gradient(135deg, #f4f3ea 0%, #e1e8d9 55%, #f2ece0 100%)', color: '#e1e8d9' },
  { id: 'mocha', label: 'Espresso Haze', css: 'linear-gradient(140deg, #2d2018 0%, #4b3326 50%, #1c1512 100%)', color: '#4b3326' },
  { id: 'cherry', label: 'Berry Paper', css: 'linear-gradient(135deg, #f6e7eb 0%, #ecd4db 50%, #f5ede0 100%)', color: '#ecd4db' },
  { id: 'goldnight', label: 'Ochre Dusk', css: 'linear-gradient(145deg, #171618 0%, #2a2417 58%, #413215 100%)', color: '#2a2417' },
  { id: 'rose', label: 'Soft Rose', css: 'linear-gradient(135deg, #fbeeee 0%, #f2d5d4 100%)', color: '#f2d5d4' },
  { id: 'paperwarm', label: 'Atelier Cream', css: 'linear-gradient(180deg, #fcfaf5 0%, #efe6d7 100%)', color: '#efe6d7' },
]

export const PATTERN_OPTIONS: { id: VisionPattern; label: string }[] = [
  { id: 'none', label: 'Smooth' },
  { id: 'dots', label: 'Dot Grid' },
  { id: 'grid', label: 'Graph Grid' },
  { id: 'lined', label: 'Notebook' },
  { id: 'linen', label: 'Linen' },
  { id: 'checkers', label: 'Gingham' },
  { id: 'diagonal', label: 'Stripes' },
]

export const COLOR_SWATCHES = [
  '#1a1817',
  '#fffdfa',
  '#b8292f',
  '#d9a416',
  '#a8543d',
  '#526344',
  '#8e4252',
  '#46352b',
  '#e8c7c8',
  '#f7eccb',
  '#e1e8d9',
  '#d9c6b0',
]

export type VisionStickerMeta = {
  id: string
  label: string
  category: 'icons' | 'tapes' | 'badges'
  defaultColor: string
  defaultAccent?: string
  defaultWidth: number
  defaultHeight: number
}

export const STICKER_CATALOG: VisionStickerMeta[] = [
  // Icons & illustrations
  { id: 'sparkle', label: 'Sparkle', category: 'icons', defaultColor: '#d9a416', defaultAccent: '#b8292f', defaultWidth: 84, defaultHeight: 84 },
  { id: 'starburst', label: 'Starburst', category: 'icons', defaultColor: '#b8292f', defaultAccent: '#f7eccb', defaultWidth: 96, defaultHeight: 96 },
  { id: 'lotus', label: 'Lotus', category: 'icons', defaultColor: '#b8292f', defaultAccent: '#f4e4e4', defaultWidth: 108, defaultHeight: 90 },
  { id: 'heart', label: 'Heart', category: 'icons', defaultColor: '#b8292f', defaultAccent: '#f9eded', defaultWidth: 86, defaultHeight: 82 },
  { id: 'crown', label: 'Crown', category: 'icons', defaultColor: '#d9a416', defaultAccent: '#8c6405', defaultWidth: 100, defaultHeight: 74 },
  { id: 'sun', label: 'Sun', category: 'icons', defaultColor: '#d9a416', defaultAccent: '#f7eccb', defaultWidth: 98, defaultHeight: 98 },
  { id: 'moon', label: 'Moon', category: 'icons', defaultColor: '#d9a416', defaultAccent: '#f4f1ec', defaultWidth: 86, defaultHeight: 86 },
  { id: 'flame', label: 'Flame', category: 'icons', defaultColor: '#b8292f', defaultAccent: '#d9a416', defaultWidth: 80, defaultHeight: 96 },
  { id: 'butterfly', label: 'Butterfly', category: 'icons', defaultColor: '#8e4252', defaultAccent: '#f5eaed', defaultWidth: 104, defaultHeight: 84 },
  { id: 'compass', label: 'Compass', category: 'icons', defaultColor: '#1a1817', defaultAccent: '#b8292f', defaultWidth: 96, defaultHeight: 96 },
  { id: 'bow', label: 'Ribbon Bow', category: 'icons', defaultColor: '#b8292f', defaultAccent: '#e8c7c8', defaultWidth: 112, defaultHeight: 76 },
  { id: 'leaf', label: 'Olive Branch', category: 'icons', defaultColor: '#526344', defaultAccent: '#e1e8d9', defaultWidth: 112, defaultHeight: 86 },
  { id: 'diamond', label: 'Gem', category: 'icons', defaultColor: '#d9a416', defaultAccent: '#fffdfa', defaultWidth: 88, defaultHeight: 82 },
  { id: 'coffee', label: 'Coffee Cup', category: 'icons', defaultColor: '#a8543d', defaultAccent: '#f7f1e8', defaultWidth: 92, defaultHeight: 92 },
  { id: 'camera', label: 'Camera', category: 'icons', defaultColor: '#1a1817', defaultAccent: '#d9a416', defaultWidth: 104, defaultHeight: 82 },
  { id: 'plane', label: 'Paper Plane', category: 'icons', defaultColor: '#b8292f', defaultAccent: '#f8f3ea', defaultWidth: 104, defaultHeight: 80 },
  { id: 'trophy', label: 'Trophy', category: 'icons', defaultColor: '#d9a416', defaultAccent: '#8c6405', defaultWidth: 88, defaultHeight: 96 },
  { id: 'flower', label: 'Blossom', category: 'icons', defaultColor: '#b8292f', defaultAccent: '#d9a416', defaultWidth: 92, defaultHeight: 92 },
  { id: 'arrow-curl', label: 'Curved Arrow', category: 'icons', defaultColor: '#1a1817', defaultAccent: '#b8292f', defaultWidth: 120, defaultHeight: 68 },
  { id: 'quote-mark', label: 'Quote Marks', category: 'icons', defaultColor: '#b8292f', defaultAccent: '#e8c7c8', defaultWidth: 82, defaultHeight: 66 },
  // Washi tapes & pins
  { id: 'tape-cream', label: 'Cream Washi', category: 'tapes', defaultColor: '#e9dec8', defaultAccent: '#cbba9c', defaultWidth: 140, defaultHeight: 36 },
  { id: 'tape-crimson', label: 'Crimson Tape', category: 'tapes', defaultColor: '#b8292f', defaultAccent: '#f9eded', defaultWidth: 140, defaultHeight: 36 },
  { id: 'tape-ochre', label: 'Ochre Tape', category: 'tapes', defaultColor: '#dfb84b', defaultAccent: '#fff6da', defaultWidth: 140, defaultHeight: 36 },
  { id: 'tape-sage', label: 'Linen Tape', category: 'tapes', defaultColor: '#8d9c7e', defaultAccent: '#eef1e9', defaultWidth: 140, defaultHeight: 36 },
  { id: 'tape-check', label: 'Gingham Tape', category: 'tapes', defaultColor: '#8e4252', defaultAccent: '#f5eaed', defaultWidth: 146, defaultHeight: 36 },
  { id: 'pushpin', label: 'Pushpin', category: 'tapes', defaultColor: '#b8292f', defaultAccent: '#f4f1ec', defaultWidth: 52, defaultHeight: 58 },
  { id: 'paperclip', label: 'Paperclip', category: 'tapes', defaultColor: '#46352b', defaultAccent: '#d3c9bb', defaultWidth: 52, defaultHeight: 82 },
  // Stamp badges
  { id: 'stamp-dream', label: 'DREAM BIG', category: 'badges', defaultColor: '#b8292f', defaultAccent: '#fffdfa', defaultWidth: 132, defaultHeight: 132 },
  { id: 'stamp-focus', label: 'STAY FOCUSED', category: 'badges', defaultColor: '#1a1817', defaultAccent: '#e2b53b', defaultWidth: 132, defaultHeight: 132 },
  { id: 'stamp-era', label: 'NEW CHAPTER', category: 'badges', defaultColor: '#526344', defaultAccent: '#f4f3ee', defaultWidth: 146, defaultHeight: 74 },
  { id: 'stamp-yes', label: 'PRIORITY', category: 'badges', defaultColor: '#d9a416', defaultAccent: '#1a1817', defaultWidth: 138, defaultHeight: 62 },
  { id: 'stamp-check', label: 'Done Seal', category: 'badges', defaultColor: '#b8292f', defaultAccent: '#fffdfa', defaultWidth: 88, defaultHeight: 88 },
  { id: 'stamp-2026', label: '2026 Stamp', category: 'badges', defaultColor: '#1a1817', defaultAccent: '#f8f3ea', defaultWidth: 146, defaultHeight: 76 },
]

export function makeElementId(prefix = 'el') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

export function getBackgroundStyle(bg: VisionBackground): React.CSSProperties {
  const base: React.CSSProperties = {
    backgroundColor: bg.color || '#f8f3ea',
  }
  const layers: string[] = []
  const sizes: string[] = []

  const patColor = bg.patternColor || 'rgba(40,30,22,0.12)'
  if (bg.pattern === 'dots') {
    layers.push(`radial-gradient(${patColor} 1.35px, transparent 1.35px)`)
    sizes.push('24px 24px')
  } else if (bg.pattern === 'grid') {
    layers.push(`linear-gradient(${patColor} 1px, transparent 1px)`)
    layers.push(`linear-gradient(90deg, ${patColor} 1px, transparent 1px)`)
    sizes.push('32px 32px', '32px 32px')
  } else if (bg.pattern === 'lined') {
    layers.push(`linear-gradient(${patColor} 1px, transparent 1px)`)
    sizes.push('100% 34px')
  } else if (bg.pattern === 'linen') {
    layers.push(`repeating-linear-gradient(0deg, ${patColor} 0 1px, transparent 1px 6px)`)
    layers.push(`repeating-linear-gradient(90deg, ${patColor} 0 1px, transparent 1px 6px)`)
    sizes.push('6px 6px', '6px 6px')
  } else if (bg.pattern === 'checkers') {
    layers.push(`linear-gradient(45deg, ${patColor} 25%, transparent 25%, transparent 75%, ${patColor} 75%)`)
    layers.push(`linear-gradient(45deg, ${patColor} 25%, transparent 25%, transparent 75%, ${patColor} 75%)`)
    sizes.push('44px 44px', '44px 44px')
    base.backgroundPosition = '0 0, 22px 22px'
  } else if (bg.pattern === 'diagonal') {
    layers.push(`repeating-linear-gradient(-45deg, ${patColor} 0 2px, transparent 2px 18px)`)
    sizes.push('100% 100%')
  }

  if (bg.type === 'gradient' && bg.gradient) {
    layers.push(bg.gradient)
    sizes.push('cover')
  }

  if (layers.length) {
    base.backgroundImage = layers.join(', ')
    base.backgroundSize = sizes.join(', ')
  }
  return base
}

export function cardsToElements(cards: VisionCard[]): VisionElement[] {
  const palette = [
    { bg: '#fffdfa', accent: '#b8292f', ink: '#1a1817' },
    { bg: '#f7eccb', accent: '#8c6405', ink: '#2b1f18' },
    { bg: '#f5e9e7', accent: '#8e4252', ink: '#2b1f18' },
    { bg: '#e9ede2', accent: '#526344', ink: '#22261e' },
  ]
  const elements: VisionElement[] = [
    {
      id: makeElementId('txt'),
      kind: 'text',
      label: 'Board Title',
      x: 64,
      y: 44,
      width: 620,
      height: 84,
      rotation: 0,
      opacity: 1,
      text: 'My Vision Board',
      fontFamily: 'serif',
      fontSize: 58,
      fontWeight: 600,
      align: 'left',
      color: '#1a1817',
    },
    {
      id: makeElementId('txt'),
      kind: 'text',
      label: 'Subtitle',
      x: 66,
      y: 126,
      width: 520,
      height: 36,
      rotation: 0,
      opacity: 0.78,
      text: 'Small intentions, clear direction, and things worth building.',
      fontFamily: 'sans',
      fontSize: 16,
      fontWeight: 400,
      align: 'left',
      color: '#615953',
    },
    {
      id: makeElementId('stk'),
      kind: 'sticker',
      label: 'Sparkle',
      stickerId: 'sparkle',
      x: 912,
      y: 46,
      width: 82,
      height: 82,
      rotation: 12,
      opacity: 1,
      color: '#d9a416',
      accentColor: '#b8292f',
    },
  ]

  cards.forEach((card, index) => {
    const tone = palette[index % palette.length]
    const col = index % 3
    const row = Math.floor(index / 3)
    const x = 64 + col * 324
    const y = 196 + row * 238
    const rot = index % 3 === 0 ? -1.4 : index % 3 === 1 ? 0.9 : 1.5
    elements.push({
      id: `legacy-${card.id}`,
      kind: 'card',
      label: card.title,
      x,
      y,
      width: 296,
      height: 204,
      rotation: rot,
      opacity: 1,
      kicker: card.area,
      text: card.title,
      subtext: card.note,
      fontFamily: 'serif',
      fontSize: 24,
      fontWeight: 600,
      color: tone.ink,
      bgColor: tone.bg,
      accentColor: tone.accent,
      borderColor: 'rgba(26,24,23,0.09)',
      borderWidth: 1,
      radius: 16,
      shadow: true,
    })
    if (index === 0) {
      elements.push({
        id: makeElementId('stk'),
        kind: 'sticker',
        label: 'Cream Washi',
        stickerId: 'tape-cream',
        x: x + 84,
        y: y - 16,
        width: 128,
        height: 32,
        rotation: -4,
        opacity: 0.92,
        color: '#e9dec8',
        accentColor: '#cbba9c',
      })
    }
  })

  return elements
}

export const BOARD_TEMPLATES: {
  id: string
  name: string
  description: string
  background: VisionBackground
  buildElements: () => VisionElement[]
}[] = [
  {
    id: 'blank',
    name: 'Blank Canvas',
    description: 'Start fresh with a clean textured paper backdrop.',
    background: { type: 'solid', color: '#f8f3ea', pattern: 'dots', patternColor: 'rgba(60,44,34,0.11)' },
    buildElements: () => [],
  },
  {
    id: 'collage-2026',
    name: 'Editorial Collage',
    description: 'Magazine headline, pinned notes, washi tape & stamp.',
    background: { type: 'gradient', color: '#f5dcd8', gradient: 'linear-gradient(135deg, #f9ede4 0%, #f4e2de 52%, #efe4c7 100%)', pattern: 'none' },
    buildElements: () => [
      {
        id: makeElementId('shape'),
        kind: 'shape',
        label: 'Accent Band',
        shapeKind: 'rect',
        x: 56,
        y: 54,
        width: 968,
        height: 566,
        rotation: 0,
        opacity: 0.55,
        bgColor: '#fffdfa',
        borderColor: 'rgba(26,24,23,0.08)',
        borderWidth: 1,
        radius: 24,
      },
      {
        id: makeElementId('txt'),
        kind: 'text',
        label: 'Headline',
        x: 92,
        y: 88,
        width: 580,
        height: 92,
        rotation: 0,
        opacity: 1,
        text: 'Becoming my favorite self',
        fontFamily: 'serif',
        fontSize: 52,
        fontWeight: 600,
        align: 'left',
        color: '#1a1817',
      },
      {
        id: makeElementId('stk'),
        kind: 'sticker',
        label: 'Stamp',
        stickerId: 'stamp-2026',
        x: 846,
        y: 88,
        width: 142,
        height: 74,
        rotation: 7,
        opacity: 1,
        color: '#b8292f',
        accentColor: '#fffdfa',
      },
      {
        id: makeElementId('note'),
        kind: 'note',
        label: 'Morning Ritual',
        x: 92,
        y: 230,
        width: 264,
        height: 210,
        rotation: -2.2,
        opacity: 1,
        kicker: 'MORNING',
        text: 'Slow mornings, sunlight, water, and 10 quiet pages before checking my phone.',
        fontFamily: 'sans',
        fontSize: 16,
        color: '#2b1f18',
        bgColor: '#f7eccb',
        accentColor: '#8c6405',
        radius: 6,
        shadow: true,
      },
      {
        id: makeElementId('stk'),
        kind: 'sticker',
        label: 'Pushpin',
        stickerId: 'pushpin',
        x: 202,
        y: 208,
        width: 44,
        height: 50,
        rotation: -6,
        opacity: 1,
        color: '#b8292f',
        accentColor: '#fffdfa',
      },
      {
        id: makeElementId('card'),
        kind: 'card',
        label: 'Creative Life',
        x: 404,
        y: 220,
        width: 294,
        height: 216,
        rotation: 1.4,
        opacity: 1,
        kicker: 'CAREER & CRAFT',
        text: 'Build work I am genuinely proud of.',
        subtext: 'Ship consistently, stay curious, keep learning in public.',
        fontFamily: 'serif',
        fontSize: 25,
        fontWeight: 600,
        color: '#1a1817',
        bgColor: '#fffdfa',
        accentColor: '#b8292f',
        borderColor: '#e4ddd2',
        borderWidth: 1,
        radius: 16,
        shadow: true,
      },
      {
        id: makeElementId('note'),
        kind: 'note',
        label: 'Health & Peace',
        x: 734,
        y: 238,
        width: 254,
        height: 204,
        rotation: -1.3,
        opacity: 1,
        kicker: 'WELLBEING',
        text: 'Move my body gently, protect my sleep, and keep my circle warm.',
        fontFamily: 'sans',
        fontSize: 16,
        color: '#22261e',
        bgColor: '#e1e8d9',
        accentColor: '#526344',
        radius: 6,
        shadow: true,
      },
      {
        id: makeElementId('stk'),
        kind: 'sticker',
        label: 'Washi Tape',
        stickerId: 'tape-cream',
        x: 794,
        y: 220,
        width: 128,
        height: 32,
        rotation: 4,
        opacity: 0.92,
        color: '#e9dec8',
        accentColor: '#cbba9c',
      },
      {
        id: makeElementId('txt'),
        kind: 'text',
        label: 'Quote',
        x: 200,
        y: 506,
        width: 680,
        height: 62,
        rotation: 0,
        opacity: 0.92,
        text: '“Small steady days build the life I picture.”',
        fontFamily: 'serif',
        fontSize: 28,
        italic: true,
        align: 'center',
        color: '#5d171c',
      },
      {
        id: makeElementId('stk'),
        kind: 'sticker',
        label: 'Lotus',
        stickerId: 'lotus',
        x: 92,
        y: 492,
        width: 96,
        height: 78,
        rotation: -8,
        opacity: 0.95,
        color: '#b8292f',
        accentColor: '#f4e4e4',
      },
    ],
  },
  {
    id: 'midnight-bold',
    name: 'Crimson Dark Poster',
    description: 'High-contrast obsidian, gold & crimson affirmation board.',
    background: { type: 'gradient', color: '#141314', gradient: 'linear-gradient(145deg, #121112 0%, #341115 55%, #171514 100%)', pattern: 'dots', patternColor: 'rgba(255,255,255,0.08)' },
    buildElements: () => [
      {
        id: makeElementId('stk'),
        kind: 'sticker',
        label: 'Starburst',
        stickerId: 'starburst',
        x: 494,
        y: 66,
        width: 92,
        height: 92,
        rotation: 0,
        opacity: 1,
        color: '#e2b53b',
        accentColor: '#141314',
      },
      {
        id: makeElementId('txt'),
        kind: 'text',
        label: 'Eyebrow',
        x: 340,
        y: 186,
        width: 400,
        height: 30,
        rotation: 0,
        opacity: 0.9,
        text: 'THIS SEASON’S DIRECTION',
        fontFamily: 'sans',
        fontSize: 13,
        fontWeight: 700,
        uppercase: true,
        align: 'center',
        color: '#e2b53b',
      },
      {
        id: makeElementId('txt'),
        kind: 'text',
        label: 'Hero Statement',
        x: 110,
        y: 230,
        width: 860,
        height: 150,
        rotation: 0,
        opacity: 1,
        text: 'Discipline, grace,\nand bold momentum.',
        fontFamily: 'serif',
        fontSize: 66,
        fontWeight: 600,
        align: 'center',
        color: '#f4f1ec',
      },
      {
        id: makeElementId('shape'),
        kind: 'shape',
        label: 'Gold Divider',
        shapeKind: 'line',
        x: 420,
        y: 410,
        width: 240,
        height: 6,
        rotation: 0,
        opacity: 0.9,
        bgColor: '#e2b53b',
        radius: 99,
      },
      {
        id: makeElementId('card'),
        kind: 'card',
        label: 'Focus Pill 1',
        x: 120,
        y: 454,
        width: 260,
        height: 128,
        rotation: 0,
        opacity: 1,
        kicker: '01 · HEALTH',
        text: 'Strong & rested',
        subtext: 'Daily movement and real sleep.',
        fontFamily: 'serif',
        fontSize: 22,
        color: '#f4f1ec',
        bgColor: '#201a1b',
        accentColor: '#e2b53b',
        borderColor: 'rgba(226,181,59,0.34)',
        borderWidth: 1,
        radius: 14,
      },
      {
        id: makeElementId('card'),
        kind: 'card',
        label: 'Focus Pill 2',
        x: 410,
        y: 454,
        width: 260,
        height: 128,
        rotation: 0,
        opacity: 1,
        kicker: '02 · WORK',
        text: 'Deep craft',
        subtext: 'One meaningful priority every day.',
        fontFamily: 'serif',
        fontSize: 22,
        color: '#f4f1ec',
        bgColor: '#201a1b',
        accentColor: '#ee7d80',
        borderColor: 'rgba(201,59,63,0.42)',
        borderWidth: 1,
        radius: 14,
      },
      {
        id: makeElementId('card'),
        kind: 'card',
        label: 'Focus Pill 3',
        x: 700,
        y: 454,
        width: 260,
        height: 128,
        rotation: 0,
        opacity: 1,
        kicker: '03 · LIFE',
        text: 'Real joy',
        subtext: 'Good books, trips, and people I love.',
        fontFamily: 'serif',
        fontSize: 22,
        color: '#f4f1ec',
        bgColor: '#201a1b',
        accentColor: '#e2b53b',
        borderColor: 'rgba(226,181,59,0.34)',
        borderWidth: 1,
        radius: 14,
      },
    ],
  },
  {
    id: 'scrapbook',
    name: 'Scrapbook Journal',
    description: 'Lined notebook backdrop with sticky notes & taped corners.',
    background: { type: 'solid', color: '#f7f1e8', pattern: 'lined', patternColor: 'rgba(70,53,43,0.12)' },
    buildElements: () => [
      {
        id: makeElementId('txt'),
        kind: 'text',
        label: 'Page Heading',
        x: 68,
        y: 48,
        width: 560,
        height: 76,
        rotation: -0.6,
        opacity: 1,
        text: 'Notes to my future self',
        fontFamily: 'serif',
        fontSize: 48,
        fontWeight: 600,
        align: 'left',
        color: '#2b1f18',
      },
      {
        id: makeElementId('stk'),
        kind: 'sticker',
        label: 'Ribbon Bow',
        stickerId: 'bow',
        x: 878,
        y: 44,
        width: 112,
        height: 76,
        rotation: 10,
        opacity: 1,
        color: '#a8543d',
        accentColor: '#f6ebe6',
      },
      {
        id: makeElementId('note'),
        kind: 'note',
        label: 'Note 1',
        x: 82,
        y: 170,
        width: 280,
        height: 220,
        rotation: -3,
        opacity: 1,
        kicker: 'GRATITUDE',
        text: 'Remember how far you have already come. Celebrate small wins.',
        fontFamily: 'sans',
        fontSize: 17,
        color: '#2b1f18',
        bgColor: '#f9eded',
        accentColor: '#b8292f',
        radius: 4,
        shadow: true,
      },
      {
        id: makeElementId('stk'),
        kind: 'sticker',
        label: 'Tape',
        stickerId: 'tape-check',
        x: 152,
        y: 152,
        width: 138,
        height: 34,
        rotation: 5,
        opacity: 0.9,
        color: '#8e4252',
        accentColor: '#f5eaed',
      },
      {
        id: makeElementId('note'),
        kind: 'note',
        label: 'Note 2',
        x: 416,
        y: 186,
        width: 290,
        height: 230,
        rotation: 2.1,
        opacity: 1,
        kicker: 'BUCKET LIST',
        text: 'Take a solo weekend trip.\nFill one journal front to back.\nLearn a recipe by heart.',
        fontFamily: 'sans',
        fontSize: 16,
        color: '#2b1f18',
        bgColor: '#fffdfa',
        accentColor: '#a8543d',
        radius: 4,
        shadow: true,
      },
      {
        id: makeElementId('stk'),
        kind: 'sticker',
        label: 'Paperclip',
        stickerId: 'paperclip',
        x: 530,
        y: 154,
        width: 44,
        height: 68,
        rotation: 6,
        opacity: 1,
        color: '#46352b',
        accentColor: '#d3c9bb',
      },
      {
        id: makeElementId('note'),
        kind: 'note',
        label: 'Note 3',
        x: 748,
        y: 224,
        width: 260,
        height: 210,
        rotation: -1.8,
        opacity: 1,
        kicker: 'MANTRA',
        text: 'Calm energy attracts good things.',
        fontFamily: 'serif',
        fontSize: 25,
        italic: true,
        color: '#22261e',
        bgColor: '#e9ede2',
        accentColor: '#526344',
        radius: 4,
        shadow: true,
      },
      {
        id: makeElementId('stk'),
        kind: 'sticker',
        label: 'Olive Branch',
        stickerId: 'leaf',
        x: 86,
        y: 468,
        width: 118,
        height: 90,
        rotation: -12,
        opacity: 0.9,
        color: '#526344',
        accentColor: '#e1e8d9',
      },
      {
        id: makeElementId('stk'),
        kind: 'sticker',
        label: 'Coffee',
        stickerId: 'coffee',
        x: 896,
        y: 492,
        width: 96,
        height: 96,
        rotation: 8,
        opacity: 0.95,
        color: '#a8543d',
        accentColor: '#fffdfa',
      },
      {
        id: makeElementId('stk'),
        kind: 'sticker',
        label: 'Dream Stamp',
        stickerId: 'stamp-dream',
        x: 472,
        y: 474,
        width: 128,
        height: 128,
        rotation: -10,
        opacity: 0.92,
        color: '#b8292f',
        accentColor: '#fffdfa',
      },
    ],
  },
]

export function createInitialStudioDoc(legacyCards: VisionCard[]): VisionStudioDoc {
  const board: VisionBoard = {
    id: 'board-main',
    name: 'My Vision Board',
    width: 1080,
    height: 675,
    background: {
      type: 'solid',
      color: '#f8f3ea',
      pattern: 'dots',
      patternColor: 'rgba(60,44,34,0.12)',
    },
    elements: cardsToElements(legacyCards),
    updatedAt: Date.now(),
  }
  return {
    version: 2,
    activeBoardId: board.id,
    boards: [board],
  }
}

export function loadVisionStudioDoc(raw: unknown, fallbackCards: VisionCard[]): VisionStudioDoc {
  if (raw && typeof raw === 'object' && 'version' in raw && (raw as VisionStudioDoc).version === 2) {
    const doc = raw as VisionStudioDoc
    if (Array.isArray(doc.boards) && doc.boards.length > 0) {
      const validActive = doc.boards.some(b => b.id === doc.activeBoardId)
        ? doc.activeBoardId
        : doc.boards[0].id
      return { ...doc, activeBoardId: validActive }
    }
  }
  if (Array.isArray(raw) && raw.length > 0) {
    return createInitialStudioDoc(raw as VisionCard[])
  }
  return createInitialStudioDoc(fallbackCards)
}

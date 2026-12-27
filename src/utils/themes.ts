import type { ThemePresetId } from '../types'

export type ThemePresetMeta = {
  id: ThemePresetId
  name: string
  group: 'Editorial' | 'Funk & Playful' | 'Age & Comfort'
  audience: string
  description: string
  swatch: string
  secondary: string
  lightBg: string
  darkBg: string
}

export const THEME_PRESETS: ThemePresetMeta[] = [
  // Original Editorial Pinterest Themes
  {
    id: 'crimson',
    name: 'Crimson Noir',
    group: 'Editorial',
    audience: 'Classic bold',
    description: 'Warm paper, deep ink, muted crimson & ochre.',
    swatch: '#b8292f',
    secondary: '#d9a416',
    lightBg: '#f8f6f2',
    darkBg: '#0f0f10',
  },
  {
    id: 'espresso',
    name: 'Espresso Cream',
    group: 'Editorial',
    audience: 'Cozy minimalist',
    description: 'Toasted coffee browns with warm cream parchment.',
    swatch: '#a8543d',
    secondary: '#c48d3b',
    lightBg: '#f7f1e8',
    darkBg: '#15110e',
  },
  {
    id: 'linen',
    name: 'Olive & Linen',
    group: 'Editorial',
    audience: 'Calm & mindful',
    description: 'Japandi sage olive paired with soft natural linen.',
    swatch: '#526344',
    secondary: '#b68f4b',
    lightBg: '#f4f3ee',
    darkBg: '#121410',
  },
  {
    id: 'cherry',
    name: 'Dusty Cherry',
    group: 'Editorial',
    audience: 'Magazine aesthetic',
    description: 'Soft berry tones with editorial rose paper.',
    swatch: '#8e4252',
    secondary: '#b69462',
    lightBg: '#f8f4f1',
    darkBg: '#161113',
  },
  // Funk & Playful
  {
    id: 'funk',
    name: 'Retro Funk',
    group: 'Funk & Playful',
    audience: 'Bold & groovy',
    description: 'Punchy coral-orange, mustard pop & vinyl plum dark mode.',
    swatch: '#e84c2b',
    secondary: '#e6a700',
    lightBg: '#fff8ec',
    darkBg: '#15101b',
  },
  {
    id: 'arcade',
    name: 'Neon Arcade',
    group: 'Funk & Playful',
    audience: 'Teens & students',
    description: 'Electric cobalt blue, bright amber & crisp midnight slate.',
    swatch: '#2563eb',
    secondary: '#eab308',
    lightBg: '#f2f6fc',
    darkBg: '#0c101b',
  },
  {
    id: 'pastel',
    name: 'Cloud Pastel',
    group: 'Funk & Playful',
    audience: 'Gen-Z soft aesthetic',
    description: 'Dreamy soft lavender, warm peach & airy cloud white.',
    swatch: '#7b55c7',
    secondary: '#e88a76',
    lightBg: '#f8f5fc',
    darkBg: '#14111d',
  },
  // Age & Comfort
  {
    id: 'minimal',
    name: 'Executive Calm',
    group: 'Age & Comfort',
    audience: 'Working pros (25–45)',
    description: 'Clean slate charcoal, muted brass & distraction-free white.',
    swatch: '#334155',
    secondary: '#b08938',
    lightBg: '#f6f7f5',
    darkBg: '#101214',
  },
  {
    id: 'classic',
    name: 'Classic Comfort',
    group: 'Age & Comfort',
    audience: 'Easy-read (50+)',
    description: 'Gentle forest teal, soft amber & high-contrast warm cream.',
    swatch: '#1c6962',
    secondary: '#bd7c1f',
    lightBg: '#fcf9f2',
    darkBg: '#151412',
  },
]

export const VALID_THEME_PRESETS: ThemePresetId[] = THEME_PRESETS.map(p => p.id)

export function isThemePresetId(value: string | null): value is ThemePresetId {
  return Boolean(value && VALID_THEME_PRESETS.includes(value as ThemePresetId))
}

export const TEXT_SIZE_PRESETS = [
  { id: 'sm', label: 'Small', value: 90, note: 'Compact view' },
  { id: 'md', label: 'Default', value: 100, note: 'Balanced' },
  { id: 'lg', label: 'Large', value: 112, note: 'Easier reading' },
  { id: 'xl', label: 'Extra Large', value: 125, note: 'High comfort' },
] as const

export function clampTextSize(raw: unknown): number {
  const num = Number(raw)
  if (Number.isNaN(num)) return 100
  return Math.max(85, Math.min(135, Math.round(num)))
}

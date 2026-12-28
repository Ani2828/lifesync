import type { WorldThemeId } from '../types'

export type LeagueId = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' | 'mythic'

export type LeagueInfo = {
  id: LeagueId
  name: string
  minLevel: number
  color: string
  accent: string
  glow: string
}

export const LEAGUES: LeagueInfo[] = [
  { id: 'bronze', name: 'Bronze', minLevel: 1, color: '#cd7f32', accent: '#92400e', glow: 'rgba(205, 127, 50, 0.35)' },
  { id: 'silver', name: 'Silver', minLevel: 5, color: '#cbd5e1', accent: '#475569', glow: 'rgba(203, 213, 225, 0.4)' },
  { id: 'gold', name: 'Gold', minLevel: 10, color: '#facc15', accent: '#a16207', glow: 'rgba(250, 204, 21, 0.45)' },
  { id: 'platinum', name: 'Platinum', minLevel: 20, color: '#38bdf8', accent: '#0369a1', glow: 'rgba(56, 189, 248, 0.42)' },
  { id: 'diamond', name: 'Diamond', minLevel: 35, color: '#a78bfa', accent: '#5b21b6', glow: 'rgba(167, 139, 250, 0.45)' },
  { id: 'mythic', name: 'Mythic', minLevel: 50, color: '#f43f5e', accent: '#9f1239', glow: 'rgba(244, 63, 94, 0.48)' },
]

export function getLevelFromXp(totalXp: number): number {
  return Math.floor(Math.max(0, totalXp) / 100) + 1
}

export function getLeagueForLevel(level: number): LeagueInfo {
  let current = LEAGUES[0]
  for (const league of LEAGUES) {
    if (level >= league.minLevel) current = league
  }
  return current
}

export function getNextLeague(level: number): LeagueInfo | null {
  return LEAGUES.find(l => l.minLevel > level) ?? null
}

export type TokenBreakdownItem = {
  label: string
  tokens: number
}

export type WorldStoreState = {
  ownedIds: string[]
  spent: number
  equipped: Record<string, string>
  creatureStats: Record<string, { bond: number; stage: number }>
  eggsHatched: number
}

export const WORLD_STORE_KEY = 'lifesync-world-store'
export const WORLD_CHOSEN_KEY = 'lifesync-world-chosen'
export const CELEBRATED_KEY = 'lifesync-last-celebrated'
export const WORLD_STORE_EVENT = 'lifesync-world-store-updated'

export const DEFAULT_WORLD_STORE: WorldStoreState = {
  ownedIds: [
    // Free starter items so every world feels alive from Day 1
    'du-look-base',
    'du-bg-studio',
    'du-hair-soft',
    'du-shoe-flats',
    'cr-ember',
    'cr-bg-meadow',
  ],
  spent: 0,
  equipped: {
    'du-look': 'du-look-base',
    'du-bg': 'du-bg-studio',
    'du-hair': 'du-hair-soft',
    'du-head': '',
    'du-top': '',
    'du-bottom': '',
    'du-shoe': 'du-shoe-flats',
    'du-bag': '',
    'cr-active': 'cr-ember',
    'cr-bg': 'cr-bg-meadow',
  },
  creatureStats: {
    'cr-ember': { bond: 0, stage: 1 },
  },
  eggsHatched: 0,
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export function readWorldStore(): WorldStoreState {
  const saved = readJson<Partial<WorldStoreState>>(WORLD_STORE_KEY, {})
  const owned = new Set([...DEFAULT_WORLD_STORE.ownedIds, ...(saved.ownedIds ?? [])])
  return {
    ownedIds: [...owned],
    spent: Number.isFinite(saved.spent) && (saved.spent ?? 0) >= 0 ? Math.round(saved.spent ?? 0) : 0,
    equipped: { ...DEFAULT_WORLD_STORE.equipped, ...(saved.equipped ?? {}) },
    creatureStats: { ...DEFAULT_WORLD_STORE.creatureStats, ...(saved.creatureStats ?? {}) },
    eggsHatched: saved.eggsHatched ?? 0,
  }
}

export function saveWorldStore(state: WorldStoreState) {
  try {
    localStorage.setItem(WORLD_STORE_KEY, JSON.stringify(state))
    window.dispatchEvent(new CustomEvent(WORLD_STORE_EVENT))
  } catch {
    /* ignore storage errors */
  }
}

/**
 * Computes spendable Tokens strictly from real logged LifeSync data.
 * Never fabricates activity; missed days never reduce earned tokens.
 */
export function computeTokenEconomy(totalXp: number): {
  earned: number
  spent: number
  balance: number
  breakdown: TokenBreakdownItem[]
} {
  const tasks = readJson<Array<{ done?: boolean }>>('lifesync-tasks', [])
  const tasksDone = tasks.filter(t => t.done).length
  const taskTokens = tasksDone * 10

  const habits = readJson<Array<{ completedDates?: string[] }>>('lifesync-habits', [])
  const habitChecks = habits.reduce((sum, h) => sum + (h.completedDates?.length ?? 0), 0)
  const habitTokens = habitChecks * 15

  const stepsMap = readJson<Record<string, { value?: number }>>('lifesync-steps', {})
  const totalSteps = Object.values(stepsMap).reduce((sum, v) => sum + (v?.value ?? 0), 0)
  const stepTokens = Math.floor(totalSteps / 200)

  const wellness = readJson<Array<{ water?: number; sleep?: number; movement?: number }>>('lifesync-wellness', [])
  const waterTotal = wellness.reduce((sum, w) => sum + (w.water ?? 0), 0)
  const sleepNights = wellness.filter(w => (w.sleep ?? 0) >= 6).length
  const moveBlocks = Math.floor(wellness.reduce((sum, w) => sum + (w.movement ?? 0), 0) / 10)
  const wellnessTokens = waterTotal * 2 + sleepNights * 10 + moveBlocks * 5

  const readingLogs = readJson<Record<string, number>>('lifesync-reading-logs', {})
  const pagesRead = Object.values(readingLogs).reduce((sum, n) => sum + (Number.isFinite(n) ? n : 0), 0)
  const readingTokens = pagesRead * 2

  const notes = readJson<unknown[]>('lifesync-growth-notes', [])
  const journalTokens = notes.length * 20

  const moodHistory = readJson<Record<string, string>>('lifesync-mood-history', {})
  const moodTokens = Object.values(moodHistory).filter(Boolean).length * 5

  const sharedGoals = readJson<Array<{ progress?: number }>>('lifesync-shared-goals', [])
  const goalCheckins = sharedGoals.reduce((sum, g) => sum + (g.progress ?? 0), 0)
  const goalTokens = goalCheckins * 15

  const level = getLevelFromXp(totalXp)
  const levelBonusTokens = Math.max(0, level - 1) * 50

  const breakdown: TokenBreakdownItem[] = [
    { label: 'Tasks', tokens: taskTokens },
    { label: 'Habits', tokens: habitTokens },
    { label: 'Steps', tokens: stepTokens },
    { label: 'Wellness', tokens: wellnessTokens },
    { label: 'Reading', tokens: readingTokens },
    { label: 'Journal', tokens: journalTokens },
    { label: 'Mood', tokens: moodTokens },
    { label: 'Shared goals', tokens: goalTokens },
    { label: 'Level bonuses', tokens: levelBonusTokens },
  ]

  const earned = breakdown.reduce((sum, item) => sum + item.tokens, 0)
  const store = readWorldStore()
  const balance = Math.max(0, earned - store.spent)
  return { earned, spent: store.spent, balance, breakdown }
}

/** Catalog for Flagship World #1: Dress-Up Room (top-to-bottom styling) */
export type DressUpSlot = 'look' | 'hair' | 'head' | 'top' | 'bottom' | 'shoe' | 'bag' | 'bg'

export type DressUpItem = {
  id: string
  slot: DressUpSlot
  name: string
  price: number
  rarity: 'Starter' | 'Classic' | 'Chic' | 'Luxe'
  swatch?: string
  image?: string
  tag?: string
}

export const DRESSUP_SLOT_LABELS: { id: DressUpSlot; label: string }[] = [
  { id: 'look', label: 'Outfits' },
  { id: 'hair', label: 'Hair' },
  { id: 'head', label: 'Headwear' },
  { id: 'top', label: 'Tops' },
  { id: 'bottom', label: 'Bottoms' },
  { id: 'shoe', label: 'Shoes' },
  { id: 'bag', label: 'Bags' },
  { id: 'bg', label: 'Room' },
]

export const DRESSUP_CATALOG: DressUpItem[] = [
  // Full 3D Styled Looks
  { id: 'du-look-base', slot: 'look', name: 'Studio Basics', price: 0, rarity: 'Starter', image: '/worlds/dressup-base.webp', tag: 'Default look' },
  { id: 'du-look-street', slot: 'look', name: 'Street Chic Set', price: 180, rarity: 'Chic', image: '/worlds/dressup-street.webp', tag: 'Cardigan · Wide jeans · Tote' },
  { id: 'du-look-glam', slot: 'look', name: 'Rose Satin Gala', price: 320, rarity: 'Luxe', image: '/worlds/dressup-glam.webp', tag: 'Satin midi · Pearl clip · Heels' },

  // Hair
  { id: 'du-hair-soft', slot: 'hair', name: 'Soft Waves', price: 0, rarity: 'Starter', swatch: '#7a523c' },
  { id: 'du-hair-ponytail', slot: 'hair', name: 'High Ponytail', price: 45, rarity: 'Classic', swatch: '#593725' },
  { id: 'du-hair-honey', slot: 'hair', name: 'Honey Highlights', price: 70, rarity: 'Chic', swatch: '#c59257' },
  { id: 'du-hair-espresso', slot: 'hair', name: 'Espresso Bob', price: 95, rarity: 'Luxe', swatch: '#2b1d17' },

  // Headwear / Accessories
  { id: 'du-head-pearl', slot: 'head', name: 'Pearl Hair Clip', price: 35, rarity: 'Classic', swatch: '#f5efe6' },
  { id: 'du-head-shades', slot: 'head', name: 'Tortoise Shades', price: 55, rarity: 'Chic', swatch: '#6d452c' },
  { id: 'du-head-bow', slot: 'head', name: 'Velvet Ribbon Bow', price: 65, rarity: 'Chic', swatch: '#be4a62' },
  { id: 'du-head-earrings', slot: 'head', name: 'Gold Drop Earrings', price: 85, rarity: 'Luxe', swatch: '#eab308' },

  // Tops
  { id: 'du-top-rib', slot: 'top', name: 'Ribbed Ivory Tee', price: 40, rarity: 'Classic', swatch: '#f3eee7' },
  { id: 'du-top-cardigan', slot: 'top', name: 'Cropped Cardigan', price: 80, rarity: 'Chic', swatch: '#e7dac6' },
  { id: 'du-top-knit', slot: 'top', name: 'Butter Knit Sweater', price: 95, rarity: 'Chic', swatch: '#facc15' },
  { id: 'du-top-blazer', slot: 'top', name: 'Tailored Blazer', price: 130, rarity: 'Luxe', swatch: '#27272a' },

  // Bottoms
  { id: 'du-bottom-jeans', slot: 'bottom', name: 'Wide-Leg Denim', price: 75, rarity: 'Classic', swatch: '#7fa4c8' },
  { id: 'du-bottom-pleated', slot: 'bottom', name: 'Pleated Midi Skirt', price: 90, rarity: 'Chic', swatch: '#5f4238' },
  { id: 'du-bottom-satin', slot: 'bottom', name: 'Rose Satin Slip', price: 145, rarity: 'Luxe', swatch: '#dda6a8' },

  // Shoes
  { id: 'du-shoe-flats', slot: 'shoe', name: 'Cream Slip-Ons', price: 0, rarity: 'Starter', swatch: '#e8dfd2' },
  { id: 'du-shoe-sneakers', slot: 'shoe', name: 'Platform Sneakers', price: 65, rarity: 'Classic', swatch: '#f8fafc' },
  { id: 'du-shoe-boots', slot: 'shoe', name: 'Suede Ankle Boots', price: 100, rarity: 'Chic', swatch: '#6d4c3d' },
  { id: 'du-shoe-heels', slot: 'shoe', name: 'Champagne Heels', price: 120, rarity: 'Luxe', swatch: '#d6bc8e' },

  // Bags & Props
  { id: 'du-bag-tote', slot: 'bag', name: 'Woven Market Tote', price: 60, rarity: 'Classic', swatch: '#c7a477' },
  { id: 'du-bag-mini', slot: 'bag', name: 'Ivory Mini Purse', price: 110, rarity: 'Luxe', swatch: '#f5f0e8' },
  { id: 'du-bag-coffee', slot: 'bag', name: 'Iced Latte Prop', price: 30, rarity: 'Classic', swatch: '#a16207' },
  { id: 'du-bag-roses', slot: 'bag', name: 'Blush Rose Bouquet', price: 50, rarity: 'Chic', swatch: '#f472b6' },

  // Room Backdrops
  { id: 'du-bg-studio', slot: 'bg', name: 'Sunlit Vanity Studio', price: 0, rarity: 'Starter', image: '/worlds/dressup-studio-bg.webp' },
  { id: 'du-bg-cafe', slot: 'bg', name: 'Parisian Balcony Café', price: 160, rarity: 'Chic', image: '/worlds/dressup-cafe-bg.webp' },
  { id: 'du-bg-evening', slot: 'bg', name: 'Golden Walk-In Suite', price: 240, rarity: 'Luxe', image: '/worlds/dressup-evening-bg.webp' },
]

/** Catalog for Flagship World #2: Pocket-Creature Sanctuary (original Pokémon-style) */
export type CreatureItem = {
  id: string
  name: string
  species: string
  element: 'Ember' | 'Aqua' | 'Flora' | 'Star'
  color: string
  price: number
  rarity: 'Starter' | 'Rare' | 'Epic' | 'Mythic'
  image: string
  evolvedNames: [string, string, string]
}

export const CREATURE_CATALOG: CreatureItem[] = [
  {
    id: 'cr-ember',
    name: 'Cindery',
    species: 'Ember Fox',
    element: 'Ember',
    color: '#fb923c',
    price: 0,
    rarity: 'Starter',
    image: '/worlds/creature-ember.webp',
    evolvedNames: ['Cindery', 'Flarekit', 'Solavulp'],
  },
  {
    id: 'cr-aqua',
    name: 'Ripple',
    species: 'Aqua Otter',
    element: 'Aqua',
    color: '#38bdf8',
    price: 120,
    rarity: 'Rare',
    image: '/worlds/creature-aqua.webp',
    evolvedNames: ['Ripple', 'Tidefin', 'Aqualume'],
  },
  {
    id: 'cr-flora',
    name: 'Petalbun',
    species: 'Flora Bunny',
    element: 'Flora',
    color: '#4ade80',
    price: 150,
    rarity: 'Rare',
    image: '/worlds/creature-flora.webp',
    evolvedNames: ['Petalbun', 'Lotusleaf', 'Floravale'],
  },
  {
    id: 'cr-star',
    name: 'Lumina',
    species: 'Star Owlcat',
    element: 'Star',
    color: '#a78bfa',
    price: 260,
    rarity: 'Mythic',
    image: '/worlds/creature-star.webp',
    evolvedNames: ['Lumina', 'Noctwing', 'Astralis'],
  },
]

export const HABITAT_CATALOG: Array<{
  id: string
  name: string
  price: number
  rarity: 'Starter' | 'Epic'
  image: string
}> = [
  { id: 'cr-bg-meadow', name: 'Sunlit Blossom Meadow', price: 0, rarity: 'Starter', image: '/worlds/creature-meadow-bg.webp' },
  { id: 'cr-bg-crystal', name: 'Twilight Crystal Cavern', price: 180, rarity: 'Epic', image: '/worlds/creature-crystal-bg.webp' },
]

export const CREATURE_SUPPLY_PRICES = {
  berry: 20,      // +35 bond
  evoStone: 90,   // instant evolve to next stage (max Stage III)
  mysteryEgg: 110, // unlocks a random unowned creature!
}

/** World accent theming metadata — the selected world themes the whole app! */
export const WORLD_THEME_META: Array<{
  id: WorldThemeId
  name: string
  badge: string
  preview: string
  presetAccent: string
}> = [
  {
    id: 'dressup',
    name: 'Dress-Up Room',
    badge: '3D Studio',
    preview: '/wallpapers/dressup.webp',
    presetAccent: '#e11d48',
  },
  {
    id: 'creatures',
    name: 'Creature Sanctuary',
    badge: '3D Sanctuary',
    preview: '/wallpapers/creatures.webp',
    presetAccent: '#0d9488',
  },
  {
    id: 'garage',
    name: 'Car Garage',
    badge: 'Showroom',
    preview: '/wallpapers/garage.webp',
    presetAccent: '#d97706',
  },
  {
    id: 'lotus',
    name: 'Lotus Garden',
    badge: 'Zen Pond',
    preview: '/wallpapers/lotus.webp',
    presetAccent: '#16a34a',
  },
  {
    id: 'anime',
    name: 'Anime World',
    badge: 'Hero Path',
    preview: '/wallpapers/anime-day.webp',
    presetAccent: '#c2255c',
  },
]

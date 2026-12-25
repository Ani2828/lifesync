import {
  Award, BookOpen, Compass, Flame, Flower2, Heart, Leaf, Sparkles, Sprout, Sun, Target, Zap,
} from 'lucide-react'

/** Maps legacy stored emoji/symbol keys to uniform Lucide icons without altering saved localStorage data. */
export default function IconToken({
  value,
  size = 18,
  className = '',
}: {
  value: string
  size?: number
  className?: string
}) {
  const props = { size, strokeWidth: 1.75, className, 'aria-hidden': true as const }
  switch (value) {
    case '☀️':
    case '☼':
    case 'sun':
      return <Sun {...props} />
    case '🌱':
    case 'sprout':
      return <Sprout {...props} />
    case '🧭':
    case 'compass':
      return <Compass {...props} />
    case '♡':
    case 'heart':
      return <Heart {...props} />
    case '✨':
    case '✧':
    case '✦':
    case 'sparkles':
      return <Sparkles {...props} />
    case '🌷':
    case '✿':
    case 'flower':
      return <Flower2 {...props} />
    case '🦋':
    case 'leaf':
      return <Leaf {...props} />
    case 'flame':
      return <Flame {...props} />
    case 'book':
      return <BookOpen {...props} />
    case 'target':
      return <Target {...props} />
    case 'award':
      return <Award {...props} />
    case 'zap':
      return <Zap {...props} />
    default:
      return <Target {...props} />
  }
}

export const iconChoices = [
  { value: 'sun', label: 'Sun' },
  { value: 'target', label: 'Target' },
  { value: 'compass', label: 'Compass' },
  { value: 'heart', label: 'Heart' },
  { value: 'flame', label: 'Focus' },
  { value: 'book', label: 'Reading' },
  { value: 'leaf', label: 'Growth' },
  { value: 'award', label: 'Milestone' },
] as const

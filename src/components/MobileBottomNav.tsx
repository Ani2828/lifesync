import { CalendarDays, Heart, Home, Menu, Wallet } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const ITEMS = [
  { to: '/', label: 'Today', icon: Home, end: true },
  { to: '/plans', label: 'Plans', icon: CalendarDays, end: false },
  { to: '/health', label: 'Health', icon: Heart, end: false },
  { to: '/money', label: 'Money', icon: Wallet, end: false },
]

export default function MobileBottomNav({ onOpenMenu }: { onOpenMenu: () => void }) {
  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
      {ITEMS.map(item => {
        const Icon = item.icon
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `mobile-bottom-item ${isActive ? 'is-active' : ''}`}
          >
            <Icon size={18} strokeWidth={1.75} />
            <span>{item.label}</span>
          </NavLink>
        )
      })}
      <button
        type="button"
        className="mobile-bottom-item"
        onClick={onOpenMenu}
        aria-label="Open more pages"
      >
        <Menu size={18} strokeWidth={1.75} />
        <span>More</span>
      </button>
    </nav>
  )
}

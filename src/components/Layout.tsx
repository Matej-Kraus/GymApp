import { NavLink, Outlet } from 'react-router-dom'
import {
  CalendarIcon,
  ChartIcon,
  DumbbellIcon,
  HomeIcon,
  SlidersIcon,
} from '@/components/icons'
import { cn } from '@/components/ui'

/**
 * Společný "rám" celé aplikace: obsah obrazovky + spodní navigace.
 * Spodní lišta = mobile-first vzor (ovládá se palcem), velké touch targety.
 */

const navItems = [
  { to: '/', label: 'Domů', Icon: HomeIcon, end: true },
  { to: '/splits', label: 'Splity', Icon: DumbbellIcon, end: false },
  { to: '/history', label: 'Historie', Icon: CalendarIcon, end: false },
  { to: '/progress', label: 'Progres', Icon: ChartIcon, end: false },
  { to: '/settings', label: 'Nastavení', Icon: SlidersIcon, end: false },
]

export function Layout() {
  return (
    <div className="min-h-dvh bg-bg text-fg">
      {/* Obsah aktuální obrazovky. max-w-md → na desktopu drží appka šířku
          telefonu uprostřed. pb-28 = místo, aby obsah nemizel pod navigací. */}
      <main className="mx-auto w-full max-w-md px-4 pb-28 pt-6">
        <Outlet />
      </main>

      {/* Spodní navigace */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-md items-stretch pb-safe">
          {navItems.map(({ to, label, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex min-h-[60px] flex-1 flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors',
                  isActive ? 'text-accent' : 'text-muted hover:text-fg',
                )
              }
            >
              <Icon className="size-6" />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}

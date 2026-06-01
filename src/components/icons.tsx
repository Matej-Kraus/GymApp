/**
 * Jednoduché čárové (stroke) ikony jako inline SVG.
 * Barvu dědí z textu (currentColor), velikost se řídí přes className (např. "size-6").
 */
type IconProps = { className?: string }

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

export function HomeIcon({ className }: IconProps) {
  return (
    <svg className={className} {...base}>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
      <path d="M9.5 21v-6h5v6" />
    </svg>
  )
}

export function DumbbellIcon({ className }: IconProps) {
  return (
    <svg className={className} {...base}>
      <path d="M6.5 6.5v11M3 9v6M17.5 6.5v11M21 9v6M6.5 12h11" />
    </svg>
  )
}

export function CalendarIcon({ className }: IconProps) {
  return (
    <svg className={className} {...base}>
      <rect x="3" y="4.5" width="18" height="16.5" rx="2" />
      <path d="M8 2.5v4M16 2.5v4M3 9.5h18" />
    </svg>
  )
}

export function ChartIcon({ className }: IconProps) {
  return (
    <svg className={className} {...base}>
      <path d="M3 17l5-5 4 3 8-8" />
      <path d="M15 7h5v5" />
    </svg>
  )
}

export function SlidersIcon({ className }: IconProps) {
  return (
    <svg className={className} {...base}>
      <path d="M3 7h11M18 7h3" />
      <circle cx="16" cy="7" r="2" />
      <path d="M3 17h3M10 17h11" />
      <circle cx="8" cy="17" r="2" />
    </svg>
  )
}

export function PlusIcon({ className }: IconProps) {
  return (
    <svg className={className} {...base}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

export function ChevronRightIcon({ className }: IconProps) {
  return (
    <svg className={className} {...base}>
      <path d="M9 6l6 6-6 6" />
    </svg>
  )
}

export function FlameIcon({ className }: IconProps) {
  return (
    <svg className={className} {...base}>
      <path d="M12 3c.5 2.5 2.5 3.5 3.5 5.5.6 1.2.5 2.5.5 3a4 4 0 0 1-8 0c0-1.5.7-2.8 1.8-3.7.2 1.1.9 1.9 1.7 2.2-.5-2.3.0-4.7.5-7z" />
    </svg>
  )
}

export function TrophyIcon({ className }: IconProps) {
  return (
    <svg className={className} {...base}>
      <path d="M7 4h10v4a5 5 0 0 1-10 0V4z" />
      <path d="M7 4H4v1.5A3.5 3.5 0 0 0 7 9M17 4h3v1.5A3.5 3.5 0 0 1 17 9" />
      <path d="M12 13v4M8.5 21h7M10 21v-1.5a2 2 0 0 1 4 0V21" />
    </svg>
  )
}

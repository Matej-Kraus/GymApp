import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react'

/**
 * Malá knihovna znovupoužitelných UI prvků, aby appka vypadala konzistentně.
 */

/** Spojí podmíněně CSS třídy (ignoruje prázdné / false hodnoty). */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ')
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

const variantClasses: Record<Variant, string> = {
  // Akcent používáme jen na hlavní akce (CTA)
  primary: 'bg-accent text-accent-fg hover:brightness-95',
  secondary: 'bg-surface-2 text-fg border border-border hover:border-white/20',
  ghost: 'text-muted hover:text-fg',
  danger: 'bg-transparent text-danger border border-danger/40 hover:bg-danger/10',
}

const sizeClasses: Record<Size, string> = {
  sm: 'h-10 px-4 text-sm',
  md: 'h-12 px-5 text-base', // 48px = pohodlný touch target
  lg: 'h-14 px-6 text-lg', //  56px = hlavní CTA
}

/**
 * Vrátí třídy pro tlačítko. Hodí se i na <Link> z React Routeru
 * (aby odkaz vypadal jako tlačítko).
 */
export function buttonClasses(variant: Variant = 'primary', size: Size = 'md'): string {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-btn font-semibold select-none transition active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none',
    variantClasses[variant],
    sizeClasses[size],
  )
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
}

/** Tlačítko. */
export function Button({ variant = 'primary', size = 'md', className, ...rest }: ButtonProps) {
  return <button className={cn(buttonClasses(variant, size), className)} {...rest} />
}

/** Karta — základní plocha pro obsah. */
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-card border border-border bg-surface p-4', className)} {...rest} />
}

/** Hlavička obrazovky: malý nadpisek + velký titulek + volitelná akce vpravo. */
export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
}) {
  return (
    <header className="flex items-end justify-between gap-3">
      <div>
        {subtitle && (
          <p className="text-xs font-medium uppercase tracking-wide text-muted">{subtitle}</p>
        )}
        <h1 className="text-3xl leading-tight">{title}</h1>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  )
}

/** Prázdný stav — když ještě nejsou žádná data; navádí uživatele dál. */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-border bg-surface/50 px-6 py-12 text-center">
      {icon && (
        <div className="mb-4 grid size-14 place-items-center rounded-full bg-surface-2 text-accent">
          {icon}
        </div>
      )}
      <h2 className="text-lg font-semibold">{title}</h2>
      {description && <p className="mt-1 max-w-xs text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/** Malá statistika: velké číslo + popisek (čísla jsou hrdinové). */
export function Stat({ label, value, unit }: { label: string; value: ReactNode; unit?: string }) {
  return (
    <div className="rounded-card border border-border bg-surface p-3">
      <div className="font-display text-2xl font-bold tabular leading-none">
        {value}
        {unit && <span className="ml-1 text-sm font-medium text-muted">{unit}</span>}
      </div>
      <div className="mt-1.5 text-xs text-muted">{label}</div>
    </div>
  )
}

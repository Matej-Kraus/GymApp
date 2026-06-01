import { Link } from 'react-router-dom'
import { useAppState } from '@/state/AppStateContext'
import { Card, EmptyState, PageHeader, Stat, buttonClasses, cn } from '@/components/ui'
import { DumbbellIcon, PlusIcon } from '@/components/icons'
import { formatLongCZ, isThisMonth, isThisWeek } from '@/lib/format'
import type { WorkoutSession } from '@/types'

// Objem tréninku = Σ (váha × repy) přes DOKONČENÉ, ne-warmup série.
function sessionVolume(session: WorkoutSession): number {
  let total = 0
  for (const entry of session.entries) {
    for (const set of entry.sets) {
      if (set.completed && set.role !== 'warmup') total += set.weight * set.reps
    }
  }
  return total
}

function countWorkingSets(session: WorkoutSession): number {
  return session.entries.reduce(
    (n, e) => n + e.sets.filter((s) => s.completed && s.role !== 'warmup').length,
    0,
  )
}

export function Dashboard() {
  const { data } = useAppState()
  const { splits, sessions } = data

  const hasSplits = splits.length > 0

  // Nejnovější trénink (kopii pole seřadíme sestupně podle data).
  const lastSession =
    sessions.length > 0
      ? [...sessions].sort((a, b) => b.date.localeCompare(a.date))[0]
      : null

  const weekCount = sessions.filter((s) => isThisWeek(s.date)).length
  const monthCount = sessions.filter((s) => isThisMonth(s.date)).length

  const todayRaw = formatLongCZ(new Date().toISOString())
  const today = todayRaw.charAt(0).toUpperCase() + todayRaw.slice(1)

  return (
    <div className="space-y-6">
      <PageHeader title="Workout" subtitle={today} />

      {/* Hlavní akce — spuštění tréninku (zatím vede na výběr splitu) */}
      <Link
        to="/splits"
        aria-disabled={!hasSplits}
        className={cn(
          buttonClasses('primary', 'lg'),
          'w-full',
          !hasSplits && 'pointer-events-none opacity-40',
        )}
      >
        Spustit trénink
      </Link>

      {!hasSplits ? (
        <EmptyState
          icon={<DumbbellIcon className="size-7" />}
          title="Začni prvním splitem"
          description="Vytvoř si tréninkový split (třeba Push / Pull / Legs) a můžeš začít trénovat."
          action={
            <Link to="/splits" className={buttonClasses('primary', 'md')}>
              <PlusIcon className="size-5" /> Vytvořit split
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Tréninky tento týden" value={weekCount} />
            <Stat label="Tento měsíc" value={monthCount} />
          </div>

          {lastSession ? (
            <section className="space-y-2">
              <h2 className="text-sm font-semibold text-muted">Poslední trénink</h2>
              <Card className="space-y-3">
                <div>
                  <div className="font-display text-lg font-bold">{lastSession.splitName}</div>
                  <div className="text-xs text-muted">{formatLongCZ(lastSession.date)}</div>
                </div>
                <div className="flex gap-8">
                  <div>
                    <div className="font-display text-xl font-bold tabular leading-none">
                      {Math.round(sessionVolume(lastSession)).toLocaleString('cs-CZ')}
                      <span className="ml-1 text-xs font-medium text-muted">kg</span>
                    </div>
                    <div className="mt-1 text-xs text-muted">Objem</div>
                  </div>
                  <div>
                    <div className="font-display text-xl font-bold tabular leading-none">
                      {countWorkingSets(lastSession)}
                    </div>
                    <div className="mt-1 text-xs text-muted">Sérií</div>
                  </div>
                </div>
              </Card>
            </section>
          ) : (
            <p className="text-sm text-muted">
              Zatím žádný odtrénovaný trénink. Klikni na „Spustit trénink".
            </p>
          )}
        </>
      )}
    </div>
  )
}

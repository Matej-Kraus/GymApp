import { useLocation, useNavigate } from 'react-router-dom'
import type { WorkoutSession } from '@/core'
import { sessionVolume, countScoringSets, epley1RM } from '@/core'
import { Button } from '@/components/ui'
import { formatLongCZ } from '@/lib/format'

interface SummaryState {
  session: WorkoutSession
  previousSession: WorkoutSession | null
}

export function WorkoutSummary() {
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as SummaryState | null

  if (!state?.session) {
    navigate('/', { replace: true })
    return null
  }

  const { session, previousSession } = state
  const volume = Math.round(sessionVolume(session))
  const sets = countScoringSets(session)
  const exerciseCount = session.entries.length
  const prevVolume = previousSession ? Math.round(sessionVolume(previousSession)) : null
  const volumeDelta = prevVolume !== null ? volume - prevVolume : null
  const hasPR = session.entries.some((e) => e.sets.some((s) => s.isPR))
  const prEntries = session.entries.filter((e) => e.sets.some((s) => s.isPR))

  return (
    <div className="min-h-screen bg-bg pb-8">
      <div className="bg-gradient-to-b from-[#1a2200] to-bg px-5 pt-12 pb-6 text-center space-y-2">
        <div className="text-5xl">💪</div>
        <h1 className="font-display text-2xl font-black text-accent">Trénink dokončen!</h1>
        <p className="text-sm text-muted">
          {session.splitName} · {formatLongCZ(session.date)}
          {session.durationMinutes ? ` · ${session.durationMinutes} min` : ''}
        </p>
      </div>

      <div className="px-4 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <StatCard value={volume.toLocaleString('cs-CZ')} unit="kg" label="Objem" accent />
          <StatCard value={String(sets)} label="Sérií" />
          <StatCard value={String(exerciseCount)} label="Cviků" />
          {volumeDelta !== null ? (
            <StatCard
              value={(volumeDelta >= 0 ? '+' : '') + volumeDelta.toLocaleString('cs-CZ')}
              unit="kg"
              label="vs. minule"
              accent={volumeDelta > 0}
            />
          ) : (
            <StatCard value="—" label="vs. minule" />
          )}
        </div>

        {hasPR && (
          <div className="flex items-center gap-3 rounded-2xl bg-accent/10 border border-accent/30 px-4 py-3">
            <span className="text-2xl">🏆</span>
            <div>
              <div className="text-sm font-bold text-accent">Nový osobní rekord!</div>
              <div className="text-xs text-muted">
                {prEntries.map((e) => {
                  const prSet = e.sets.find((s) => s.isPR)!
                  return `${e.exerciseName} — 1RM ≈ ${Math.round(epley1RM(prSet.weight, prSet.reps))} kg`
                }).join(' · ')}
              </div>
            </div>
          </div>
        )}

        <div className="rounded-2xl bg-surface border border-border overflow-hidden">
          <div className="px-4 py-3 border-b border-border">
            <span className="text-xs font-semibold text-muted uppercase tracking-wide">Detail cviků</span>
          </div>
          {session.entries.map((entry) => {
            const scoringSets = entry.sets.filter((s) => s.completed && s.role !== 'warmup')
            const warmups = entry.sets.filter((s) => s.role === 'warmup' && s.completed)
            return (
              <div key={entry.exerciseId} className="px-4 py-3 border-b border-border last:border-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-semibold">{entry.exerciseName}</span>
                  {entry.sets.some((s) => s.isPR) && (
                    <span className="text-xs font-bold text-accent bg-accent/10 px-1.5 py-0.5 rounded-full">PR</span>
                  )}
                </div>
                <div className="text-xs text-muted space-y-0.5">
                  {warmups.length > 0 && (
                    <div>W: {warmups.map((s) => `${s.reps}×${s.weight}`).join(', ')} kg</div>
                  )}
                  {scoringSets.map((s, i) => (
                    <div key={i}>
                      {s.role === 'backoff' ? 'B' : i + 1}: <span className="text-fg font-semibold">{s.reps}×{s.weight} kg</span>
                      {s.rpe ? <span className="text-muted"> @{s.rpe}</span> : null}
                      {s.isPR && <span className="text-accent font-bold"> PR</span>}
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        <div className="flex gap-3">
          <Button size="lg" className="flex-1" onClick={() => navigate('/')}>
            Hotovo
          </Button>
          <Button
            variant="secondary"
            size="lg"
            className="px-5"
            onClick={() => {/* Apple Watch / sdílení — zatím placeholder */}}
          >
            Sdílet
          </Button>
        </div>
      </div>
    </div>
  )
}

function StatCard({ value, unit, label, accent }: {
  value: string
  unit?: string
  label: string
  accent?: boolean
}) {
  return (
    <div className="rounded-2xl bg-surface border border-border p-4 text-center">
      <div className={`font-display text-2xl font-black tabular leading-none ${accent ? 'text-accent' : 'text-fg'}`}>
        {value}
        {unit && <span className="ml-1 text-xs font-medium text-muted">{unit}</span>}
      </div>
      <div className="mt-1 text-xs text-muted">{label}</div>
    </div>
  )
}

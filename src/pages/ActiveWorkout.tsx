import { useNavigate, useParams } from 'react-router-dom'
import { useCallback, useMemo, useRef, useState } from 'react'
import type { SetLog, SetRole, WorkoutEntry } from '@/core'
import {
  backoffWeight,
  createId,
  epley1RM,
  findExercise,
  lastPerformance,
  markPRs,
  suggestWorkingSet,
} from '@/core'
import { useAppState } from '@/state/AppStateContext'
import { Button, cn } from '@/components/ui'
import { ExerciseImage } from '@/components/ExerciseImage'

// ── Typy lokálního stavu ───────────────────────────────────────────────────

interface DraftSet {
  id: string
  weight: string // string, protože ho editujeme v inputu
  reps: string
  rpe: string
  role: SetRole
  completed: boolean
  isPR: boolean
  /** Návrh z enginu (zobrazíme jako placeholder). */
  suggestion: { weight: number; reps: number; reason: string } | null
  /** Co jsem zvládl minule v téže sérii (working/backoff podle pořadí). */
  lastPerf: { weight: number; reps: number } | null
}

interface DraftEntry {
  exerciseId: string
  sets: DraftSet[]
}

// ── Pomocníci ──────────────────────────────────────────────────────────────

function blankWarmup(): DraftSet {
  return { id: createId(), weight: '', reps: '', rpe: '', role: 'warmup', completed: false, isPR: false, suggestion: null, lastPerf: null }
}

function blankWorking(suggestion: DraftSet['suggestion'], lastPerf: DraftSet['lastPerf']): DraftSet {
  return { id: createId(), weight: '', reps: '', rpe: '', role: 'working', completed: false, isPR: false, suggestion, lastPerf }
}

function blankBackoff(workingWeight: number | null, lastPerf: DraftSet['lastPerf'], settings: { smallestPlateKg: number }): DraftSet {
  const bw = workingWeight ? backoffWeight(workingWeight, { unit: 'kg', smallestPlateKg: settings.smallestPlateKg }) : null
  return {
    id: createId(), weight: bw ? String(bw) : '', reps: '', rpe: '',
    role: 'backoff', completed: false, isPR: false,
    suggestion: bw && lastPerf ? { weight: bw, reps: lastPerf.reps + 1, reason: `Minule ${lastPerf.reps}×${lastPerf.weight} → dnes ${bw} kg, cíl víc než ${lastPerf.reps} opakování.` } : null,
    lastPerf,
  }
}

function setToLog(s: DraftSet): SetLog {
  return {
    weight: parseFloat(s.weight) || 0,
    reps: parseInt(s.reps) || 0,
    rpe: s.rpe ? parseFloat(s.rpe) : null,
    completed: s.completed,
    role: s.role,
    isPR: s.isPR,
  }
}

// ── Komponenta série ───────────────────────────────────────────────────────

interface SetRowProps {
  set: DraftSet
  onChange: (patch: Partial<DraftSet>) => void
  onDelete: () => void
}

const ROLE_LABEL: Record<SetRole, string> = { warmup: 'W', working: '', backoff: 'B' }
const ROLE_COLOR: Record<SetRole, string> = {
  warmup: 'text-muted',
  working: 'text-fg',
  backoff: 'text-accent',
}

function SetRow({ set, onChange, onDelete }: SetRowProps) {
  const accepted = set.completed

  return (
    <div className={cn(
      'flex items-center gap-2 rounded-xl px-2 py-2 transition-colors',
      accepted ? 'bg-accent/10' : 'bg-surface-2',
    )}>
      {/* Role badge */}
      <span className={cn('w-5 shrink-0 text-center text-xs font-bold', ROLE_COLOR[set.role])}>
        {ROLE_LABEL[set.role] || ''}
      </span>

      {/* Váha */}
      <input
        type="number"
        inputMode="decimal"
        placeholder={set.suggestion ? String(set.suggestion.weight) : '0'}
        value={set.weight}
        onChange={(e) => onChange({ weight: e.target.value })}
        className="h-11 w-20 rounded-lg bg-surface px-2 text-center font-display text-lg font-bold text-fg placeholder:text-muted/50 focus:outline-none focus:ring-2 focus:ring-accent"
      />
      <span className="shrink-0 text-xs text-muted">kg</span>

      {/* Opakování */}
      <input
        type="number"
        inputMode="numeric"
        placeholder={set.suggestion ? String(set.suggestion.reps) : '0'}
        value={set.reps}
        onChange={(e) => onChange({ reps: e.target.value })}
        className="h-11 w-16 rounded-lg bg-surface px-2 text-center font-display text-lg font-bold text-fg placeholder:text-muted/50 focus:outline-none focus:ring-2 focus:ring-accent"
      />
      <span className="shrink-0 text-xs text-muted">rep</span>

      {/* RPE — rychlý výběr tlačítky */}
      <select
        value={set.rpe}
        onChange={(e) => onChange({ rpe: e.target.value })}
        className="h-11 w-16 rounded-lg bg-surface px-1 text-xs text-muted focus:outline-none focus:ring-2 focus:ring-accent"
      >
        <option value="">RPE</option>
        {[6, 7, 8, 9, 10].map((r) => <option key={r} value={r}>@{r}</option>)}
      </select>

      {/* Odškrtnutí */}
      <button
        onClick={() => onChange({ completed: !set.completed })}
        className={cn(
          'ml-auto h-10 w-10 shrink-0 rounded-xl text-lg font-bold transition active:scale-95',
          accepted ? 'bg-accent text-accent-fg' : 'bg-surface text-muted',
        )}
      >
        {accepted ? '✓' : '○'}
      </button>

      {/* Smazat sérii */}
      <button onClick={onDelete} className="text-muted hover:text-danger text-lg shrink-0">✕</button>
    </div>
  )
}

// ── Hlavní obrazovka ───────────────────────────────────────────────────────

export function ActiveWorkout() {
  const { splitId } = useParams<{ splitId: string }>()
  const navigate = useNavigate()
  const { data, addSession } = useAppState()
  const settings = data.settings

  const split = data.splits.find((s) => s.id === splitId)
  const startTime = useRef(Date.now())

  // Inicializace: pro každý cvik v splitu připravíme draft serie s návrhy
  const initialEntries = useMemo<DraftEntry[]>(() => {
    if (!split) return []
    return split.exerciseIds.map((exId) => {
      const exercise = findExercise(exId, data.customExercises)
      const { working: lastWorking, backoff: lastBackoff } = lastPerformance(data.sessions, exId)

      // Návrhy pro working série (defaultně 3)
      const numWorking = exercise?.defaultSets ?? 3
      const workingSets: DraftSet[] = []
      for (let i = 0; i < numWorking; i++) {
        const lastW = lastWorking[i] ?? null
        const sug = exercise ? suggestWorkingSet(lastW, exercise, { unit: 'kg', smallestPlateKg: settings.smallestPlateKg }) : null
        workingSets.push(blankWorking(sug, lastW ? { weight: lastW.weight, reps: lastW.reps } : null))
      }

      // Jedna backoff série (váha = dnešní working návrh × 0,8)
      const lastB = lastBackoff[0] ?? null
      const workingWeightProposal = workingSets[0]?.suggestion?.weight ?? null
      const backoffSet = blankBackoff(workingWeightProposal, lastB ? { weight: lastB.weight, reps: lastB.reps } : null, settings)

      // 2 warmup série na začátku
      return {
        exerciseId: exId,
        sets: [blankWarmup(), blankWarmup(), ...workingSets, backoffSet],
      }
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [entries, setEntries] = useState<DraftEntry[]>(initialEntries)
  const [notes, setNotes] = useState('')
  const [showPR, setShowPR] = useState<string | null>(null) // exerciseName pro PR oslavu

  const updateSet = useCallback((entryIdx: number, setIdx: number, patch: Partial<DraftSet>) => {
    setEntries((prev) => {
      const next = prev.map((e, ei) => {
        if (ei !== entryIdx) return e
        const sets = e.sets.map((s, si) => si === setIdx ? { ...s, ...patch } : s)

        // Jakmile se změní váha pracovní série, přepočítáme backoff navrhovanou váhu
        if (patch.weight !== undefined) {
          const ww = parseFloat(patch.weight) || null
          return {
            ...e,
            sets: sets.map((s) => {
              if (s.role !== 'backoff') return s
              const bw = ww ? backoffWeight(ww, { unit: 'kg', smallestPlateKg: settings.smallestPlateKg }) : null
              return bw ? { ...s, weight: String(bw) } : s
            }),
          }
        }
        return { ...e, sets }
      })
      return next
    })
  }, [settings.smallestPlateKg])

  function addSet(entryIdx: number, role: SetRole) {
    setEntries((prev) => prev.map((e, ei) => {
      if (ei !== entryIdx) return e
      if (role === 'warmup') return { ...e, sets: [blankWarmup(), ...e.sets] }
      return { ...e, sets: [...e.sets, role === 'working' ? blankWorking(null, null) : blankBackoff(null, null, settings)] }
    }))
  }

  function removeSet(entryIdx: number, setIdx: number) {
    setEntries((prev) => prev.map((e, ei) => {
      if (ei !== entryIdx) return e
      return { ...e, sets: e.sets.filter((_, si) => si !== setIdx) }
    }))
  }

  function handleFinish() {
    const durationMinutes = Math.round((Date.now() - startTime.current) / 60_000)

    const rawEntries: WorkoutEntry[] = entries.map((e) => ({
      exerciseId: e.exerciseId,
      exerciseName: findExercise(e.exerciseId, data.customExercises)?.name ?? e.exerciseId,
      sets: e.sets.map(setToLog),
    }))

    const rawSession = {
      id: createId(),
      date: new Date().toISOString(),
      splitId: split?.id ?? null,
      splitName: split?.name ?? '',
      entries: rawEntries,
      durationMinutes,
      notes,
    }

    const markedSession = markPRs(rawSession, data.sessions)

    // Zjistíme, jestli byl překonán nějaký PR → oslava
    const prExercise = rawEntries.find((_, i) =>
      markedSession.entries[i]?.sets.some((s) => s.isPR),
    )
    if (prExercise) {
      const ex = findExercise(prExercise.exerciseId, data.customExercises)
      setShowPR(ex?.name ?? 'Osobní rekord!')
    }

    addSession(markedSession)

    if (!prExercise) navigate('/')
  }

  if (!split) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg p-6">
        <div className="text-center space-y-3">
          <p className="text-muted">Split nenalezen.</p>
          <Button onClick={() => navigate('/')}>Zpět domů</Button>
        </div>
      </div>
    )
  }

  if (showPR) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-bg p-6 text-center space-y-4">
        <div className="text-6xl">🏆</div>
        <h1 className="font-display text-3xl font-bold text-accent">Osobní rekord!</h1>
        <p className="text-lg font-semibold">{showPR}</p>
        <Button className="w-full max-w-xs" onClick={() => navigate('/')}>Hotovo</Button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-bg pb-32">
      {/* Záhlaví */}
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border bg-bg/95 backdrop-blur-md px-4 py-3">
        <button onClick={() => { if (confirm('Opustit trénink? Neuložíte se.')) navigate('/') }} className="text-muted hover:text-fg">✕</button>
        <h1 className="flex-1 font-display text-lg font-bold">{split.name}</h1>
        <span className="text-xs text-muted">{entries.reduce((n, e) => n + e.sets.filter((s) => s.completed).length, 0)} sérií</span>
      </header>

      <div className="space-y-6 px-4 pt-4">
        {entries.map((entry, ei) => {
          const exercise = findExercise(entry.exerciseId, data.customExercises)
          if (!exercise) return null

          // Minulý výkon (pro zobrazení "minule")
          const { working: lastWorking, backoff: lastBackoff } = lastPerformance(data.sessions, exercise.id)

          return (
            <section key={entry.exerciseId} className="space-y-3">
              {/* Cvik záhlaví */}
              <div className="flex items-center gap-3">
                <ExerciseImage exercise={exercise} className="h-14 w-14 rounded-xl object-cover shrink-0" />
                <div>
                  <h2 className="font-display text-lg font-bold">{exercise.name}</h2>
                  <p className="text-xs text-muted">{exercise.muscleGroup} · {exercise.equipment}</p>
                </div>
              </div>

              {/* "Minule" přehled */}
              {(lastWorking.length > 0 || lastBackoff.length > 0) && (
                <div className="rounded-xl bg-surface-2 px-3 py-2 space-y-1">
                  <span className="text-xs font-semibold text-muted uppercase tracking-wide">Minule</span>
                  {lastWorking.map((s, i) => (
                    <div key={i} className="text-xs text-fg">
                      Working {i + 1}: <span className="font-bold">{s.reps}×{s.weight} kg</span>
                      {s.rpe ? <span className="text-muted"> @{s.rpe}</span> : null}
                      {' '}
                      <span className="text-muted">1RM≈{Math.round(epley1RM(s.weight, s.reps))} kg</span>
                    </div>
                  ))}
                  {lastBackoff.map((s, i) => (
                    <div key={i} className="text-xs text-accent">
                      Back-off: <span className="font-bold">{s.reps}×{s.weight} kg</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Série */}
              <div className="space-y-1.5">
                {entry.sets.map((set, si) => (
                  <SetRow
                    key={set.id}
                    set={set}
                    onChange={(patch) => updateSet(ei, si, patch)}
                    onDelete={() => removeSet(ei, si)}
                  />
                ))}
              </div>

              {/* Návrh / cíl pro první working sérii */}
              {entry.sets.find((s) => s.role === 'working')?.suggestion && (
                <p className="rounded-xl bg-surface-2 px-3 py-2 text-xs text-muted">
                  💡 {entry.sets.find((s) => s.role === 'working')!.suggestion!.reason}
                </p>
              )}

              {/* Přidat sérii */}
              <div className="flex gap-2 text-xs">
                <button onClick={() => addSet(ei, 'warmup')} className="rounded-md border border-border px-3 py-1.5 text-muted hover:text-fg">+ Warm-up</button>
                <button onClick={() => addSet(ei, 'working')} className="rounded-md border border-border px-3 py-1.5 text-muted hover:text-fg">+ Working</button>
                <button onClick={() => addSet(ei, 'backoff')} className="rounded-md border border-accent/30 px-3 py-1.5 text-accent/70 hover:text-accent">+ Back-off</button>
              </div>
            </section>
          )
        })}

        {/* Poznámka */}
        <div>
          <label className="text-xs font-semibold text-muted">Poznámka k tréninku</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Volitelná poznámka…"
            rows={2}
            className="mt-1 w-full rounded-btn bg-surface-2 px-4 py-3 text-sm text-fg placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent resize-none"
          />
        </div>
      </div>

      {/* Spodní CTA — dokončit trénink */}
      <div className="fixed inset-x-0 bottom-0 z-30 bg-bg/95 backdrop-blur-md border-t border-border px-4 py-3 pb-safe">
        <Button size="lg" className="w-full" onClick={handleFinish}>
          Dokončit trénink
        </Button>
      </div>
    </div>
  )
}

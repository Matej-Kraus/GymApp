import { useNavigate, useParams } from 'react-router-dom'
import { useCallback, useMemo, useRef, useState } from 'react'
import type { SetLog, SetRole, WorkoutEntry, Exercise } from '@/core'
import {
  allExercises,
  backoffWeight,
  createId,
  findExercise,
  lastPerformance,
  markPRs,
  roundToIncrement,
  suggestWorkingSet,
} from '@/core'
import { useAppState } from '@/state/AppStateContext'
import { Button, cn } from '@/components/ui'
import { ExerciseImage } from '@/components/ExerciseImage'
import { ExercisePicker } from '@/components/ExercisePicker'

// ── Typy lokálního stavu ───────────────────────────────────────────────────

interface DraftSet {
  id: string
  weight: string // string, protože ho editujeme v inputu
  reps: string
  rpe: string
  role: SetRole
  completed: boolean
  isPR: boolean
  skipped: boolean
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
  return { id: createId(), weight: '', reps: '', rpe: '', role: 'warmup', completed: false, isPR: false, skipped: false, suggestion: null, lastPerf: null }
}

function blankWorking(suggestion: DraftSet['suggestion'], lastPerf: DraftSet['lastPerf']): DraftSet {
  return { id: createId(), weight: '', reps: '', rpe: '', role: 'working', completed: false, isPR: false, skipped: false, suggestion, lastPerf }
}

function blankBackoff(workingWeight: number | null, lastPerf: DraftSet['lastPerf'], settings: { smallestPlateKg: number }): DraftSet {
  const bw = workingWeight ? backoffWeight(workingWeight, { unit: 'kg', smallestPlateKg: settings.smallestPlateKg }) : null
  return {
    id: createId(), weight: bw ? String(bw) : '', reps: '', rpe: '',
    role: 'backoff', completed: false, isPR: false, skipped: false,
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
  isWorking?: boolean
}

const ROLE_LABEL: Record<SetRole, string> = { warmup: 'W', working: '·', backoff: 'B' }
const ROLE_COLOR: Record<SetRole, string> = {
  warmup: 'text-muted/50',
  working: 'text-muted/30',
  backoff: 'text-accent/70',
}

function SetRow({ set, onChange, isWorking = false }: SetRowProps) {
  const accepted = set.completed && !set.skipped

  return (
    <div className={cn(
      'grid grid-cols-[32px_1fr_1fr_46px_28px_32px] items-center gap-1 px-3 py-1.5 border-t border-border transition-colors',
      set.skipped ? 'opacity-40' :
      isWorking && accepted ? 'bg-accent/10' :
      isWorking ? 'bg-accent/5' : '',
    )}>
      <span className={cn('text-[10px] font-bold text-center', ROLE_COLOR[set.role])}>
        {ROLE_LABEL[set.role]}
      </span>

      <input
        type="number"
        inputMode="decimal"
        placeholder={set.suggestion ? String(set.suggestion.weight) : '—'}
        value={set.weight}
        disabled={set.skipped}
        onChange={(e) => onChange({ weight: e.target.value })}
        className="w-full h-9 rounded-lg bg-surface px-1 text-center font-display text-sm font-bold text-fg placeholder:text-muted/30 focus:outline-none focus:ring-2 focus:ring-accent disabled:pointer-events-none"
      />

      <input
        type="number"
        inputMode="numeric"
        placeholder={set.suggestion ? String(set.suggestion.reps) : '—'}
        value={set.reps}
        disabled={set.skipped}
        onChange={(e) => onChange({ reps: e.target.value })}
        className="w-full h-9 rounded-lg bg-surface px-1 text-center font-display text-sm font-bold text-fg placeholder:text-muted/30 focus:outline-none focus:ring-2 focus:ring-accent disabled:pointer-events-none"
      />

      <select
        value={set.rpe}
        disabled={set.skipped}
        onChange={(e) => onChange({ rpe: e.target.value })}
        className="w-full h-9 rounded-lg bg-surface px-0.5 text-xs text-muted focus:outline-none focus:ring-2 focus:ring-accent disabled:pointer-events-none"
      >
        <option value="">—</option>
        {[6, 7, 8, 9, 10].map((r) => <option key={r} value={r}>@{r}</option>)}
      </select>

      <button
        onClick={() => onChange({ skipped: !set.skipped, completed: false })}
        className={cn(
          'h-8 w-7 rounded-lg text-xs font-bold transition active:scale-95',
          set.skipped ? 'bg-surface-2 text-accent' : 'bg-surface-2 text-muted/30 hover:text-muted',
        )}
        title={set.skipped ? 'Zrušit přeskočení' : 'Přeskočit'}
      >—</button>

      <button
        onClick={() => onChange({ completed: !set.completed, skipped: false })}
        disabled={set.skipped}
        className={cn(
          'h-8 w-8 rounded-xl text-sm font-bold transition active:scale-95 disabled:pointer-events-none',
          accepted ? 'bg-accent text-accent-fg' : 'bg-surface text-muted',
        )}
      >{accepted ? '✓' : '○'}</button>
    </div>
  )
}

// ── DescriptionBlock ───────────────────────────────────────────────────────

function DescriptionBlock({ description }: { description: string }) {
  const [open, setOpen] = useState(true)
  return (
    <div className="px-4 py-3 border-b border-border bg-surface-2">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 w-full text-left"
      >
        <span className="text-base">📖</span>
        <span className="text-xs text-muted flex-1 font-medium">Popis cviku</span>
        <span className="text-xs text-muted">{open ? '▲' : '▼'}</span>
      </button>
      {open && <p className="mt-2 text-xs text-muted leading-relaxed">{description}</p>}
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

      // Návrhy pro working série (defaultně 1)
      const numWorking = 1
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
  const [showExercisePicker, setShowExercisePicker] = useState(false)

  function removeEntry(entryIdx: number) {
    setEntries((prev) => prev.filter((_, i) => i !== entryIdx))
  }

  function autoWarmup(entryIdx: number) {
    const entry = entries[entryIdx]
    const workingSets = entry.sets.filter((s) => s.role === 'working')
    const workingWeight =
      (workingSets[0]?.weight ? parseFloat(workingSets[0].weight) : null) ||
      workingSets[0]?.suggestion?.weight ||
      null
    if (!workingWeight || workingWeight <= 0) return

    const round = (w: number) => roundToIncrement(w, settings.smallestPlateKg)
    const newWarmups: DraftSet[] = [
      { ...blankWarmup(), weight: String(round(workingWeight * 0.4)), reps: '10' },
      { ...blankWarmup(), weight: String(round(workingWeight * 0.6)), reps: '5' },
      { ...blankWarmup(), weight: String(round(workingWeight * 0.8)), reps: '3' },
    ]

    setEntries((prev) =>
      prev.map((e, i) => {
        if (i !== entryIdx) return e
        return { ...e, sets: [...newWarmups, ...e.sets.filter((s) => s.role !== 'warmup')] }
      }),
    )
  }

  function addEntry(exercise: Exercise) {
    if (entries.some((e) => e.exerciseId === exercise.id)) return
    const { working: lastWorking, backoff: lastBackoff } = lastPerformance(data.sessions, exercise.id)
    const numWorking = 1
    const workingSets: DraftSet[] = []
    for (let i = 0; i < numWorking; i++) {
      const lastW = lastWorking[i] ?? null
      const sug = suggestWorkingSet(lastW, exercise, { unit: 'kg', smallestPlateKg: settings.smallestPlateKg })
      workingSets.push(blankWorking(sug, lastW ? { weight: lastW.weight, reps: lastW.reps } : null))
    }
    const lastB = lastBackoff[0] ?? null
    const workingWeightProposal = workingSets[0]?.suggestion?.weight ?? null
    const backoffSet = blankBackoff(workingWeightProposal, lastB ? { weight: lastB.weight, reps: lastB.reps } : null, settings)
    setEntries((prev) => [...prev, {
      exerciseId: exercise.id,
      sets: [blankWarmup(), blankWarmup(), ...workingSets, backoffSet],
    }])
    setShowExercisePicker(false)
  }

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
      sets: e.sets.filter((s) => !s.skipped).map(setToLog),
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

    const previousSession = data.sessions
      .filter((s) => s.splitId === split?.id)
      .sort((a, b) => b.date.localeCompare(a.date))[0] ?? null

    addSession(markedSession)
    navigate('/workout-summary', { state: { session: markedSession, previousSession } })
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

          const warmupSets = entry.sets.map((s, si) => ({ s, si })).filter(({ s }) => s.role === 'warmup')
          const workingSets = entry.sets.map((s, si) => ({ s, si })).filter(({ s }) => s.role === 'working')
          const backoffSets = entry.sets.map((s, si) => ({ s, si })).filter(({ s }) => s.role === 'backoff')
          const { working: lastWorking, backoff: lastBackoff } = lastPerformance(data.sessions, exercise.id)
          const firstWorkingSuggestion = workingSets[0]?.s.suggestion

          return (
            <section key={entry.exerciseId} className="rounded-2xl bg-surface border border-border overflow-hidden">
              {/* Záhlaví cviku */}
              <div className="flex items-center gap-3 p-4 border-b border-border">
                <ExerciseImage exercise={exercise} className="h-14 w-14 rounded-xl object-cover shrink-0" />
                <div className="flex-1 min-w-0">
                  <h2 className="font-display text-lg font-bold">{exercise.name}</h2>
                  <p className="text-xs text-muted">{exercise.muscleGroup} · {exercise.equipment}</p>
                </div>
                <button
                  onClick={() => { if (confirm(`Odebrat ${exercise.name} z tréninku?`)) removeEntry(ei) }}
                  className="text-muted hover:text-danger text-lg shrink-0 px-1"
                  aria-label="Odebrat cvik"
                >✕</button>
              </div>

              {/* Popis cviku */}
              {exercise.description && (
                <DescriptionBlock description={exercise.description} />
              )}

              {/* Minulý výkon */}
              {(lastWorking.length > 0 || lastBackoff.length > 0) && (
                <div className="px-4 py-2 bg-surface-2 border-b border-border">
                  <span className="text-xs font-semibold text-muted uppercase tracking-wide">Minule: </span>
                  {lastWorking.map((s, i) => (
                    <span key={i} className="text-xs text-fg">
                      {i > 0 && ' · '}{s.reps}×{s.weight} kg{s.rpe ? ` @${s.rpe}` : ''}
                    </span>
                  ))}
                  {lastBackoff.map((s, i) => (
                    <span key={i} className="text-xs text-accent ml-2">B: {s.reps}×{s.weight} kg</span>
                  ))}
                </div>
              )}

              <div className="p-4 space-y-4">
                {/* Warm-up sekce */}
                <div>
                  <div className="flex items-center justify-between px-3 pb-0.5">
                    <span className="text-xs font-semibold text-muted uppercase tracking-wide">Warm-up</span>
                    <button onClick={() => autoWarmup(ei)} className="text-[10px] text-muted/50 hover:text-accent border border-dashed border-border rounded px-2 py-0.5">Auto</button>
                  </div>
                  <div className="rounded-xl border border-border overflow-hidden">
                    {warmupSets.map(({ s, si }) => (
                      <div key={s.id} className="relative group">
                        <SetRow set={s} onChange={(p) => updateSet(ei, si, p)} />
                        <button onClick={() => removeSet(ei, si)} className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 text-[10px] text-muted/40 hover:text-danger transition">✕</button>
                      </div>
                    ))}
                    <button onClick={() => addSet(ei, 'warmup')} className="w-full text-xs text-muted hover:text-fg px-3 py-1.5 border-t border-dashed border-border">
                      + Přidat warm-up
                    </button>
                  </div>
                </div>

                {/* Working sekce */}
                <div>
                  <div className="px-3 pb-0.5">
                    <span className="text-xs font-semibold text-fg uppercase tracking-wide">Working série</span>
                  </div>
                  {firstWorkingSuggestion && (
                    <div className="flex items-center gap-2 rounded-lg bg-accent/10 border border-accent/20 px-3 py-2 mb-1">
                      <span className="text-sm">🎯</span>
                      <span className="text-xs text-accent font-semibold">{firstWorkingSuggestion.reason}</span>
                    </div>
                  )}
                  <div className="rounded-xl border border-border overflow-hidden">
                    {workingSets.map(({ s, si }) => (
                      <div key={s.id} className="relative group">
                        <SetRow set={s} onChange={(p) => updateSet(ei, si, p)} isWorking />
                        <button onClick={() => removeSet(ei, si)} className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 text-[10px] text-muted/40 hover:text-danger transition">✕</button>
                      </div>
                    ))}
                    <button onClick={() => addSet(ei, 'working')} className="w-full text-xs text-muted hover:text-fg px-3 py-1.5 border-t border-dashed border-border">
                      + Přidat working sérii
                    </button>
                  </div>
                </div>

                {/* Back-off sekce */}
                <div>
                  <div className="px-3 pb-0.5">
                    <span className="text-xs font-semibold text-accent uppercase tracking-wide">Back-off</span>
                  </div>
                  <div className="rounded-xl border border-border overflow-hidden">
                    {backoffSets.map(({ s, si }) => (
                      <div key={s.id} className="relative group">
                        <SetRow set={s} onChange={(p) => updateSet(ei, si, p)} />
                        <button onClick={() => removeSet(ei, si)} className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 text-[10px] text-muted/40 hover:text-danger transition">✕</button>
                      </div>
                    ))}
                    <button onClick={() => addSet(ei, 'backoff')} className="w-full text-xs text-accent/70 hover:text-accent px-3 py-1.5 border-t border-dashed border-accent/30">
                      + Přidat back-off
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )
        })}

        {/* Přidat cvik */}
        <button
          onClick={() => setShowExercisePicker(true)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border py-4 text-sm text-muted hover:text-fg hover:border-accent/50 transition"
        >
          <span className="text-lg">+</span> Přidat cvik
        </button>

        {showExercisePicker && (
          <ExercisePicker
            exercises={allExercises(data.customExercises)}
            selectedIds={entries.map((e) => e.exerciseId)}
            onToggle={addEntry}
            onClose={() => setShowExercisePicker(false)}
          />
        )}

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

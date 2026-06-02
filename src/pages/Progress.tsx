import { useMemo, useState } from 'react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { useAppState } from '@/state/AppStateContext'
import { epley1RM, countsTowardProgress, findExercise, allExercises, createId } from '@/core'
import type { WorkoutSession } from '@/core'
import { PageHeader, Card, Button } from '@/components/ui'
import { formatDateCZ } from '@/lib/format'

type Metric = 'maxWeight' | 'e1rm' | 'volume'
const METRIC_LABELS: Record<Metric, string> = { maxWeight: 'Max váha (kg)', e1rm: 'Odh. 1RM (kg)', volume: 'Objem (kg)' }

function getDataPoints(sessions: WorkoutSession[], exerciseId: string, metric: Metric) {
  return sessions
    .filter(s => s.entries.some(e => e.exerciseId === exerciseId))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(session => {
      const entry = session.entries.find(e => e.exerciseId === exerciseId)!
      const scoringSets = entry.sets.filter(countsTowardProgress)
      let value = 0
      if (metric === 'maxWeight') value = Math.max(0, ...scoringSets.map(s => s.weight))
      else if (metric === 'e1rm') value = Math.max(0, ...scoringSets.map(s => epley1RM(s.weight, s.reps)))
      else value = scoringSets.reduce((sum, s) => sum + s.weight * s.reps, 0)
      return { date: formatDateCZ(session.date), value: Math.round(value * 10) / 10 }
    })
}

function PRList({ sessions }: { sessions: WorkoutSession[] }) {
  const prs = useMemo(() => {
    const map = new Map<string, { name: string; weight: number; reps: number; date: string; e1rm: number }>()
    for (const session of sessions) {
      for (const entry of session.entries) {
        for (const set of entry.sets) {
          if (!set.isPR) continue
          const e1rm = epley1RM(set.weight, set.reps)
          const existing = map.get(entry.exerciseId)
          if (!existing || e1rm > existing.e1rm) {
            map.set(entry.exerciseId, { name: entry.exerciseName, weight: set.weight, reps: set.reps, date: session.date, e1rm })
          }
        }
      }
    }
    return [...map.values()].sort((a, b) => b.e1rm - a.e1rm)
  }, [sessions])

  if (!prs.length) return <p className="text-sm text-muted text-center py-4">Zatím žádné PR. Odtrenuj první trénink!</p>

  return (
    <div className="space-y-1.5">
      {prs.map((pr, i) => (
        <div key={i} className="flex items-center gap-3 rounded-card border border-border bg-surface px-3 py-2">
          <span className="font-display text-lg font-bold text-accent w-7 text-center">{i + 1}</span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold truncate">{pr.name}</div>
            <div className="text-xs text-muted">{formatDateCZ(pr.date)}</div>
          </div>
          <div className="text-right">
            <div className="font-display font-bold tabular">{pr.reps}×{pr.weight} kg</div>
            <div className="text-xs text-muted">1RM≈{Math.round(pr.e1rm)} kg</div>
          </div>
        </div>
      ))}
    </div>
  )
}

export function Progress() {
  const { data, logBodyWeight, deleteBodyWeightEntry, addGoal, deleteGoal } = useAppState()
  const exercises = allExercises(data.customExercises)

  // Cviky, které se aspoň jednou odcvičily
  const loggedIds = useMemo(() => {
    const ids = new Set<string>()
    data.sessions.forEach(s => s.entries.forEach(e => ids.add(e.exerciseId)))
    return [...ids]
  }, [data.sessions])

  const [selectedId, setSelectedId] = useState<string>(loggedIds[0] ?? '')
  const [metric, setMetric] = useState<Metric>('maxWeight')

  const chartData = useMemo(
    () => selectedId ? getDataPoints(data.sessions, selectedId, metric) : [],
    [data.sessions, selectedId, metric]
  )

  const exercise = exercises.find(e => e.id === selectedId)

  const currentGoal = data.goals.find((g) => g.exerciseId === selectedId)
  const [goalInput, setGoalInput] = useState('')
  const [deadlineInput, setDeadlineInput] = useState('')

  const currentE1RM = useMemo(() => {
    if (!selectedId) return 0
    const relevantSessions = data.sessions
      .filter((s) => s.entries.some((e) => e.exerciseId === selectedId))
      .sort((a, b) => b.date.localeCompare(a.date))
    if (relevantSessions.length === 0) return 0
    const entry = relevantSessions[0].entries.find((e) => e.exerciseId === selectedId)!
    const scoringSets = entry.sets.filter(countsTowardProgress)
    if (scoringSets.length === 0) return 0
    return Math.max(...scoringSets.map((s) => Math.round(epley1RM(s.weight, s.reps))))
  }, [data.sessions, selectedId])

  function handleAddGoal() {
    const target = parseFloat(goalInput)
    if (!selectedId || isNaN(target) || target <= 0) return
    const ex = exercises.find((e) => e.id === selectedId)
    if (!ex) return
    if (currentGoal) deleteGoal(currentGoal.id)
    addGoal({
      id: createId(),
      exerciseId: selectedId,
      exerciseName: ex.name,
      targetE1RM: target,
      deadline: deadlineInput || undefined,
      createdAt: new Date().toISOString(),
    })
    setGoalInput('')
    setDeadlineInput('')
  }

  const today = new Date().toISOString().slice(0, 10)
  const todayEntry = data.bodyWeightLog.find((e) => e.date === today)
  const lastWeightEntry = data.bodyWeightLog.length > 0
    ? [...data.bodyWeightLog].sort((a, b) => b.date.localeCompare(a.date))[0]
    : null
  const [weightInput, setWeightInput] = useState(todayEntry ? String(todayEntry.kg) : '')

  const weightChartData = useMemo(
    () =>
      [...data.bodyWeightLog]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((e) => ({ date: formatDateCZ(e.date + 'T12:00:00'), value: e.kg })),
    [data.bodyWeightLog],
  )

  function handleSaveWeight() {
    const kg = parseFloat(weightInput)
    if (isNaN(kg) || kg < 20 || kg > 300) return
    logBodyWeight({ date: today, kg })
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Progres" subtitle="Grafy a rekordy" />

      {/* Tělesná váha — quick input */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Dnešní váha</h2>
          {lastWeightEntry && lastWeightEntry.date !== today && (
            <span className="text-xs text-muted">Naposledy: {lastWeightEntry.kg} kg</span>
          )}
        </div>
        <div className="flex gap-2 items-center">
          <input
            type="number"
            inputMode="decimal"
            placeholder="75.5"
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
            className="h-11 flex-1 rounded-btn bg-surface-2 px-4 text-sm text-fg placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent"
          />
          <span className="text-sm text-muted shrink-0">kg</span>
          <Button size="sm" onClick={handleSaveWeight} disabled={!weightInput}>
            {todayEntry ? 'Aktualizovat' : 'Uložit'}
          </Button>
        </div>
      </Card>

      {loggedIds.length === 0 ? (
        <p className="text-center text-sm text-muted py-8">Zatím žádná data. Odtrénuj první trénink!</p>
      ) : (
        <>
          {/* Výběr cviku */}
          <select
            value={selectedId}
            onChange={e => setSelectedId(e.target.value)}
            className="h-12 w-full rounded-btn bg-surface-2 px-4 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent"
          >
            {loggedIds.map(id => {
              const ex = findExercise(id, data.customExercises) ?? exercises.find(e => e.id === id)
              return <option key={id} value={id}>{ex?.name ?? id}</option>
            })}
          </select>

          {/* Metriky */}
          <div className="flex gap-1 rounded-btn bg-surface-2 p-1">
            {(Object.keys(METRIC_LABELS) as Metric[]).map(m => (
              <button
                key={m}
                onClick={() => setMetric(m)}
                className={`flex-1 rounded-[0.55rem] py-2 text-xs font-semibold transition ${metric === m ? 'bg-accent text-accent-fg' : 'text-muted'}`}
              >
                {m === 'maxWeight' ? 'Váha' : m === 'e1rm' ? '1RM' : 'Objem'}
              </button>
            ))}
          </div>

          {/* Graf */}
          <Card className="p-0 overflow-hidden">
            <div className="px-4 pt-3 pb-1">
              <div className="font-display text-sm font-bold">{exercise?.name ?? selectedId}</div>
              <div className="text-xs text-muted">{METRIC_LABELS[metric]}</div>
            </div>
            {chartData.length < 2 ? (
              <p className="text-center text-xs text-muted py-8">Potřebuješ aspoň 2 tréninky pro zobrazení trendu.</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={chartData} margin={{ top: 8, right: 16, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#c6ff00" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#c6ff00" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2e" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#8a8a93', fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fill: '#8a8a93', fontSize: 10 }} tickLine={false} axisLine={false} width={40} />
                  <Tooltip
                    contentStyle={{ background: '#161618', border: '1px solid #2a2a2e', borderRadius: 12, fontSize: 12 }}
                    labelStyle={{ color: '#fafafa', fontWeight: 700 }}
                    itemStyle={{ color: '#c6ff00' }}
                  />
                  <Area type="monotone" dataKey="value" stroke="#c6ff00" strokeWidth={2} fill="url(#grad)" dot={{ fill: '#c6ff00', r: 3 }} activeDot={{ r: 5 }} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </Card>
        </>
      )}

      {/* Cíl pro cvik */}
      {loggedIds.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Cíl pro cvik</h2>
          <Card className="space-y-3">
            {currentGoal ? (
              <>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">
                      {currentE1RM >= currentGoal.targetE1RM ? '🏆 Dosaženo!' : `${currentE1RM} / ${currentGoal.targetE1RM} kg 1RM`}
                    </span>
                    <span className="text-xs text-muted">
                      {Math.min(100, Math.round((currentE1RM / currentGoal.targetE1RM) * 100))} %
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-surface-2 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-accent transition-all"
                      style={{ width: `${Math.min(100, Math.round((currentE1RM / currentGoal.targetE1RM) * 100))}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span>Cíl: {currentGoal.targetE1RM} kg 1RM</span>
                    {currentGoal.deadline && <span>Deadline: {currentGoal.deadline}</span>}
                  </div>
                </div>
                <Button variant="danger" size="sm" className="w-full" onClick={() => deleteGoal(currentGoal.id)}>
                  Smazat cíl
                </Button>
              </>
            ) : (
              <>
                <p className="text-xs text-muted">Nastav cílový odhadovaný 1RM pro <strong>{exercise?.name ?? 'tento cvik'}</strong>.</p>
                <div className="flex gap-2">
                  <input
                    type="number"
                    inputMode="decimal"
                    placeholder="120"
                    value={goalInput}
                    onChange={(e) => setGoalInput(e.target.value)}
                    className="h-10 flex-1 rounded-btn bg-surface-2 px-3 text-sm text-fg placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                  <span className="flex items-center text-sm text-muted shrink-0">kg 1RM</span>
                </div>
                <div className="flex gap-2 items-center">
                  <input
                    type="date"
                    value={deadlineInput}
                    onChange={(e) => setDeadlineInput(e.target.value)}
                    className="h-10 flex-1 rounded-btn bg-surface-2 px-3 text-sm text-muted focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                  <span className="text-xs text-muted shrink-0">deadline (volitelné)</span>
                </div>
                <Button size="sm" className="w-full" onClick={handleAddGoal} disabled={!goalInput}>
                  Nastavit cíl
                </Button>
              </>
            )}
          </Card>
        </section>
      )}

      {/* PR seznam */}
      <section className="space-y-2">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Osobní rekordy</h2>
        <PRList sessions={data.sessions} />
      </section>

      {/* Tělesná váha — graf */}
      {data.bodyWeightLog.length >= 2 && (
        <section className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Tělesná váha</h2>
          <Card className="p-0 overflow-hidden">
            <div className="px-4 pt-3 pb-1 flex items-center justify-between">
              <div>
                <div className="font-display text-sm font-bold">
                  {lastWeightEntry?.kg} kg
                </div>
                <div className="text-xs text-muted">Aktuální váha</div>
              </div>
              {lastWeightEntry && (
                <button
                  onClick={() => deleteBodyWeightEntry(lastWeightEntry.date)}
                  className="text-xs text-muted hover:text-danger"
                >
                  Smazat poslední
                </button>
              )}
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={weightChartData} margin={{ top: 8, right: 16, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#c6ff00" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#c6ff00" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2e" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#8a8a93', fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: '#8a8a93', fontSize: 10 }} tickLine={false} axisLine={false} width={40} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{ background: '#161618', border: '1px solid #2a2a2e', borderRadius: 12, fontSize: 12 }}
                  labelStyle={{ color: '#fafafa', fontWeight: 700 }}
                  itemStyle={{ color: '#c6ff00' }}
                />
                <Area type="monotone" dataKey="value" stroke="#c6ff00" strokeWidth={2} fill="url(#weightGrad)" dot={{ fill: '#c6ff00', r: 3 }} activeDot={{ r: 5 }} />
              </AreaChart>
            </ResponsiveContainer>
          </Card>
        </section>
      )}
    </div>
  )
}

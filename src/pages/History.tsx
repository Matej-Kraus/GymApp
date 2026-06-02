import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppState } from '@/state/AppStateContext'
import { sessionVolume, countScoringSets, epley1RM, findExercise } from '@/core'
import type { WorkoutSession, Exercise } from '@/core'
import { Button, Card, PageHeader, Stat, cn } from '@/components/ui'
import { formatDateCZ, formatLongCZ } from '@/lib/format'

// ── Kalendář ──────────────────────────────────────────────────────────────

const DAYS = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne']
const MONTHS_CZ = ['Leden','Únor','Březen','Duben','Květen','Červen','Červenec','Srpen','Září','Říjen','Listopad','Prosinec']

function isoDate(d: Date) {
  return d.toISOString().slice(0, 10)
}

function Calendar({
  year, month,
  trainingDays,
  selected,
  onSelect,
  onPrev,
  onNext,
}: {
  year: number; month: number
  trainingDays: Set<string>
  selected: string | null
  onSelect: (d: string) => void
  onPrev: () => void; onNext: () => void
}) {
  const firstDay = new Date(year, month, 1)
  const startOffset = (firstDay.getDay() + 6) % 7 // Po=0
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells: (number | null)[] = [
    ...Array(startOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  const today = isoDate(new Date())

  return (
    <div className="rounded-card border border-border bg-surface p-3">
      <div className="flex items-center justify-between mb-3">
        <button onClick={onPrev} className="size-8 rounded-lg text-muted hover:text-fg">‹</button>
        <span className="font-display font-bold">{MONTHS_CZ[month]} {year}</span>
        <button onClick={onNext} className="size-8 rounded-lg text-muted hover:text-fg">›</button>
      </div>
      <div className="grid grid-cols-7 gap-0.5">
        {DAYS.map(d => <div key={d} className="text-center text-[10px] font-semibold text-muted py-1">{d}</div>)}
        {cells.map((day, i) => {
          if (!day) return <div key={i} />
          const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
          const hasWorkout = trainingDays.has(key)
          const isSelected = selected === key
          const isToday = key === today
          return (
            <button
              key={key}
              onClick={() => hasWorkout && onSelect(key)}
              className={`relative flex h-9 items-center justify-center rounded-lg text-sm font-medium transition
                ${isSelected ? 'bg-accent text-accent-fg' : isToday ? 'border border-accent/40 text-fg' : 'text-fg'}
                ${hasWorkout && !isSelected ? 'bg-surface-2' : ''}
                ${!hasWorkout ? 'text-muted cursor-default' : 'cursor-pointer hover:bg-surface-2'}
              `}
            >
              {day}
              {hasWorkout && !isSelected && (
                <span className="absolute bottom-1 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-accent" />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ── Detail tréninku ────────────────────────────────────────────────────────

function WorkoutDetail({ session, onDelete, onRepeat }: {
  session: WorkoutSession
  onDelete: () => void
  onRepeat: () => void
}) {
  const vol = Math.round(sessionVolume(session))
  const sets = countScoringSets(session)
  const hasPR = session.entries.some(e => e.sets.some(s => s.isPR))

  return (
    <Card className="space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <div className="font-display text-xl font-bold">{session.splitName}</div>
          <div className="text-xs text-muted">{formatLongCZ(session.date)}
            {session.durationMinutes ? ` · ${session.durationMinutes} min` : ''}
          </div>
        </div>
        {hasPR && <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs font-bold text-accent">PR</span>}
      </div>

      <div className="flex gap-6">
        <div><div className="font-display text-2xl font-bold tabular">{vol.toLocaleString('cs-CZ')}<span className="ml-1 text-xs text-muted">kg</span></div><div className="text-xs text-muted">Objem</div></div>
        <div><div className="font-display text-2xl font-bold tabular">{sets}</div><div className="text-xs text-muted">Sérií</div></div>
      </div>

      {session.entries.map(entry => (
        <div key={entry.exerciseId} className="space-y-1">
          <div className="text-sm font-semibold">{entry.exerciseName}</div>
          <div className="space-y-0.5">
            {entry.sets.filter(s => s.completed).map((s, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-muted">
                <span className={s.role === 'warmup' ? 'text-muted/50' : s.role === 'backoff' ? 'text-accent/70' : 'text-fg'}>
                  {s.role === 'warmup' ? 'W' : s.role === 'backoff' ? 'B' : `${i + 1}`}
                </span>
                <span className="font-bold text-fg">{s.reps}×{s.weight} kg</span>
                {s.rpe && <span>@{s.rpe}</span>}
                <span>1RM≈{Math.round(epley1RM(s.weight, s.reps))} kg</span>
                {s.isPR && <span className="font-bold text-accent">PR</span>}
              </div>
            ))}
          </div>
        </div>
      ))}

      {session.notes && <p className="text-xs text-muted italic">„{session.notes}"</p>}

      <div className="flex gap-2 pt-1">
        <Button variant="secondary" size="sm" className="flex-1" onClick={onRepeat}>Zopakovat</Button>
        <Button variant="danger" size="sm" onClick={onDelete}>Smazat</Button>
      </div>
    </Card>
  )
}

// ── Hlavní stránka ─────────────────────────────────────────────────────────

export function History() {
  const { data, deleteSession } = useAppState()
  const navigate = useNavigate()
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth())
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'calendar' | 'exercise'>('calendar')
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('')

  const trainingDays = new Set(data.sessions.map(s => s.date.slice(0, 10)))

  const sessionsOnDay = selectedDate
    ? data.sessions.filter(s => s.date.slice(0, 10) === selectedDate)
      .sort((a, b) => b.date.localeCompare(a.date))
    : []

  const loggedExercises = useMemo<Exercise[]>(() => {
    const ids = new Set<string>()
    data.sessions.forEach((s) => s.entries.forEach((e) => ids.add(e.exerciseId)))
    return [...ids]
      .map((id) => findExercise(id, data.customExercises))
      .filter((e): e is Exercise => !!e)
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [data.sessions, data.customExercises])

  const exerciseForHistory = selectedExerciseId || loggedExercises[0]?.id || ''

  const sessionsWithExercise = useMemo(() => {
    if (!exerciseForHistory) return []
    return data.sessions
      .filter((s) => s.entries.some((e) => e.exerciseId === exerciseForHistory))
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [data.sessions, exerciseForHistory])

  const exerciseStats = useMemo(() => {
    if (!exerciseForHistory || sessionsWithExercise.length === 0) return null
    const allSets = sessionsWithExercise.flatMap((s) =>
      s.entries.find((e) => e.exerciseId === exerciseForHistory)?.sets
        .filter((set) => set.role === 'working' && set.completed) ?? []
    )
    const maxWeight = allSets.length ? Math.max(...allSets.map((s) => s.weight)) : 0
    return { count: sessionsWithExercise.length, maxWeight }
  }, [sessionsWithExercise, exerciseForHistory])

  function prevMonth() {
    if (month === 0) { setYear(y => y - 1); setMonth(11) } else setMonth(m => m - 1)
  }
  function nextMonth() {
    if (month === 11) { setYear(y => y + 1); setMonth(0) } else setMonth(m => m + 1)
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Historie" subtitle={`${data.sessions.length} tréninků`} />

      {/* Tab přepínač */}
      <div className="flex gap-1 rounded-btn bg-surface-2 p-1">
        {(['calendar', 'exercise'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              'flex-1 rounded-[0.55rem] py-2 text-xs font-semibold transition',
              activeTab === tab ? 'bg-accent text-accent-fg' : 'text-muted',
            )}
          >
            {tab === 'calendar' ? 'Kalendář' : 'Cvik'}
          </button>
        ))}
      </div>

      {activeTab === 'calendar' ? (
        <>
          <Calendar
            year={year} month={month}
            trainingDays={trainingDays}
            selected={selectedDate}
            onSelect={setSelectedDate}
            onPrev={prevMonth} onNext={nextMonth}
          />
          {selectedDate && sessionsOnDay.length === 0 && (
            <p className="text-center text-sm text-muted">{formatDateCZ(selectedDate + 'T12:00:00')}</p>
          )}
          {sessionsOnDay.map((session) => (
            <WorkoutDetail
              key={session.id}
              session={session}
              onDelete={() => {
                if (confirm('Smazat tento trénink?')) {
                  deleteSession(session.id)
                  if (sessionsOnDay.length === 1) setSelectedDate(null)
                }
              }}
              onRepeat={() => {
                if (session.splitId) navigate(`/workout/${session.splitId}`)
              }}
            />
          ))}
          {data.sessions.length === 0 && (
            <p className="text-center text-sm text-muted py-8">Zatím žádné odtrénované tréninky.</p>
          )}
        </>
      ) : (
        <div className="space-y-4">
          {loggedExercises.length === 0 ? (
            <p className="text-center text-sm text-muted py-8">Zatím žádné odtrénované cviky.</p>
          ) : (
            <>
              <select
                value={exerciseForHistory}
                onChange={(e) => setSelectedExerciseId(e.target.value)}
                className="h-12 w-full rounded-btn bg-surface-2 px-4 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent"
              >
                {loggedExercises.map((ex) => (
                  <option key={ex.id} value={ex.id}>{ex.name}</option>
                ))}
              </select>

              {exerciseStats && (
                <div className="grid grid-cols-2 gap-3">
                  <Stat label="Odtrénováno" value={exerciseStats.count} unit="×" />
                  <Stat label="Max váha" value={exerciseStats.maxWeight} unit="kg" />
                </div>
              )}

              <div className="space-y-2">
                {sessionsWithExercise.map((session) => {
                  const entry = session.entries.find((e) => e.exerciseId === exerciseForHistory)!
                  const working = entry.sets.filter((s) => s.role === 'working' && s.completed)
                  const backoff = entry.sets.filter((s) => s.role === 'backoff' && s.completed)
                  const warmups = entry.sets.filter((s) => s.role === 'warmup' && s.completed)
                  return (
                    <Card key={session.id} className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-display font-bold">{session.splitName}</span>
                        <span className="text-xs text-muted">{formatLongCZ(session.date)}</span>
                      </div>
                      <div className="text-xs text-muted space-y-0.5">
                        {warmups.length > 0 && (
                          <div>W: {warmups.map((s) => `${s.reps}×${s.weight}`).join(', ')} kg</div>
                        )}
                        {working.map((s, i) => (
                          <div key={i}>
                            {i + 1}: <span className="text-fg font-semibold">{s.reps}×{s.weight} kg</span>
                            {s.rpe ? <span> @{s.rpe}</span> : null}
                            {s.isPR ? <span className="text-accent font-bold"> PR</span> : null}
                          </div>
                        ))}
                        {backoff.map((s, i) => (
                          <div key={i}>
                            B: <span className="text-accent font-semibold">{s.reps}×{s.weight} kg</span>
                          </div>
                        ))}
                      </div>
                    </Card>
                  )
                })}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

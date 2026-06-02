import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAppState } from '@/state/AppStateContext'
import { Card, EmptyState, PageHeader, Stat, buttonClasses, cn } from '@/components/ui'
import { DumbbellIcon, PlusIcon } from '@/components/icons'
import { formatLongCZ, isThisMonth, isThisWeek } from '@/lib/format'
import { sessionVolume, countScoringSets, workoutStreakWeeks, volumeLast30Days, topMuscleGroup } from '@/core'
import { TrainingHeatmap } from '@/components/TrainingHeatmap'

export function Dashboard() {
  const { data } = useAppState()
  const navigate = useNavigate()
  const { splits, sessions } = data
  const [showSplitPicker, setShowSplitPicker] = useState(false)
  const [splitPickerStep, setSplitPickerStep] = useState<string>('groups')

  const hasSplits = splits.length > 0
  const lastSession = sessions.length > 0
    ? [...sessions].sort((a, b) => b.date.localeCompare(a.date))[0]
    : null

  const weekCount = sessions.filter((s) => isThisWeek(s.date)).length
  const monthCount = sessions.filter((s) => isThisMonth(s.date)).length

  const streakWeeks = workoutStreakWeeks(sessions)
  const vol30 = Math.round(volumeLast30Days(sessions))
  const topMuscle = topMuscleGroup(sessions, data.customExercises)

  const MUSCLE_CZ: Record<string, string> = {
    Chest: 'Hrudník', Back: 'Záda', Legs: 'Nohy',
    Shoulders: 'Ramena', Arms: 'Paže', Core: 'Core',
  }

  const todayRaw = formatLongCZ(new Date().toISOString())
  const today = todayRaw.charAt(0).toUpperCase() + todayRaw.slice(1)

  type GroupEntry = { groupName: string; splits: typeof splits }
  const groupMap = new Map<string, GroupEntry>()
  for (const split of splits) {
    const key = split.groupId ?? '__custom__'
    const name = split.groupName ?? 'Vlastní splity'
    if (!groupMap.has(key)) groupMap.set(key, { groupName: name, splits: [] })
    groupMap.get(key)!.splits.push(split)
  }
  const groups = [...groupMap.entries()]

  return (
    <div className="space-y-6">
      <PageHeader title="Workout" subtitle={today} />

      {/* Hlavní CTA */}
      <button
        disabled={!hasSplits}
        onClick={() => setShowSplitPicker(true)}
        className={cn(buttonClasses('primary', 'lg'), 'w-full')}
      >
        Spustit trénink
      </button>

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

          {sessions.length > 0 && (
            <div className="grid grid-cols-2 gap-3">
              <Stat
                label="Streak"
                value={streakWeeks}
                unit={streakWeeks === 1 ? 'týden' : streakWeeks < 5 ? 'týdny' : 'týdnů'}
              />
              <Stat
                label="Objem 30 dní"
                value={vol30.toLocaleString('cs-CZ')}
                unit="kg"
              />
              {topMuscle && (
                <div className="col-span-2">
                  <Stat label="Nejčastěji trénováno" value={MUSCLE_CZ[topMuscle] ?? topMuscle} />
                </div>
              )}
            </div>
          )}

          {sessions.length > 0 && (
            <TrainingHeatmap sessions={sessions} />
          )}

          {lastSession && (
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
                      {countScoringSets(lastSession)}
                    </div>
                    <div className="mt-1 text-xs text-muted">Sérií</div>
                  </div>
                </div>
              </Card>
            </section>
          )}
        </>
      )}

      {/* Výběr splitu (modal) */}
      {showSplitPicker && (
        <div className="fixed inset-0 z-50 flex flex-col bg-bg/95 backdrop-blur-sm">
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col p-4 pt-8">

            {splitPickerStep === 'groups' ? (
              <>
                <div className="flex items-center justify-between mb-5">
                  <h2 className="font-display text-xl font-bold">Vyber trénink</h2>
                  <button
                    onClick={() => { setShowSplitPicker(false); setSplitPickerStep('groups') }}
                    className="text-muted hover:text-fg text-xl"
                  >✕</button>
                </div>
                <ul className="space-y-2">
                  {/* Volný trénink */}
                  <button
                    onClick={() => { setShowSplitPicker(false); setSplitPickerStep('groups'); navigate('/workout/free') }}
                    className="flex w-full items-center gap-3 rounded-card border border-dashed border-border bg-surface px-4 py-3.5 text-left hover:border-accent/50 transition mb-2"
                  >
                    <span className="text-xl">⚡</span>
                    <div>
                      <span className="font-display text-base font-bold">Volný trénink</span>
                      <div className="text-xs text-muted mt-0.5">Bez splitu — přidáš cviky sám</div>
                    </div>
                  </button>
                  {groups.map(([groupId, group]) => {
                    const hasOnlyOne = group.splits.length === 1
                    return (
                      <button
                        key={groupId}
                        onClick={() => {
                          if (hasOnlyOne) {
                            setShowSplitPicker(false)
                            setSplitPickerStep('groups')
                            navigate(`/workout/${group.splits[0].id}`)
                          } else {
                            setSplitPickerStep(groupId)
                          }
                        }}
                        className="flex w-full items-center justify-between rounded-card border border-border bg-surface px-4 py-4 text-left hover:border-accent/50 transition"
                      >
                        <div>
                          <span className="font-display text-lg font-bold">{group.groupName}</span>
                          <div className="text-xs text-muted mt-0.5">{group.splits.length} {group.splits.length === 1 ? 'den' : group.splits.length < 5 ? 'dny' : 'dní'}</div>
                        </div>
                        {!hasOnlyOne && <span className="text-muted">›</span>}
                      </button>
                    )
                  })}
                </ul>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-5">
                  <button
                    onClick={() => setSplitPickerStep('groups')}
                    className="text-muted hover:text-fg text-xl"
                  >‹</button>
                  <h2 className="font-display text-xl font-bold flex-1">
                    {groupMap.get(splitPickerStep)?.groupName}
                  </h2>
                  <button
                    onClick={() => { setShowSplitPicker(false); setSplitPickerStep('groups') }}
                    className="text-muted hover:text-fg text-xl"
                  >✕</button>
                </div>
                <ul className="space-y-2">
                  {(groupMap.get(splitPickerStep)?.splits ?? []).map((split) => (
                    <button
                      key={split.id}
                      onClick={() => {
                        setShowSplitPicker(false)
                        setSplitPickerStep('groups')
                        navigate(`/workout/${split.id}`)
                      }}
                      className="flex w-full items-center justify-between rounded-card border border-border bg-surface px-4 py-4 text-left hover:border-accent/50 transition"
                    >
                      <div>
                        <span className="font-display text-lg font-bold">{split.name}</span>
                        <div className="text-xs text-muted mt-0.5">{split.exerciseIds.length} cviků</div>
                      </div>
                      <span className="text-muted">›</span>
                    </button>
                  ))}
                </ul>
              </>
            )}

          </div>
        </div>
      )}
    </div>
  )
}

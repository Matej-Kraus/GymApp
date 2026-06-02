# Dashboard Stats, Historie per cvik, Tělesná váha — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Přidat rozšířené statistiky na dashboard (streak, objem 30 dní, nejčastější svalová skupina), filtrování historie podle cviku a log tělesné váhy s grafem.

**Architecture:** Minimální datová změna — `AppData` dostane `bodyWeightLog: BodyWeightEntry[]`. Tři nové čisté funkce v `stats.ts`. Zbytek jsou UI změny v existujících stránkách. Zpětně kompatibilní.

**Tech Stack:** React 19, TypeScript, Vite 8, Tailwind v4, Recharts, Vitest

---

## File Map

| Soubor | Akce |
|--------|------|
| `src/core/types.ts` | Add `BodyWeightEntry`, extend `AppData` |
| `src/core/storage.ts` | `deserialize` + `emptyData` doplní `bodyWeightLog` |
| `src/core/stats.ts` | Přidat `workoutStreakWeeks`, `volumeLast30Days`, `topMuscleGroup` |
| `src/core/index.ts` | Export `BodyWeightEntry` |
| `src/core/progression.test.ts` | Testy pro nové stats funkce |
| `src/state/AppStateContext.tsx` | `logBodyWeight`, `deleteBodyWeightEntry` |
| `src/pages/Dashboard.tsx` | 3 nové Stat karty |
| `src/pages/History.tsx` | Tab přepínač + exercise view |
| `src/pages/Progress.tsx` | Body weight formulář + graf |

---

## Task 1: Datový model a storage

**Files:**
- Modify: `src/core/types.ts`
- Modify: `src/core/storage.ts`
- Modify: `src/core/index.ts`

- [ ] **Přidej BodyWeightEntry do types.ts**

Za `export interface Settings {` přidej před ní nový typ:

```ts
/** Jeden záznam tělesné váhy. */
export interface BodyWeightEntry {
  /** Datum ve formátu "YYYY-MM-DD". */
  date: string
  kg: number
}
```

Do `AppData` přidej pole:

```ts
export interface AppData {
  version: number
  customExercises: Exercise[]
  splits: Split[]
  sessions: WorkoutSession[]
  settings: Settings
  /** Log tělesné váhy — jeden záznam na den. */
  bodyWeightLog: BodyWeightEntry[]
}
```

- [ ] **Uprav emptyData a deserialize v storage.ts**

V `emptyData()` přidej:
```ts
export function emptyData(): AppData {
  return {
    version: DATA_VERSION,
    customExercises: [],
    splits: [],
    sessions: [],
    settings: { ...defaultSettings },
    bodyWeightLog: [],
  }
}
```

V `deserialize()` přidej do return objektu:
```ts
bodyWeightLog: parsed.bodyWeightLog ?? [],
```

- [ ] **Exportuj BodyWeightEntry z core/index.ts**

`src/core/index.ts` již má `export * from './types'` — žádná změna není potřeba, BodyWeightEntry se exportuje automaticky.

- [ ] **Ověř kompilaci**

```bash
npx tsc --noEmit
```

Očekáváno: žádné chyby.

- [ ] **Commit**

```bash
git add src/core/types.ts src/core/storage.ts
git commit -m "feat: add BodyWeightEntry type and bodyWeightLog to AppData"
```

---

## Task 2: Nové statistické funkce

**Files:**
- Modify: `src/core/stats.ts`
- Modify: `src/core/progression.test.ts`

- [ ] **Přidej importy do stats.ts**

Přidej na začátek souboru za existující import:

```ts
import type { Exercise } from './types'
import { findExercise } from './exerciseDb'
```

- [ ] **Napiš testy pro nové funkce**

Přidej do `src/core/progression.test.ts` na konec:

```ts
import { workoutStreakWeeks, volumeLast30Days, topMuscleGroup } from './stats'
import type { WorkoutSession } from './types'

const DAY_MS = 86_400_000

function makeSession(daysAgo: number, exerciseId = 'bench-barbell', muscleGroup = 'Chest'): WorkoutSession {
  return {
    id: `test-${daysAgo}`,
    date: new Date(Date.now() - daysAgo * DAY_MS).toISOString(),
    splitId: null,
    splitName: 'Test',
    durationMinutes: 60,
    notes: '',
    entries: [{
      exerciseId,
      exerciseName: 'Test',
      sets: [{ weight: 100, reps: 5, rpe: 8, completed: true, role: 'working', isPR: false }],
    }],
  }
}

describe('volumeLast30Days', () => {
  it('vrátí 0 pro prázdný seznam', () => {
    expect(volumeLast30Days([])).toBe(0)
  })

  it('počítá jen tréninky za posledních 30 dní', () => {
    const sessions = [
      makeSession(5),   // v rozsahu — 100×5 = 500
      makeSession(20),  // v rozsahu — 500
      makeSession(40),  // mimo rozsah
    ]
    expect(volumeLast30Days(sessions)).toBe(1000)
  })
})

describe('topMuscleGroup', () => {
  it('vrátí null pro prázdný seznam', () => {
    expect(topMuscleGroup([], [])).toBeNull()
  })

  it('vrátí nejčastější svalovou skupinu', () => {
    const sessions = [
      makeSession(1, 'bench-barbell'),   // Chest
      makeSession(2, 'bench-barbell'),   // Chest
      makeSession(3, 'squat'),           // Legs
    ]
    expect(topMuscleGroup(sessions, [])).toBe('Chest')
  })
})

describe('workoutStreakWeeks', () => {
  it('vrátí 0 pro prázdný seznam', () => {
    expect(workoutStreakWeeks([])).toBe(0)
  })

  it('vrátí aspoň 1 pro trénink tento nebo minulý týden', () => {
    const sessions = [makeSession(3)]
    expect(workoutStreakWeeks(sessions)).toBeGreaterThanOrEqual(1)
  })

  it('vrátí 0 pro trénink starší než 2 týdny bez aktuálního', () => {
    const sessions = [makeSession(20)]
    expect(workoutStreakWeeks(sessions)).toBe(0)
  })
})
```

- [ ] **Spusť testy — očekávej FAIL pro nové testy**

```bash
npx vitest run
```

Očekáváno: nové testy selžou s "is not a function".

- [ ] **Implementuj nové funkce v stats.ts**

Přidej na konec `src/core/stats.ts`:

```ts
/**
 * Počet po sobě jdoucích kalendářních týdnů (Po–Ne) s ≥1 tréninkem,
 * počítáno dozadu od aktuálního/posledního týdne.
 */
export function workoutStreakWeeks(sessions: WorkoutSession[]): number {
  if (sessions.length === 0) return 0

  function getMonday(dateStr: string): string {
    const d = new Date(dateStr)
    const day = d.getDay() // 0=Ne, 1=Po…
    d.setDate(d.getDate() - (day === 0 ? 6 : day - 1))
    d.setHours(0, 0, 0, 0)
    return d.toISOString().slice(0, 10)
  }

  const trainingWeeks = new Set(sessions.map((s) => getMonday(s.date)))
  const currentWeek = getMonday(new Date().toISOString())

  const start = new Date(currentWeek)
  // Pokud tento týden ještě nebyl trénink, začni od minulého
  if (!trainingWeeks.has(currentWeek)) {
    start.setDate(start.getDate() - 7)
  }

  let streak = 0
  while (trainingWeeks.has(start.toISOString().slice(0, 10))) {
    streak++
    start.setDate(start.getDate() - 7)
  }
  return streak
}

/** Celkový objem (kg) za posledních 30 dní. */
export function volumeLast30Days(sessions: WorkoutSession[]): number {
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - 30)
  const cutoffStr = cutoff.toISOString()
  return sessions
    .filter((s) => s.date >= cutoffStr)
    .reduce((sum, s) => sum + sessionVolume(s), 0)
}

/**
 * Nejčastěji trénovaná svalová skupina z posledních `n` tréninků.
 * Vrátí null pokud nejsou žádná data.
 */
export function topMuscleGroup(
  sessions: WorkoutSession[],
  customExercises: Exercise[],
  n = 10,
): string | null {
  const recent = [...sessions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, n)
  if (recent.length === 0) return null

  const counts = new Map<string, number>()
  for (const session of recent) {
    for (const entry of session.entries) {
      const ex = findExercise(entry.exerciseId, customExercises)
      if (!ex) continue
      counts.set(ex.muscleGroup, (counts.get(ex.muscleGroup) ?? 0) + 1)
    }
  }
  if (counts.size === 0) return null
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0]
}
```

- [ ] **Spusť testy — všechny musí projít**

```bash
npx vitest run
```

Očekáváno: PASS (nové testy i všechny existující).

- [ ] **Commit**

```bash
git add src/core/stats.ts src/core/progression.test.ts
git commit -m "feat: add workoutStreakWeeks, volumeLast30Days, topMuscleGroup stats"
```

---

## Task 3: AppState mutace pro tělesnou váhu

**Files:**
- Modify: `src/state/AppStateContext.tsx`

- [ ] **Přidej import BodyWeightEntry**

Na začátek souboru za existující import z `@/core` přidej `BodyWeightEntry` do importu:

```ts
import type { AppData, Exercise, Settings, Split, WorkoutSession, BodyWeightEntry } from '@/core'
```

- [ ] **Přidej mutace do AppStateValue interface**

```ts
logBodyWeight: (entry: BodyWeightEntry) => void
deleteBodyWeightEntry: (date: string) => void
```

- [ ] **Implementuj mutace v useMemo**

```ts
logBodyWeight: (entry) =>
  setData((d) => ({
    ...d,
    bodyWeightLog: [
      ...d.bodyWeightLog.filter((e) => e.date !== entry.date),
      entry,
    ].sort((a, b) => a.date.localeCompare(b.date)),
  })),
deleteBodyWeightEntry: (date) =>
  setData((d) => ({
    ...d,
    bodyWeightLog: d.bodyWeightLog.filter((e) => e.date !== date),
  })),
```

- [ ] **Ověř kompilaci**

```bash
npx tsc --noEmit
```

- [ ] **Commit**

```bash
git add src/state/AppStateContext.tsx
git commit -m "feat: add logBodyWeight and deleteBodyWeightEntry to AppState"
```

---

## Task 4: Dashboard — rozšířené statistiky

**Files:**
- Modify: `src/pages/Dashboard.tsx`

- [ ] **Rozšiř import z @/core**

```ts
import { sessionVolume, countScoringSets, workoutStreakWeeks, volumeLast30Days, topMuscleGroup } from '@/core'
```

- [ ] **Přidej výpočty před return**

Za `const monthCount = ...` přidej:

```ts
const streakWeeks = workoutStreakWeeks(sessions)
const vol30 = Math.round(volumeLast30Days(sessions))
const topMuscle = topMuscleGroup(sessions, data.customExercises)

const MUSCLE_CZ: Record<string, string> = {
  Chest: 'Hrudník', Back: 'Záda', Legs: 'Nohy',
  Shoulders: 'Ramena', Arms: 'Paže', Core: 'Core',
}
```

- [ ] **Přidej nové Stat karty do JSX**

Za existující `<div className="grid grid-cols-2 gap-3">` blok (ten s týdnem a měsícem) přidej:

```tsx
{sessions.length > 0 && (
  <div className="grid grid-cols-2 gap-3">
    <Stat label="Streak" value={streakWeeks} unit={streakWeeks === 1 ? 'týden' : streakWeeks < 5 ? 'týdny' : 'týdnů'} />
    <Stat label="Objem 30 dní" value={vol30.toLocaleString('cs-CZ')} unit="kg" />
    {topMuscle && (
      <div className="col-span-2">
        <Stat label="Nejčastěji trénováno" value={MUSCLE_CZ[topMuscle] ?? topMuscle} />
      </div>
    )}
  </div>
)}
```

- [ ] **Ověř kompilaci a spusť testy**

```bash
npx tsc --noEmit && npx vitest run
```

- [ ] **Commit**

```bash
git add src/pages/Dashboard.tsx
git commit -m "feat: add streak, 30-day volume, and top muscle group stats to Dashboard"
```

---

## Task 5: Historie per cvik

**Files:**
- Modify: `src/pages/History.tsx`

- [ ] **Přidej importy**

```ts
import { useMemo } from 'react'  // přidej do existujícího import
import { findExercise, allExercises } from '@/core'  // přidej do existujícího @/core importu
import type { Exercise } from '@/core'
```

- [ ] **Přidej state pro tab a výběr cviku**

Za `const [selectedDate, setSelectedDate] = useState<string | null>(null)` přidej:

```ts
const [activeTab, setActiveTab] = useState<'calendar' | 'exercise'>('calendar')
const [selectedExerciseId, setSelectedExerciseId] = useState<string>('')
```

- [ ] **Přidej výpočty pro exercise tab**

Za existující `const sessionsOnDay = ...` přidej:

```ts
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
      .filter((s) => s.role === 'working' && s.completed) ?? []
  )
  const maxWeight = allSets.length ? Math.max(...allSets.map((s) => s.weight)) : 0
  return { count: sessionsWithExercise.length, maxWeight }
}, [sessionsWithExercise, exerciseForHistory])
```

- [ ] **Přidej tab přepínač do JSX**

Na začátek `return (` bloku za `<PageHeader ... />` přidej tab přepínač:

```tsx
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
```

- [ ] **Zabal existující obsah do podmínky a přidej exercise tab**

Stávající return v History.tsx vypadá takto (zjednodušeně):
```tsx
return (
  <div className="space-y-4">
    <PageHeader ... />
    <Calendar ... />
    {selectedDate && sessionsOnDay.length === 0 && <p>...</p>}
    {sessionsOnDay.map(session => <WorkoutDetail ... />)}
    {data.sessions.length === 0 && <p>Zatím žádné...</p>}
  </div>
)
```

Přepis: za `<PageHeader>` vlož tab přepínač, pak podmíněně zobraz kalendář nebo exercise view:

```tsx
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
  /* Exercise tab */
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
```

Přidej `Stat` do importu z `@/components/ui` pokud tam ještě není.

- [ ] **Ověř kompilaci a testy**

```bash
npx tsc --noEmit && npx vitest run
```

- [ ] **Commit**

```bash
git add src/pages/History.tsx
git commit -m "feat: add exercise history tab to History page"
```

---

## Task 6: Tělesná váha v Progress stránce

**Files:**
- Modify: `src/pages/Progress.tsx`

- [ ] **Rozšiř importy**

```ts
// Přidej do React importu:
import { useMemo, useState } from 'react'

// Přidej do @/core importu:
import { epley1RM, countsTowardProgress, findExercise, allExercises } from '@/core'
import type { WorkoutSession, BodyWeightEntry } from '@/core'

// Přidej import useAppState destrukturování pro nové akce:
const { data, logBodyWeight, deleteBodyWeightEntry } = useAppState()
```

- [ ] **Přidej výpočty pro body weight**

Za `const exercise = exercises.find(...)` přidej:

```ts
const today = new Date().toISOString().slice(0, 10)
const todayEntry = data.bodyWeightLog.find((e) => e.date === today)
const lastWeightEntry = [...data.bodyWeightLog].sort((a, b) => b.date.localeCompare(a.date))[0]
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
```

- [ ] **Přidej body weight sekci do JSX**

Za `<PageHeader title="Progres" subtitle="Grafy a rekordy" />` přidej:

```tsx
{/* Tělesná váha — quick input */}
<Card className="space-y-3">
  <div className="flex items-center justify-between">
    <h2 className="text-sm font-semibold">Dnešní váha</h2>
    {lastWeightEntry && lastWeightEntry.date !== today && (
      <span className="text-xs text-muted">Naposledy: {lastWeightEntry.kg} kg</span>
    )}
  </div>
  <div className="flex gap-2">
    <input
      type="number"
      inputMode="decimal"
      placeholder="75.5"
      value={weightInput}
      onChange={(e) => setWeightInput(e.target.value)}
      className="h-11 flex-1 rounded-btn bg-surface-2 px-4 text-sm text-fg placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent"
    />
    <span className="flex items-center text-sm text-muted">kg</span>
    <Button size="sm" onClick={handleSaveWeight} disabled={!weightInput}>
      {todayEntry ? 'Aktualizovat' : 'Uložit'}
    </Button>
  </div>
</Card>
```

Přidej `Button` do importu z `@/components/ui` pokud tam není.

- [ ] **Přidej graf tělesné váhy na konec Progress stránky**

Za sekci `{/* PR seznam */}` na konci přidej:

```tsx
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
```

- [ ] **Ověř kompilaci a všechny testy**

```bash
npx tsc --noEmit && npx vitest run
```

- [ ] **Commit**

```bash
git add src/pages/Progress.tsx
git commit -m "feat: add body weight log and chart to Progress page"
```

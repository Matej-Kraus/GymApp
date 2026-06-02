# Plan C: Cíle pro cviky (Exercise Goals)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Přidat možnost nastavit cílový 1RM pro cvik s progress barem a volitelným deadlinem.

**Architecture:** Nový typ `ExerciseGoal` v datovém modelu, dvě mutace v AppState, UI sekce v Progress stránce pod grafem cviku.

**Tech Stack:** React 19, TypeScript, Tailwind v4, Vitest

---

## Task 1: Datový model a AppState

**Files:**
- Modify: `src/core/types.ts`
- Modify: `src/core/storage.ts`
- Modify: `src/state/AppStateContext.tsx`

- [ ] **Přidej ExerciseGoal do types.ts**

Za `export interface AppData {` přidej nový interface PŘED AppData:

```ts
/** Cíl pro konkrétní cvik — cílový odhadovaný 1RM. */
export interface ExerciseGoal {
  id: string
  exerciseId: string
  exerciseName: string
  /** Cílový odhadovaný 1RM v kg. */
  targetE1RM: number
  /** Volitelný deadline ve formátu "YYYY-MM-DD". */
  deadline?: string
  createdAt: string
}
```

Přidej `goals: ExerciseGoal[]` do `AppData`:

```ts
export interface AppData {
  version: number
  customExercises: Exercise[]
  splits: Split[]
  sessions: WorkoutSession[]
  settings: Settings
  bodyWeightLog: BodyWeightEntry[]
  /** Cíle pro cviky. */
  goals: ExerciseGoal[]
}
```

- [ ] **Uprav emptyData a deserialize v storage.ts**

V `emptyData()`:
```ts
export function emptyData(): AppData {
  return {
    version: DATA_VERSION,
    customExercises: [],
    splits: [],
    sessions: [],
    settings: { ...defaultSettings },
    bodyWeightLog: [],
    goals: [],
  }
}
```

V `deserialize()` přidej do return:
```ts
goals: parsed.goals ?? [],
```

- [ ] **Přidej mutace do AppStateContext.tsx**

Import `ExerciseGoal` z `@/core`:
```ts
import type { AppData, Exercise, Settings, Split, WorkoutSession, BodyWeightEntry, ExerciseGoal } from '@/core'
```

Přidej do `AppStateValue` interface:
```ts
addGoal: (goal: ExerciseGoal) => void
deleteGoal: (id: string) => void
```

Přidej do `useMemo` value objektu:
```ts
addGoal: (goal) =>
  setData((d) => ({ ...d, goals: [...d.goals, goal] })),
deleteGoal: (id) =>
  setData((d) => ({ ...d, goals: d.goals.filter((g) => g.id !== id) })),
```

- [ ] **Napiš test**

Do `src/core/progression.test.ts` přidej na konec:

```ts
import { ExerciseGoal } from './types'

describe('ExerciseGoal type', () => {
  it('ExerciseGoal má správné povinné fieldy', () => {
    const goal: ExerciseGoal = {
      id: 'g1',
      exerciseId: 'bench-barbell',
      exerciseName: 'Bench Press',
      targetE1RM: 120,
      createdAt: '2026-06-02T00:00:00.000Z',
    }
    expect(goal.targetE1RM).toBe(120)
    expect(goal.deadline).toBeUndefined()
  })
})
```

- [ ] **Ověř a commit**

```bash
npx tsc --noEmit && npx vitest run
git add src/core/types.ts src/core/storage.ts src/state/AppStateContext.tsx src/core/progression.test.ts
git commit -m "feat: add ExerciseGoal type, AppData.goals, addGoal/deleteGoal actions"
```

---

## Task 2: Goals UI v Progress stránce

**Files:**
- Modify: `src/pages/Progress.tsx`

- [ ] **Přidej import a destructuring**

Přidej do importu z `@/core`:
```ts
import type { WorkoutSession, ExerciseGoal } from '@/core'
import { epley1RM, countsTowardProgress, findExercise, allExercises, createId } from '@/core'
```

Uprav destructuring useAppState:
```ts
const { data, logBodyWeight, deleteBodyWeightEntry, addGoal, deleteGoal } = useAppState()
```

- [ ] **Přidej výpočty pro goals**

Za `const exercise = exercises.find(...)` přidej:

```ts
// Goals
const currentGoal = data.goals.find((g) => g.exerciseId === selectedId)
const [goalInput, setGoalInput] = useState('')
const [deadlineInput, setDeadlineInput] = useState('')

// Aktuální e1RM pro vybraný cvik (z posledního tréninku)
const currentE1RM = useMemo(() => {
  if (!selectedId) return 0
  const sessions = data.sessions
    .filter((s) => s.entries.some((e) => e.exerciseId === selectedId))
    .sort((a, b) => b.date.localeCompare(a.date))
  if (sessions.length === 0) return 0
  const entry = sessions[0].entries.find((e) => e.exerciseId === selectedId)!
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
```

- [ ] **Přidej Goals sekci do JSX**

Za existující `{/* Graf */}` Card blok (po jeho uzavírací `</Card>`) a PŘED `{/* PR seznam */}` přidej:

```tsx
{/* Cíl pro cvik */}
{loggedIds.length > 0 && (
  <section className="space-y-2">
    <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Cíl pro cvik</h2>
    <Card className="space-y-3">
      {currentGoal ? (
        <>
          {/* Progress */}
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
```

- [ ] **Ověř TypeScript a testy**

```bash
npx tsc --noEmit && npx vitest run
```

- [ ] **Commit**

```bash
git add src/pages/Progress.tsx
git commit -m "feat: add exercise goal setting with progress bar in Progress page"
```

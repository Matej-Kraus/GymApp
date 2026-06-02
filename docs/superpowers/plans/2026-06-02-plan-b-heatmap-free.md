# Plan B: Tréninková Heatmap + Volný Trénink

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Přidat GitHub-style heatmap rok tréninkové aktivity na Dashboard a možnost spustit volný trénink bez splitu.

**Architecture:** `TrainingHeatmap` = nová izolovaná komponenta. Dashboard dostane heatmap pod statistikami a "Volný trénink" jako první položku v pickeru. ActiveWorkout ošetří `splitId === 'free'`.

**Tech Stack:** React 19, TypeScript, Tailwind v4

---

## Task 1: TrainingHeatmap komponenta

**Files:**
- Create: `src/components/TrainingHeatmap.tsx`

- [ ] **Vytvoř `src/components/TrainingHeatmap.tsx`**

```tsx
import { useMemo } from 'react'
import type { WorkoutSession } from '@/core'
import { cn } from '@/components/ui'

interface Props {
  sessions: WorkoutSession[]
}

export function TrainingHeatmap({ sessions }: Props) {
  const counts = useMemo(() => {
    const map = new Map<string, number>()
    sessions.forEach((s) => {
      const day = s.date.slice(0, 10)
      map.set(day, (map.get(day) ?? 0) + 1)
    })
    return map
  }, [sessions])

  // Začni od pondělí 52 týdnů nazpět
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const startDate = new Date(today)
  startDate.setDate(today.getDate() - 364)
  const dow = startDate.getDay()
  startDate.setDate(startDate.getDate() - (dow === 0 ? 6 : dow - 1))

  const days: (Date | null)[] = []
  const d = new Date(startDate)
  while (d <= today) {
    days.push(new Date(d))
    d.setDate(d.getDate() + 1)
  }

  // Zarovnej na násobek 7
  while (days.length % 7 !== 0) days.push(null)

  // Seskup do sloupců (týdnů)
  const weeks: (Date | null)[][] = []
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7))
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Aktivita</h2>
        <span className="text-xs text-muted">{sessions.length} tréninků</span>
      </div>
      <div className="flex gap-0.5 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-0.5">
            {week.map((day, di) => {
              if (!day) return <div key={di} className="w-3 h-3" />
              const key = day.toISOString().slice(0, 10)
              const count = counts.get(key) ?? 0
              const isToday = key === today.toISOString().slice(0, 10)
              return (
                <div
                  key={di}
                  title={`${key}${count > 0 ? `: ${count} trénink` : ''}`}
                  className={cn(
                    'w-3 h-3 rounded-sm transition-colors',
                    isToday ? 'ring-1 ring-accent' : '',
                    count === 0 ? 'bg-surface-2' :
                    count === 1 ? 'bg-accent/50' :
                    'bg-accent',
                  )}
                />
              )
            })}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-end gap-1.5 text-[9px] text-muted">
        <div className="w-2.5 h-2.5 rounded-sm bg-surface-2" /><span>0</span>
        <div className="w-2.5 h-2.5 rounded-sm bg-accent/50 ml-1" /><span>1</span>
        <div className="w-2.5 h-2.5 rounded-sm bg-accent ml-1" /><span>2+</span>
      </div>
    </div>
  )
}
```

- [ ] **Ověř TypeScript**

```bash
npx tsc --noEmit
```

- [ ] **Commit**

```bash
git add src/components/TrainingHeatmap.tsx
git commit -m "feat: add TrainingHeatmap component (52-week activity grid)"
```

---

## Task 2: Heatmap na Dashboardu + Volný trénink

**Files:**
- Modify: `src/pages/Dashboard.tsx`
- Modify: `src/pages/ActiveWorkout.tsx`

- [ ] **Přidej TrainingHeatmap na Dashboard**

V `src/pages/Dashboard.tsx` přidej import:
```ts
import { TrainingHeatmap } from '@/components/TrainingHeatmap'
```

V JSX za sekcí s `streak/vol30/topMuscle` statistikami (stávající `{sessions.length > 0 && ...}` blok) přidej:

```tsx
{sessions.length > 0 && (
  <TrainingHeatmap sessions={sessions} />
)}
```

- [ ] **Přidej Volný trénink do split pickeru**

V `src/pages/Dashboard.tsx` najdi první krok pickeru (`{splitPickerStep === 'groups' ? (`) a přidej tlačítko "Volný trénink" **nad** existující `{groups.map(...)}`:

```tsx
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
```

- [ ] **Ošetři splitId === 'free' v ActiveWorkout**

V `src/pages/ActiveWorkout.tsx` najdi:
```ts
const split = data.splits.find((s) => s.id === splitId)
```

Nahraď:
```ts
import type { Split } from '@/core'  // přidej do importu pokud chybí

const isFreeWorkout = splitId === 'free'
const split = isFreeWorkout
  ? ({ id: 'free', name: 'Volný trénink', exerciseIds: [] } as Split)
  : data.splits.find((s) => s.id === splitId)
```

Najdi `initialEntries` useMemo a přidej na začátek podmínku:
```ts
const initialEntries = useMemo<DraftEntry[]>(() => {
  if (isFreeWorkout || !split) return []   // ← přidej tuto řádku
  return split.exerciseIds.map((exId) => {
    // ... rest of existing logic unchanged
  })
}, [])
```

Najdi podmínku `if (!split) { return (<div>Split nenalezen...</div>) }` a uprav tak, aby zobrazila chybu jen pokud NENÍ free workout a split neexistuje:
```tsx
if (!isFreeWorkout && !split) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg p-6">
      <div className="text-center space-y-3">
        <p className="text-muted">Split nenalezen.</p>
        <Button onClick={() => navigate('/')}>Zpět domů</Button>
      </div>
    </div>
  )
}
```

- [ ] **Ověř TypeScript a testy**

```bash
npx tsc --noEmit && npx vitest run
```

- [ ] **Commit**

```bash
git add src/pages/Dashboard.tsx src/pages/ActiveWorkout.tsx
git commit -m "feat: training heatmap on dashboard, free workout mode"
```

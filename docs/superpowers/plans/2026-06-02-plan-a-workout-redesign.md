# Plan A: ActiveWorkout Redesign (tabulka) + Warmup Protokol

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Přepracovat layout aktivního tréninku na unified tabulku s barevnými separátory a přidat Auto warmup tlačítko.

**Architecture:** Vše v `src/pages/ActiveWorkout.tsx`. SetRow dostane `isWorking` prop a ztratí `onDelete` (skip nahrazuje smazání). Nová `autoWarmup` funkce generuje warmup ze 40/60/80 % working váhy.

**Tech Stack:** React 19, TypeScript, Tailwind v4

---

## Task 1: Nový SetRow (tabulkový layout)

**Files:**
- Modify: `src/pages/ActiveWorkout.tsx`

- [ ] **Přidej `roundToIncrement` do importu z @/core**

```ts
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
```

- [ ] **Nahraď SetRowProps interface a SetRow komponentu**

Najdi `interface SetRowProps` a `function SetRow` a nahraď oboje tímto:

```tsx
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
```

- [ ] **Přidej autoWarmup funkci do komponenty ActiveWorkout**

Za `function removeEntry(entryIdx: number)` přidej:

```ts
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
```

- [ ] **Commit**

```bash
npx tsc --noEmit
git add src/pages/ActiveWorkout.tsx
git commit -m "feat: new table-based SetRow, autoWarmup function"
```

---

## Task 2: Nový layout karet cviků

**Files:**
- Modify: `src/pages/ActiveWorkout.tsx`

- [ ] **Nahraď celý blok `{entries.map((entry, ei) => {`**

Najdi blok `{entries.map((entry, ei) => {` (začíná `<section key={entry.exerciseId}`) a nahraď vše až po jeho uzavírací `})}` tímto:

```tsx
{entries.map((entry, ei) => {
  const exercise = findExercise(entry.exerciseId, data.customExercises)
  if (!exercise) return null

  const warmupSets = entry.sets.map((s, si) => ({ s, si })).filter(({ s }) => s.role === 'warmup')
  const workingSets = entry.sets.map((s, si) => ({ s, si })).filter(({ s }) => s.role === 'working')
  const backoffSets = entry.sets.map((s, si) => ({ s, si })).filter(({ s }) => s.role === 'backoff')
  const { working: lastWorking } = lastPerformance(data.sessions, exercise.id)
  const firstWorkingSuggestion = workingSets[0]?.s.suggestion

  return (
    <section key={entry.exerciseId} className="rounded-2xl bg-surface border border-border overflow-hidden">
      {/* Záhlaví */}
      <div className="flex items-center gap-3 px-3 py-2.5 border-b border-border">
        <ExerciseImage exercise={exercise} className="h-10 w-10 rounded-lg object-cover shrink-0" />
        <div className="flex-1 min-w-0">
          <h2 className="font-display text-base font-bold leading-tight">{exercise.name}</h2>
          <p className="text-xs text-muted truncate">
            {exercise.muscleGroup}
            {lastWorking[0] && (
              <span className="ml-1">
                · minule: {lastWorking[0].reps}×{lastWorking[0].weight} kg{lastWorking[0].rpe ? ` @${lastWorking[0].rpe}` : ''}
              </span>
            )}
          </p>
        </div>
        {firstWorkingSuggestion && (
          <span className="shrink-0 rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-bold text-accent whitespace-nowrap">
            🎯 {firstWorkingSuggestion.weight}×{firstWorkingSuggestion.reps}
          </span>
        )}
        <button
          onClick={() => { if (confirm(`Odebrat ${exercise.name} z tréninku?`)) removeEntry(ei) }}
          className="text-muted/30 hover:text-danger text-base shrink-0"
        >✕</button>
      </div>

      {/* Popis cviku */}
      {exercise.description && <DescriptionBlock description={exercise.description} />}

      {/* Hlavička tabulky */}
      <div className="grid grid-cols-[32px_1fr_1fr_46px_28px_32px] gap-1 px-3 py-1.5 bg-surface-2">
        <span className="text-[9px] text-center text-muted/30 uppercase font-semibold">#</span>
        <span className="text-[9px] text-center text-muted/30 uppercase font-semibold">kg</span>
        <span className="text-[9px] text-center text-muted/30 uppercase font-semibold">rep</span>
        <span className="text-[9px] text-center text-muted/30 uppercase font-semibold">RPE</span>
        <span></span>
        <span></span>
      </div>

      {/* Warmup řádky */}
      {warmupSets.map(({ s, si }) => (
        <SetRow key={s.id} set={s} onChange={(p) => updateSet(ei, si, p)} />
      ))}

      {/* Working separator */}
      <div className="flex items-center justify-between px-3 py-1 bg-accent/5 border-t border-border">
        <span className="text-[9px] font-bold text-accent/60 uppercase tracking-widest">Working</span>
        <button
          onClick={() => autoWarmup(ei)}
          className="text-[10px] text-accent/50 hover:text-accent transition"
          title="Automaticky vygenerovat warmup série"
        >🔥 Auto warmup</button>
      </div>

      {/* Working řádky */}
      {workingSets.map(({ s, si }) => (
        <SetRow key={s.id} set={s} onChange={(p) => updateSet(ei, si, p)} isWorking />
      ))}

      {/* Back-off separator */}
      <div className="px-3 py-1 bg-accent/5 border-t border-border">
        <span className="text-[9px] font-bold text-accent/60 uppercase tracking-widest">Back-off</span>
      </div>

      {/* Back-off řádky */}
      {backoffSets.map(({ s, si }) => (
        <SetRow key={s.id} set={s} onChange={(p) => updateSet(ei, si, p)} />
      ))}

      {/* Přidat sérii */}
      <div className="flex gap-2 px-3 py-2.5 border-t border-border">
        <button onClick={() => addSet(ei, 'warmup')} className="flex-1 text-xs text-muted/40 hover:text-muted border border-dashed border-border rounded-md py-1.5 transition">+ W</button>
        <button onClick={() => addSet(ei, 'working')} className="flex-[2] text-xs text-muted hover:text-fg border border-dashed border-border rounded-md py-1.5 transition">+ Working</button>
        <button onClick={() => addSet(ei, 'backoff')} className="flex-1 text-xs text-accent/40 hover:text-accent border border-dashed border-accent/20 rounded-md py-1.5 transition">+ B</button>
      </div>
    </section>
  )
})}
```

- [ ] **Zkontroluj a odstraň nepoužívané věci**

Zkontroluj že stará `const ROLE_LABEL` a `const ROLE_COLOR` jsou smazány (jsou teď uvnitř SetRow). Ujisti se, že `updateSet` stále existuje (používáme ho). Zkontroluj, že `removeSet` funkce stále existuje (ale `onDelete` v SetRow ne — místo toho `autoWarmup` a section buttony).

Pokud `removeSet` (pro odebrání jednotlivé série z pole) se nyní nepoužívá přes `onDelete`, je možné ji zachovat, jen se nepoužívá v renderování — nech ji tam.

- [ ] **Ověř TypeScript a testy**

```bash
npx tsc --noEmit && npx vitest run
```

Očekáváno: 0 chyb, 28 testů PASS.

- [ ] **Commit**

```bash
git add src/pages/ActiveWorkout.tsx
git commit -m "feat: unified table layout for workout exercises, Auto warmup button"
```

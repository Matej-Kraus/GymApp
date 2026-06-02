# ActiveWorkout Redesign — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Přepracovat ActiveWorkout — 1 working set default, skip tlačítko na každé sérii, prominentní progress banner a kompaktnější vizuální design.

**Architecture:** Jediný soubor `src/pages/ActiveWorkout.tsx`. Task 1 mění datový model lokálního stavu a logiku ukládání. Task 2 mění vizuální rendering (SetRow + progress banner).

**Tech Stack:** React 19, TypeScript, Tailwind v4

---

## File Map

| Soubor | Akce |
|--------|------|
| `src/pages/ActiveWorkout.tsx` | Vše |

---

## Task 1: DraftSet.skipped, default 1 working set, filtrace při uložení

**Files:**
- Modify: `src/pages/ActiveWorkout.tsx`

- [ ] **Přidej `skipped: boolean` do DraftSet interface**

Najdi `interface DraftSet {` a přidej pole za `isPR: boolean`:

```ts
interface DraftSet {
  id: string
  weight: string
  reps: string
  rpe: string
  role: SetRole
  completed: boolean
  isPR: boolean
  skipped: boolean   // ← přidej
  suggestion: { weight: number; reps: number; reason: string } | null
  lastPerf: { weight: number; reps: number } | null
}
```

- [ ] **Přidej `skipped: false` do všech blank funkcí**

`blankWarmup`:
```ts
function blankWarmup(): DraftSet {
  return { id: createId(), weight: '', reps: '', rpe: '', role: 'warmup', completed: false, isPR: false, skipped: false, suggestion: null, lastPerf: null }
}
```

`blankWorking`:
```ts
function blankWorking(suggestion: DraftSet['suggestion'], lastPerf: DraftSet['lastPerf']): DraftSet {
  return { id: createId(), weight: '', reps: '', rpe: '', role: 'working', completed: false, isPR: false, skipped: false, suggestion, lastPerf }
}
```

`blankBackoff`:
```ts
function blankBackoff(workingWeight: number | null, lastPerf: DraftSet['lastPerf'], settings: { smallestPlateKg: number }): DraftSet {
  const bw = workingWeight ? backoffWeight(workingWeight, { unit: 'kg', smallestPlateKg: settings.smallestPlateKg }) : null
  return {
    id: createId(), weight: bw ? String(bw) : '', reps: '', rpe: '',
    role: 'backoff', completed: false, isPR: false, skipped: false,
    suggestion: bw && lastPerf ? { weight: bw, reps: lastPerf.reps + 1, reason: `Minule ${lastPerf.reps}×${lastPerf.weight} → dnes ${bw} kg, cíl víc než ${lastPerf.reps} opakování.` } : null,
    lastPerf,
  }
}
```

- [ ] **Změň default počet working setů na 1**

V `initialEntries` (uvnitř `useMemo`) najdi:
```ts
const numWorking = exercise?.defaultSets ?? 3
```
Změň na:
```ts
const numWorking = 1
```

- [ ] **Filtruj skipped sety při uložení**

Najdi funkci `handleFinish` a v části kde se mapují `rawEntries`, přidej filtr:
```ts
const rawEntries: WorkoutEntry[] = entries.map((e) => ({
  exerciseId: e.exerciseId,
  exerciseName: findExercise(e.exerciseId, data.customExercises)?.name ?? e.exerciseId,
  sets: e.sets.filter((s) => !s.skipped).map(setToLog),  // ← přidej filtr
}))
```

- [ ] **Ověř TypeScript kompilaci**

```bash
npx tsc --noEmit
```

Očekáváno: žádné chyby.

- [ ] **Commit**

```bash
git add src/pages/ActiveWorkout.tsx
git commit -m "feat: add DraftSet.skipped, default 1 working set, filter skipped on save"
```

---

## Task 2: SetRow redesign + progress banner

**Files:**
- Modify: `src/pages/ActiveWorkout.tsx`

- [ ] **Přepis SetRow komponenty**

Nahraď celou funkci `SetRow` (od `function SetRow` po uzavírající `}`) tímto:

```tsx
function SetRow({ set, onChange, onDelete }: SetRowProps) {
  const accepted = set.completed && !set.skipped

  return (
    <div className={cn(
      'flex items-center gap-1.5 rounded-xl px-2 py-1.5 transition-colors',
      set.skipped ? 'opacity-40' : accepted ? 'bg-accent/10' : 'bg-surface-2',
    )}>
      {/* Role badge */}
      <span className={cn('w-4 shrink-0 text-center text-xs font-bold', ROLE_COLOR[set.role])}>
        {ROLE_LABEL[set.role] || '·'}
      </span>

      {/* Váha */}
      <input
        type="number"
        inputMode="decimal"
        placeholder={set.suggestion ? String(set.suggestion.weight) : '0'}
        value={set.weight}
        disabled={set.skipped}
        onChange={(e) => onChange({ weight: e.target.value })}
        className="h-10 w-[72px] rounded-lg bg-surface px-1 text-center font-display text-base font-bold text-fg placeholder:text-muted/40 focus:outline-none focus:ring-2 focus:ring-accent disabled:pointer-events-none"
      />
      <span className="shrink-0 text-xs text-muted">kg</span>

      {/* Opakování */}
      <input
        type="number"
        inputMode="numeric"
        placeholder={set.suggestion ? String(set.suggestion.reps) : '0'}
        value={set.reps}
        disabled={set.skipped}
        onChange={(e) => onChange({ reps: e.target.value })}
        className="h-10 w-[56px] rounded-lg bg-surface px-1 text-center font-display text-base font-bold text-fg placeholder:text-muted/40 focus:outline-none focus:ring-2 focus:ring-accent disabled:pointer-events-none"
      />
      <span className="shrink-0 text-xs text-muted">rep</span>

      {/* RPE */}
      <select
        value={set.rpe}
        disabled={set.skipped}
        onChange={(e) => onChange({ rpe: e.target.value })}
        className="h-10 w-14 rounded-lg bg-surface px-0.5 text-xs text-muted focus:outline-none focus:ring-2 focus:ring-accent disabled:pointer-events-none"
      >
        <option value="">RPE</option>
        {[6, 7, 8, 9, 10].map((r) => <option key={r} value={r}>@{r}</option>)}
      </select>

      {/* Skip */}
      <button
        onClick={() => onChange({ skipped: !set.skipped, completed: false })}
        className={cn(
          'ml-auto h-8 w-8 shrink-0 rounded-lg text-sm font-bold transition active:scale-95',
          set.skipped ? 'bg-surface-2 text-accent' : 'bg-surface-2 text-muted/40 hover:text-muted',
        )}
        title={set.skipped ? 'Zrušit přeskočení' : 'Přeskočit sérii'}
      >
        —
      </button>

      {/* Odškrtnutí */}
      <button
        onClick={() => onChange({ completed: !set.completed, skipped: false })}
        disabled={set.skipped}
        className={cn(
          'h-9 w-9 shrink-0 rounded-xl text-base font-bold transition active:scale-95 disabled:pointer-events-none',
          accepted ? 'bg-accent text-accent-fg' : 'bg-surface text-muted',
        )}
      >
        {accepted ? '✓' : '○'}
      </button>

      {/* Smazat sérii */}
      <button onClick={onDelete} className="text-muted/40 hover:text-danger text-base shrink-0">✕</button>
    </div>
  )
}
```

- [ ] **Přidej progress banner do JSX renderování cviků**

V bloku `{entries.map((entry, ei) => {` najdi sekci `{/* Working sekce */}` a přidej banner **nad** seznam working setů (uvnitř `<div className="space-y-1.5">`):

```tsx
{/* Working sekce */}
<div className="space-y-1.5">
  <div className="text-xs font-semibold text-fg uppercase tracking-wide">Working série</div>
  
  {/* Progress banner */}
  {firstWorkingSuggestion && (
    <div className="flex items-center gap-2 rounded-lg bg-accent/10 border border-accent/20 px-3 py-2">
      <span className="text-sm">🎯</span>
      <span className="text-xs text-accent font-semibold">{firstWorkingSuggestion.reason}</span>
    </div>
  )}
  
  {workingSets.map(({ s, si }) => (
    <SetRow key={s.id} set={s} onChange={(p) => updateSet(ei, si, p)} onDelete={() => removeSet(ei, si)} />
  ))}
  {/* ... zbytek sekce beze změny */}
```

**POZOR:** V téže working sekci najdi a odstraň starý tip blok který je za `{firstWorkingSuggestion && ...}` — vypadá takto:
```tsx
{firstWorkingSuggestion && (
  <p className="rounded-xl bg-surface-2 px-3 py-2 text-xs text-muted">
    💡 {firstWorkingSuggestion.reason}
  </p>
)}
```
Tento blok odstraň — nahrazuje ho nový zelený banner výše.

- [ ] **Ověř TypeScript kompilaci a testy**

```bash
npx tsc --noEmit && npx vitest run
```

Očekáváno: 0 chyb, 28 testů prochází.

- [ ] **Commit**

```bash
git add src/pages/ActiveWorkout.tsx
git commit -m "feat: redesign SetRow with skip button, progress banner, compact layout"
```

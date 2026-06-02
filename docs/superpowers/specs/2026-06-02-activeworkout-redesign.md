# Design: ActiveWorkout Redesign

**Datum:** 2026-06-02  
**Stav:** Schváleno uživatelem

---

## 1. Výchozí počet sérií

Working sety se inicializují na **1** místo `exercise.defaultSets ?? 3`.
Warm-up: 2, Back-off: 1 — beze změny.

---

## 2. Skip tlačítko

Přidat `skipped?: boolean` do `DraftSet` (pouze lokální stav, nepropaguje se do `SetLog`).

- Každý set řádek má skip tlačítko "—" vedle checkmarku
- Toggle: `skipped: true` → řádek opacity-40, text-muted, cursor-default
- Toggle zpět: `skipped: false`
- `completed` sety zůstávají takové jaké jsou, `skipped` a `completed` jsou nezávislé
- Při `handleFinish`: `setToLog` filtruje `skipped === true` sety pryč (neukládají se)
- Warm-up, working i back-off mají skip tlačítko

---

## 3. Progress banner

Nad working sekcí zobrazit zelený banner pokud `firstWorkingSuggestion` existuje:

```tsx
<div className="flex items-center gap-2 rounded-lg bg-accent/10 border border-accent/20 px-3 py-2 text-xs">
  <span>🎯</span>
  <span className="text-accent font-semibold">{suggestion.reason}</span>
</div>
```

Skryje se pokud není minulý výkon (první trénink s tímto cvikem).

---

## 4. Vizuální změny

### Set řádek (SetRow)
```
[kg input] kg  [reps input] rep  [RPE select]  [— skip]  [✓ check]
```
- kg input: `w-20 → w-[72px]`
- reps input: `w-16 → w-[60px]`
- RPE select: `w-16 → w-14`, zmenšit font
- Skip button: `w-8 h-8` šedé tlačítko "—", při `skipped` zvýraznit accent
- Check button: beze změny

### Set řádek vizuál při skipped
- Celý řádek: `opacity-40` + `line-through` na číslech

### Exercisový card
- Záhlaví: `bg-surface-2` místo border-only
- Sekce nadpisy: zmenšit padding (`px-4 py-2` místo `px-4 py-4`)
- Mezi sekcemi: žádný extra margin — pouze `space-y-3`

---

## 5. Soubory

| Soubor | Akce |
|--------|------|
| `src/pages/ActiveWorkout.tsx` | Vše výše — DraftSet, SetRow, inicializace, handleFinish |

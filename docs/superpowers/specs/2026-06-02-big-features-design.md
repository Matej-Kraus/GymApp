# Design: Redesign tréninku, warmup, heatmap, volný trénink, cíle, sdílení

**Datum:** 2026-06-02  
**Stav:** Schváleno uživatelem

---

## 1. Redesign aktivního tréninku (varianta B)

### Layout karty cviku

```
┌─────────────────────────────────────────────────────────┐
│ [img]  Bench Press                      🎯 Cíl: 7×80   │
│        Hrudník · minule: 6×80 @8                    [✕] │
├──────┬────────┬────────┬────────┬────┬────┤
│  #   │   kg   │  rep   │  RPE   │ — │ ✓  │  ← header
├──────┼────────┼────────┼────────┼────┼────┤
│  W   │   40   │   10   │   —    │ — │ ○  │  ← warmup rows (grayed)
│  W   │   60   │    5   │   —    │ — │ ○  │
├──────────────────────────── WORKING ─── 🔥 Auto ────────┤
│  1   │   80   │    6   │  @8   │ — │ ✓  │  ← working (zelené pozadí)
├──────────────────────────── BACK-OFF ───────────────────┤
│  B   │   64   │    ?   │   —    │ — │ ○  │  ← back-off (accent)
└─────────────────────────────────────────────────────────┘
[+ W]           [+ Working]              [+ B]
```

### Změny oproti stávajícímu stavu
- Celá karta cviku = unified tabulka s barevnými separator řádky
- Záhlaví: obrázek + název + "minule: X×Y @Z" v podtitulku + cíl chip vpravo
- Header řádek tabulky: # | kg | rep | RPE | — | ✓
- Warmup řádky: šedá, kompaktní
- Working separator: `bg-accent/5` pruh s textem "WORKING" + Auto tlačítko
- Working řádky: `bg-accent/5`, větší inputy
- Back-off separator: accent pruh
- Back-off řádky: accent barva

---

## 2. Warmup protokol (Auto tlačítko)

Tlačítko "🔥 Auto" v WORKING separátoru.

**Logika:**
1. Vezme váhu prvního working setu (suggestion nebo typed)
2. Generuje 2–3 warmup sety: `[40%, 10]`, `[60%, 5]`, `[80%, 3]`
3. Váhy zaokrouhleny na `settings.smallestPlateKg`
4. Nahradí stávající warmup sety novými

**Podmínka zobrazení:** vždy viditelné, ale disabled pokud nelze odhadnout working váhu.

---

## 3. Tréninková heatmap

**Umístění:** Dashboard — nová sekce pod existujícími statistikami, nad picker modalem.

**Vizuál:** 52 sloupců × 7 řádků (Po–Ne). Poslední rok (365 dní dozadu).

**Barvy:**
- 0 tréninků: `bg-surface-2` (tmavá)
- 1 trénink: `bg-accent/40`
- 2+ tréninků: `bg-accent`

**Interakce:** žádná (pure display). Tooltip s datem a počtem tréninků na hover.

**Nový soubor:** `src/components/TrainingHeatmap.tsx`

---

## 4. Volný trénink

**Dashboard picker:** První položka v prvním kroku — "Volný trénink" s ikonou ⚡, před skupinami splitů.

**Routing:** kliknutí naviguje na `/workout/free`.

**ActiveWorkout:** pokud `splitId === 'free'`:
- `split` = `null`
- `initialEntries` = `[]` (žádné předvyplněné cviky)
- Název v záhlaví: "Volný trénink"
- Zachová veškerou funkčnost (add exercise, save, etc.)

**Uložení session:** `splitId: null`, `splitName: 'Volný trénink'`.

Žádná nová routa v App.tsx — stávající `/workout/:splitId` stačí (splitId = řetězec "free").

---

## 5. Cíle pro cviky

### Datový model

```ts
export interface ExerciseGoal {
  id: string
  exerciseId: string
  exerciseName: string
  targetE1RM: number   // kg
  deadline?: string    // "YYYY-MM-DD", volitelné
  createdAt: string
}
```

`AppData` dostane `goals: ExerciseGoal[]` (default `[]`).

### AppState mutace
```ts
addGoal: (goal: ExerciseGoal) => void
deleteGoal: (id: string) => void
```

### UI — Progress stránka

Pod grafu cviku (nad PR seznam) — sekce "Cíl":
- Pokud cíl pro vybraný cvik neexistuje: input target 1RM + optional deadline + tlačítko "Nastavit cíl"
- Pokud cíl existuje:
  - Progress bar: currentE1RM / targetE1RM × 100%
  - Text: "Aktuální 1RM: X kg → Cíl: Y kg (Z%)"
  - Deadline pokud nastaveno
  - "Dosaženo! 🏆" pokud currentE1RM ≥ targetE1RM
  - Tlačítko "Smazat cíl"

`currentE1RM` = max e1RM z posledního odtrénování daného cviku.

---

## 6. Sdílení tréninku jako obrázek

### Závislost
`html2canvas` — přidat do dependencies (`npm install html2canvas`).

### Implementace

V `WorkoutSummary.tsx`:
- Přidat `ref` na "share card" `<div>` (záhlaví + stats + PR badge — bez exercise detail sekce)
- "Sdílet" button volá `html2canvas(cardRef.current)` → canvas → `toDataURL('image/png')`
- Pokud `navigator.share` existuje (mobilní Web Share API): sdílet jako soubor
- Jinak: stáhnout jako PNG (`workout-<datum>.png`)

---

## 7. Soubory

| Soubor | Akce |
|--------|------|
| `src/pages/ActiveWorkout.tsx` | Redesign tabulky + warmup Auto |
| `src/components/TrainingHeatmap.tsx` | Nový — heatmap komponenta |
| `src/pages/Dashboard.tsx` | Heatmap + Volný trénink v pickeru |
| `src/core/types.ts` | ExerciseGoal + AppData.goals |
| `src/core/storage.ts` | deserialize + emptyData |
| `src/state/AppStateContext.tsx` | addGoal, deleteGoal |
| `src/pages/Progress.tsx` | Goals sekce |
| `src/pages/WorkoutSummary.tsx` | Share jako obrázek |
| `package.json` | html2canvas závislost |

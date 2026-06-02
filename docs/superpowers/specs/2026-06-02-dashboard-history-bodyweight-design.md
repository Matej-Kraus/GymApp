# Design: Dashboard stats, Historie per cvik, Tělesná váha

**Datum:** 2026-06-02  
**Stav:** Schváleno uživatelem

---

## 1. Rozšířený dashboard

Přidat do `src/core/stats.ts` tři nové čisté funkce:

- `workoutStreakWeeks(sessions)` → počet po sobě jdoucích kalendářních týdnů (pondělí–neděle) s ≥1 tréninkem, počítáno dozadu od aktuálního týdne
- `volumeLast30Days(sessions)` → Σ váha×opakování scoring sérií z posledních 30 dnů
- `topMuscleGroup(sessions, n)` → svalová skupina která se nejvíc opakuje v posledních `n` trénincích (default 10)

`src/pages/Dashboard.tsx` — pod stávající 2×2 grid přidat 3 nové `<Stat>` karty v 2×2 gridu (třetí karta zabírá celou šířku):

```
[Streak X týdnů]  [30d objem X kg]
[Nejčastější: Back              ]
```

Zobrazit jen pokud sessions.length > 0.

---

## 2. Historie per cvik

`src/pages/History.tsx` — přidat tab přepínač nad kalendář:

```
[ Kalendář ]  [ Cvik ]
```

**Tab Kalendář:** stávající chování beze změny.

**Tab Cvik:**
- Select/dropdown: cviky které se aspoň jednou odcvičily (sorted by name)
- Pod ním: chronologický seznam (nejnovější první) všech tréninků kde se daný cvik vyskytuje
- Každý řádek: datum, splitName, série (W: 10×40, 1: 6×80 @8, B: 12×64)
- Pokud cvik vybrán, zobrazit také mini summary: počet odcvičení, max váha, poslední datum

Stav `activeTab: 'calendar' | 'exercise'` + `selectedExerciseId: string` — jen local state v History.

---

## 3. Tělesná váha

### 3a. Datový model

```ts
export interface BodyWeightEntry {
  date: string   // "YYYY-MM-DD" (jen den, ne čas)
  kg: number
}
```

`AppData` dostane nové pole:
```ts
bodyWeightLog: BodyWeightEntry[]   // default []
```

`deserialize` v `storage.ts` doplní `bodyWeightLog: parsed.bodyWeightLog ?? []`.

### 3b. AppState mutace

```ts
logBodyWeight: (entry: BodyWeightEntry) => void
// Přepíše záznam pro stejné datum, jinak přidá nový
deleteBodyWeightEntry: (date: string) => void
```

### 3c. UI v Progress stránce

Nad výběrem cviku přidat:

**"Dnešní váha"** — inline formulář: `[___] kg  [Uložit]`
- Pokud dnes už je záznam, předvyplní pole; tlačítko říká "Aktualizovat"
- Validace: 20–300 kg

**Sekce "Tělesná váha"** — pod PR seznam:
- Čárový graf (Recharts, stejný styl jako existující) — osa X datum, osa Y kg
- Zobrazí se jen pokud bodyWeightLog.length ≥ 2
- Aktuální váha prominentně (poslední záznam)
- Tlačítko smazat poslední záznam

---

## 4. Soubory

| Soubor | Akce |
|--------|------|
| `src/core/types.ts` | Přidat `BodyWeightEntry`, rozšířit `AppData` |
| `src/core/stats.ts` | Přidat 3 dashboard funkce |
| `src/core/storage.ts` | `deserialize` doplní `bodyWeightLog` |
| `src/core/index.ts` | Export `BodyWeightEntry` |
| `src/state/AppStateContext.tsx` | `logBodyWeight`, `deleteBodyWeightEntry` |
| `src/pages/Dashboard.tsx` | 3 nové Stat karty |
| `src/pages/History.tsx` | Tab přepínač + cvik pohled |
| `src/pages/Progress.tsx` | Tělesná váha formulář + graf |

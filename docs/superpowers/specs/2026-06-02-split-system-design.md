# Design: Rozšíření split systému a logování cviků

**Datum:** 2026-06-02  
**Stav:** Schváleno uživatelem

---

## 1. Přehled

Rozšíření stávající aplikace o:
- 4 předdefinované split šablony (PPL, Upper/Lower, Bro Split, Full Body) + vlastní splity
- Dvoustupňový picker tréninku (skupina → den)
- Oddělené sekce warmup / working / back-off v aktivním tréninku + popis cviku
- Oslavná obrazovka se statistikami po dokončení tréninku (srovnání s minulým)
- Ukázková data načitatelná/smazatelná přes Nastavení

**Budoucí poznámka:** Datový model navrhnout tak, aby šlo v budoucnu připojit externí zdroje aktivity (Apple Watch, iPhone Health) — kalorie, tep, kroky.

---

## 2. Datový model

### 2a. Rozšíření typu `Split`

```ts
export interface Split {
  id: string
  name: string
  exerciseIds: string[]
  groupId?: string      // např. "ppl", "bro-split", "upper-lower"
  groupName?: string    // zobrazovaný název skupiny, např. "Push / Pull / Legs"
}
```

Splity bez `groupId` se zobrazují jako "Vlastní splity" v pickeru.  
Zpětně kompatibilní — existující data bez `groupId` fungují beze změny.

### 2b. Popis cviku

Do `Exercise` se přidá jedno nové pole:

```ts
description?: string   // 1–2 věty: na co je cvik, jak se provádí
```

Vestavěné cviky dostanou popis v `exerciseDb.ts`. Vlastní cviky ho mít nemusí.

### 2c. Označení ukázkových dat

```ts
// Na Split:
isSample?: boolean

// Na WorkoutSession:
isSample?: boolean
```

Tlačítko "Smazat ukázková data" odstraní vše kde `isSample === true`.

---

## 3. Šablony splitů

### Stávající (zůstávají)
- Push / Pull / Legs (PPL) — 3 dny
- Upper / Lower — 2 dny
- Full Body A / B — 2 dny

### Nová: Bro Split — 5 dní

| Den | Svaly | Cviky |
|-----|-------|-------|
| Chest | Hrudník | bench-barbell, bench-incline-db, cable-fly, dips, skull-crusher |
| Back | Záda | deadlift, pullup, row-barbell, lat-pulldown, face-pull |
| Shoulders | Ramena | overhead-press, db-shoulder-press, lateral-raise, face-pull |
| Legs | Nohy | squat, leg-press, rdl, leg-curl, leg-extension, calf-raise |
| Arms | Ruce | bicep-curl-db, bicep-curl-bb, tricep-pushdown, skull-crusher, hammer-curl |

`hammer-curl` neexistuje v databázi → přidat do `exerciseDb.ts` (Hammer Curl, Arms, Pull, Dumbbell, repRange [8,12]).

Všechny šablony při aplikaci nastaví `groupId` a `groupName` na vytvořených splitech.

---

## 4. Dvoustupňový picker tréninku (Dashboard)

**Tok:**
1. Uživatel klikne "Spustit trénink"
2. Zobrazí se seznam skupin (PPL, Upper/Lower, Bro Split, Full Body, Vlastní)
3. Kliknutí na skupinu zobrazí seznam dnů dané skupiny (Push / Pull / Legs…)
4. Kliknutí na den spustí trénink → `/workout/:splitId`

Splity bez `groupId` se zobrazí pod sekcí "Vlastní splity" přímo v prvním kroku (bez druhého kroku).

---

## 5. Aktivní trénink — karta cviku

### Vizuální rozložení (schválená varianta B — oddělené sekce)

```
┌─────────────────────────────────────────┐
│ [foto]  Název cviku                     │
│         Svalová skupina · Vybavení      │
├─────────────────────────────────────────┤
│ 📖  Popis cviku (1–2 věty)              │
│     [Skrýt ▲]                           │
├─────────────────────────────────────────┤
│ WARM-UP                                 │
│  [kg] [rep] [✓]                         │
├─────────────────────────────────────────┤
│ WORKING SÉRIE                           │
│  kg   rep   RPE   [✓]                   │
│  80   6     8     ✓                     │
│  80   —     —     ○                     │
│ 💡 Cíl: 7×80 kg                         │
├─────────────────────────────────────────┤
│ BACK-OFF                                │
│  [64 kg]  [rep]  [✓]                   │
├─────────────────────────────────────────┤
│ + Warm-up   + Working   + Back-off      │
│                          [Odebrat cvik] │
└─────────────────────────────────────────┘
```

**Poznámky:**
- Popis cviku je defaultně rozbalený, lze skrýt kliknutím
- Backoff váha se přepočítá real-time při změně working váhy (stávající chování zachováno)
- Tlačítko "Odebrat cvik" odstraní cvik z aktuálního tréninku (ne z databáze)
- Přidat cvik do tréninku: tlačítko na konci stránky otevře `ExercisePicker`

---

## 6. Obrazovka shrnutí tréninku (nová stránka)

**Routa:** `/workout-summary` (přesměrování z `handleFinish` místo `/`)

### Rozložení (schválená kombinace A+B):

```
┌─────────────────────────────────────────┐
│  💪  Trénink dokončen!                  │
│  Pull · Pondělí 2. června · 52 min      │
├─────────────────────────────────────────┤
│  [4 820 kg]  [18 sérií]                 │
│  [6 cviků]   [+340 vs. minule]          │
├─────────────────────────────────────────┤
│  🏆 Deadlift — nový osobní rekord!      │  (jen pokud PR)
├─────────────────────────────────────────┤
│  DETAIL CVIKŮ                           │
│  Deadlift PR: W 10×60 | 1: 5×140 @8 …  │
│  Pull-up: …                             │
│  + X dalších…                           │
├─────────────────────────────────────────┤
│  [Hotovo]                [Sdílet]       │
└─────────────────────────────────────────┘
```

**Srovnání s minulým tréninkem:**
- Porovnává se s posledním tréninkem stejného `splitId`
- Zobrazí se: Δ objem (kg), Δ trvání (min)
- Pokud není předchozí trénink: sekce srovnání se nezobrazí

**Navigace:** "Hotovo" → `/` (Dashboard)  
**Přímá navigace na `/workout-summary` bez state** → přesměrovat na `/`.  
**"Sdílet"** → zatím no-op placeholder, bude zapojeno při integraci Apple Watch / Health.

Data se předávají přes React Router `state` (není potřeba nová URL proměnná).

---

## 7. Ukázková data

**Umístění:** `src/core/sampleData.ts`

**Obsah:** 2 kompletní tréninky:
1. **Push** (bench press, incline db press, OHP, tricep pushdown, cable fly, lateral raise) — datum: před 7 dny
2. **Pull** (deadlift, pull-up, barbell row, lat pulldown, bicep curl db, face pull) — datum: před 5 dny

Každý cvik má: 2 warmup série, 2–3 working série (s váhami, reps, RPE), 1 back-off sérii. Jeden cvik v Pull má `isPR: true`.

**Nastavení — nové tlačítka:**
- "Načíst ukázková data" → přidá 2 sessions + potřebné splity pokud nejsou
- "Smazat ukázková data" → odstraní sessions a splity označené jako ukázkové (přidá `isSample?: boolean` na `WorkoutSession` a `Split`)

---

## 8. Routing

```
/workout-summary     nová routa, přijme session data přes router state
```

`App.tsx` přidá `<Route path="/workout-summary" element={<WorkoutSummary />} />` mimo `<Layout>` (fullscreen jako ActiveWorkout).

---

## 9. Soubory ke změně / vytvoření

| Soubor | Akce |
|--------|------|
| `src/core/types.ts` | rozšíření `Split`, `Exercise`, `WorkoutSession` |
| `src/core/exerciseDb.ts` | popisy cviků, Bro Split šablona, `groupId`/`groupName` v šablonách |
| `src/core/sampleData.ts` | nový soubor |
| `src/core/index.ts` | export sampleData |
| `src/pages/Dashboard.tsx` | dvoustupňový picker |
| `src/pages/ActiveWorkout.tsx` | oddělené sekce, popis cviku, add/remove cvik |
| `src/pages/WorkoutSummary.tsx` | nová stránka |
| `src/pages/Settings.tsx` | tlačítka ukázková data |
| `src/App.tsx` | nová routa |

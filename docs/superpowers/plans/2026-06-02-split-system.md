# Split System & Workout Logging Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rozšířit aplikaci o strukturované split šablony (PPL, Upper/Lower, Bro Split, Full Body), dvoustupňový picker tréninku, přepracovaný workout UI se sekcemi a popisem cviku, oslavnou obrazovku po tréninku a ukázková data.

**Architecture:** Data model dostane minimální rozšíření — `groupId`/`groupName`/`isSample` na `Split` a `isSample` na `WorkoutSession`. Zbytek jsou UI změny + nové soubory (WorkoutSummary, sampleData). Zpětně kompatibilní.

**Tech Stack:** React 19, TypeScript, Vite 8, Tailwind v4, React Router 7, Vitest

---

## File Map

| Soubor | Akce |
|--------|------|
| `src/core/types.ts` | Modify — rozšíření Split, Exercise, WorkoutSession |
| `src/core/exerciseDb.ts` | Modify — popisy cviků, hammer-curl, Bro Split, groupId v šablonách |
| `src/core/sampleData.ts` | Create — 2 ukázkové tréninky |
| `src/core/index.ts` | Modify — export sampleData |
| `src/state/AppStateContext.tsx` | Modify — loadSampleData, deleteSampleData akce |
| `src/pages/Dashboard.tsx` | Modify — dvoustupňový picker |
| `src/pages/ActiveWorkout.tsx` | Modify — oddělené sekce, popis cviku, add/remove cvik |
| `src/pages/WorkoutSummary.tsx` | Create — oslavná obrazovka po tréninku |
| `src/pages/Settings.tsx` | Modify — načíst/smazat ukázková data |
| `src/App.tsx` | Modify — routa /workout-summary |

---

## Task 1: Rozšíření datového modelu

**Files:**
- Modify: `src/core/types.ts`

- [ ] **Přidej nová volitelná pole do types.ts**

Najdi rozhraní `Exercise`, `Split` a `WorkoutSession` a přidej pole:

```ts
/** Jeden cvik v knihovně cviků. */
export interface Exercise {
  id: string
  name: string
  muscleGroup: MuscleGroup
  category: Category
  equipment: Equipment
  isBodyweight: boolean
  imageUrl: string | null
  isCustom: boolean
  defaultRepRange: [number, number]
  defaultSets: number
  /** 1–2 věty: na co je cvik a jak se provádí. */
  description?: string
}

/** Tréninkový split = pojmenovaná sada cviků (např. "Push"). */
export interface Split {
  id: string
  name: string
  exerciseIds: string[]
  /** ID skupiny šablony (např. "ppl", "bro-split"). Splity bez groupId = vlastní. */
  groupId?: string
  /** Zobrazovaný název skupiny (např. "Push / Pull / Legs"). */
  groupName?: string
  /** true = vytvořeno jako ukázková data (lze hromadně smazat). */
  isSample?: boolean
}

/** Celý jeden odtrénovaný trénink. */
export interface WorkoutSession {
  id: string
  date: string
  splitId: string | null
  splitName: string
  entries: WorkoutEntry[]
  durationMinutes: number | null
  notes: string
  /** true = součást ukázkových dat. */
  isSample?: boolean
}
```

- [ ] **Ověř TypeScript kompilaci**

```bash
npx tsc --noEmit
```

Očekáváno: žádné chyby.

- [ ] **Commit**

```bash
git add src/core/types.ts
git commit -m "feat: extend Split/Exercise/WorkoutSession types for groups and sample data"
```

---

## Task 2: Popisy cviků, hammer-curl a Bro Split šablona

**Files:**
- Modify: `src/core/exerciseDb.ts`

- [ ] **Přidej hammer-curl do BUILTIN_EXERCISES**

Za `face-pull` (řádek ~57) přidej:

```ts
ex('hammer-curl', 'Hammer Curl', 'Arms', 'Pull', 'Dumbbell', false, 'Dumbbell_Hammer_Curl', [8, 12]),
```

- [ ] **Přidej mapu popisů cviků před BUILTIN_EXERCISES**

Vlož tuto konstantu před definici `BUILTIN_EXERCISES`:

```ts
const DESCRIPTIONS: Record<string, string> = {
  'bench-barbell': 'Základní tlakový cvik na hrudník. Leh na lavici, tyč spouštěj na střed hrudníku, lokty pod 45°.',
  'bench-incline-db': 'Tlak na šikmé lavici se zdůrazněním horního hrudníku. Sklon lavice 30–45°, činky k ramenům.',
  'overhead-press': 'Tlak nad hlavu — základní cvik na ramena. Stoj nebo sed, tyč ze výše ramen tlačíš kolmo nahoru.',
  'db-shoulder-press': 'Tlak s jednoručkami nad hlavu. Sed na lavici, výchozí poloha na úrovni uší, tlačíš kolmo nahoru.',
  'dips': 'Kliky na bradlech — zaměřeno na hrudník a triceps. Mírný předklon zdůrazní hrudník, vzpřímení triceps.',
  'tricep-pushdown': 'Izolační cvik na triceps u kabelu. Lokty u těla, předloktí tlačíš dolů až do plného natažení.',
  'cable-fly': 'Přetahy u kabelu — izolace hrudníku. Stoj uprostřed, ramena mírně pokrčená, ruce se setkají před hrudníkem.',
  'lateral-raise': 'Upažování s jednoručkami — izolace deltoidů. Mírně pokrčené lokty, zvedej do výše ramen, ne výše.',
  'skull-crusher': 'Francouzský tlak — izolace tricepsu. Leh, tyč k čelu a zpět, lokty fixované kolmo na lavici.',
  'chest-dip': 'Kliky na bradlech zaměřené na hrudník. Širší úchop, větší předklon, klesej do natažení hrudníku.',
  'deadlift': 'Král silových cviků — celé tělo. Neutrální záda, tyč u holeně, tlač do podlahy a propni boky nahoře.',
  'pullup': 'Stahy na hrazdě nadhmatem. Plný rozsah pohybu — z visení do brady nad hrazdu. Přidej závaží na opasek.',
  'chinup': 'Stahy na hrazdě podhmatem — větší zapojení bicepsu. Úchop na šířku ramen, klesej do plného visení.',
  'row-barbell': 'Přítahy s tyčí v předklonu — záda a biceps. Torzo rovnoběžně se zemí, tyč táhni k pupku.',
  'row-cable': 'Přítahy v sedu na kabelu. Záda vzpřímená, lopatky stáhni k sobě, ruce táhni k pasu.',
  'lat-pulldown': 'Stahování horní kladky — záda. Sed, hrudník mírně dozadu, tyč táhni k hornímu hrudníku.',
  'bicep-curl-db': 'Bicepsový zdvih s jednoručkami. Stoj nebo sed, zdvihej střídavě nebo současně, plný rozsah.',
  'bicep-curl-bb': 'Bicepsový zdvih s tyčí. Stoj, lokty u těla, tyč zdvihej ke klíčním kostem, nekývej torsem.',
  'face-pull': 'Přítahy lana k obličeji — zadní deltoid a rotátorová manžeta. Kabel ve výši hlavy, tahy k uším.',
  'hammer-curl': 'Kladivový bicepsový zdvih — zaměřuje brachialis. Neutrální úchop (palec nahoru), plný rozsah.',
  'shrug': 'Pokrčování ramen s tyčí — trapézové svaly. Stoj, ramena zvedej přímo nahoru, bez kroužení.',
  'squat': 'Dřep s tyčí na zádech — základ silového tréninku. Hluboký dřep, kolena sledují špičky, záda zpřímená.',
  'front-squat': 'Přední dřep s tyčí na prsou — větší zapojení kvadricepsů. Lokty vysoké, trup vzpřímený.',
  'leg-press': 'Tlak nohama — bezpečná alternativa dřepu. Nohy na šířku ramen, klesej do 90° v kolenou.',
  'rdl': 'Rumunský deadlift — hamstringy a hýždě. Tyč u nohou, kolena mírně pokrčená, předkloň boky dozadu.',
  'leg-curl': 'Flexe kolene na stroji — izolace hamstringů. Lez na břicho, paty táhni k hýždím, plný rozsah.',
  'leg-extension': 'Extenze kolene na stroji — izolace kvadricepsů. Sed, nohy zdvihej do plného natažení.',
  'calf-raise': 'Zdvihání na špičky — lýtkové svaly. Stoj na hraně stupínku, plný rozsah dolů i nahoru.',
  'lunge': 'Výpad s tyčí — unilaterální cvik na nohy. Velký krok vpřed, zadní koleno k zemi, trup vzpřímený.',
  'goblet-squat': 'Goblet dřep s jednoručkou — pohybový vzor pro začátečníky. Závaží u hrudi, hluboký dřep.',
  'hip-thrust': 'Hip thrust s tyčí — izolace hýžďového svalu. Záda na lavici, tyč v bocích, propni boky nahoře.',
  'plank': 'Plank — izometrický cvik na core. Předloktí na zemi, tělo v přímce, bříšní svaly zapnuté.',
  'cable-crunch': 'Stahování kabelu klečmo — izolace břicha. Klečíš, ruce u hlavy, ohýbej páteř dolů.',
  'ab-wheel': 'Kolečko — náročný cvik na core. Z kleku vyroluj dopředu do téměř vodorovné polohy, vrať se.',
  'hanging-leg-raise': 'Zdvihání nohou ve visu — břicho a hip flexory. Vis na hrazdě, nohy zdvihej do vodorovné polohy.',
}
```

- [ ] **Aplikuj popisy na BUILTIN_EXERCISES**

V souboru nahraď konec pole (po posledním `ex(...)`) a přidej `.map()`:

```ts
// Nahraď tento blok (konec BUILTIN_EXERCISES pole a zavírací závorku):
//   ex('hanging-leg-raise', ...),
// ]
//
// Za toto:

  ex('hanging-leg-raise', 'Hanging Leg Raise', 'Core', 'Core', 'Bodyweight', true, 'Hanging_Leg_Raise', [10, 15]),
].map((e) => ({ ...e, description: DESCRIPTIONS[e.id] }))
```

- [ ] **Přidej Bro Split do SPLIT_TEMPLATES a groupId/groupName do všech šablon**

Nahraď celou konstantu `SPLIT_TEMPLATES`:

```ts
export const SPLIT_TEMPLATES: Array<{
  name: string
  groupId: string
  splits: Array<{ name: string; exerciseIds: string[] }>
}> = [
  {
    name: 'Push / Pull / Legs (PPL)',
    groupId: 'ppl',
    splits: [
      {
        name: 'Push',
        exerciseIds: ['bench-barbell', 'bench-incline-db', 'overhead-press', 'tricep-pushdown', 'cable-fly', 'lateral-raise'],
      },
      {
        name: 'Pull',
        exerciseIds: ['deadlift', 'pullup', 'row-barbell', 'lat-pulldown', 'bicep-curl-db', 'face-pull'],
      },
      {
        name: 'Legs',
        exerciseIds: ['squat', 'leg-press', 'rdl', 'leg-curl', 'leg-extension', 'calf-raise'],
      },
    ],
  },
  {
    name: 'Upper / Lower',
    groupId: 'upper-lower',
    splits: [
      {
        name: 'Upper',
        exerciseIds: ['bench-barbell', 'row-barbell', 'overhead-press', 'lat-pulldown', 'tricep-pushdown', 'bicep-curl-db'],
      },
      {
        name: 'Lower',
        exerciseIds: ['squat', 'rdl', 'leg-press', 'leg-curl', 'leg-extension', 'calf-raise'],
      },
    ],
  },
  {
    name: 'Bro Split',
    groupId: 'bro-split',
    splits: [
      {
        name: 'Chest',
        exerciseIds: ['bench-barbell', 'bench-incline-db', 'cable-fly', 'dips', 'skull-crusher'],
      },
      {
        name: 'Back',
        exerciseIds: ['deadlift', 'pullup', 'row-barbell', 'lat-pulldown', 'face-pull'],
      },
      {
        name: 'Shoulders',
        exerciseIds: ['overhead-press', 'db-shoulder-press', 'lateral-raise', 'face-pull'],
      },
      {
        name: 'Legs',
        exerciseIds: ['squat', 'leg-press', 'rdl', 'leg-curl', 'leg-extension', 'calf-raise'],
      },
      {
        name: 'Arms',
        exerciseIds: ['bicep-curl-db', 'bicep-curl-bb', 'hammer-curl', 'tricep-pushdown', 'skull-crusher'],
      },
    ],
  },
  {
    name: 'Full Body A / B',
    groupId: 'full-body',
    splits: [
      {
        name: 'Full Body A',
        exerciseIds: ['squat', 'bench-barbell', 'row-barbell', 'overhead-press', 'bicep-curl-db'],
      },
      {
        name: 'Full Body B',
        exerciseIds: ['deadlift', 'bench-incline-db', 'pullup', 'tricep-pushdown', 'cable-crunch'],
      },
    ],
  },
]
```

- [ ] **Oprav `applyTemplate` v Splits.tsx aby předával groupId/groupName**

V `src/pages/Splits.tsx` najdi `applyTemplate` a uprav:

```ts
function applyTemplate(tpl: (typeof SPLIT_TEMPLATES)[number]) {
  tpl.splits.forEach((s) => {
    addSplit({
      id: createId(),
      name: s.name,
      exerciseIds: s.exerciseIds,
      groupId: tpl.groupId,
      groupName: tpl.name,
    })
  })
  setTemplateMenuOpen(false)
}
```

- [ ] **Napiš test pro Bro Split**

Přidej do `src/core/progression.test.ts` na konec:

```ts
import { SPLIT_TEMPLATES, BUILTIN_EXERCISES } from './exerciseDb'

describe('SPLIT_TEMPLATES', () => {
  it('obsahuje Bro Split s 5 dny', () => {
    const broSplit = SPLIT_TEMPLATES.find((t) => t.groupId === 'bro-split')
    expect(broSplit).toBeDefined()
    expect(broSplit!.splits).toHaveLength(5)
    const dayNames = broSplit!.splits.map((s) => s.name)
    expect(dayNames).toEqual(['Chest', 'Back', 'Shoulders', 'Legs', 'Arms'])
  })

  it('všechny šablony mají groupId', () => {
    for (const tpl of SPLIT_TEMPLATES) {
      expect(tpl.groupId).toBeTruthy()
    }
  })

  it('všechna exercise ID v šablonách existují v databázi', () => {
    const ids = new Set(BUILTIN_EXERCISES.map((e) => e.id))
    for (const tpl of SPLIT_TEMPLATES) {
      for (const day of tpl.splits) {
        for (const exId of day.exerciseIds) {
          expect(ids.has(exId), `Cvik '${exId}' v šabloně '${tpl.name}/${day.name}' neexistuje`).toBe(true)
        }
      }
    }
  })

  it('vestavěné cviky mají description', () => {
    for (const ex of BUILTIN_EXERCISES) {
      expect(ex.description, `Cvik '${ex.id}' nemá description`).toBeTruthy()
    }
  })
})
```

- [ ] **Spusť testy**

```bash
npx vitest run
```

Očekáváno: všechny testy prochází (včetně nových).

- [ ] **Commit**

```bash
git add src/core/exerciseDb.ts src/core/progression.test.ts src/pages/Splits.tsx
git commit -m "feat: add Bro Split template, exercise descriptions, hammer-curl"
```

---

## Task 3: Ukázková data

**Files:**
- Create: `src/core/sampleData.ts`
- Modify: `src/core/index.ts`

- [ ] **Vytvoř `src/core/sampleData.ts`**

```ts
import type { Split, WorkoutSession } from './types'

/** ID pro ukázkové splity — pevná, aby je šlo bezpečně smazat. */
const SAMPLE_SPLIT_PUSH_ID = 'sample-split-push'
const SAMPLE_SPLIT_PULL_ID = 'sample-split-pull'

const now = Date.now()
const DAY = 86_400_000

export const SAMPLE_SPLITS: Split[] = [
  {
    id: SAMPLE_SPLIT_PUSH_ID,
    name: 'Push',
    exerciseIds: ['bench-barbell', 'bench-incline-db', 'overhead-press', 'tricep-pushdown', 'cable-fly', 'lateral-raise'],
    groupId: 'ppl',
    groupName: 'Push / Pull / Legs',
    isSample: true,
  },
  {
    id: SAMPLE_SPLIT_PULL_ID,
    name: 'Pull',
    exerciseIds: ['deadlift', 'pullup', 'row-barbell', 'lat-pulldown', 'bicep-curl-db', 'face-pull'],
    groupId: 'ppl',
    groupName: 'Push / Pull / Legs',
    isSample: true,
  },
]

export const SAMPLE_SESSIONS: WorkoutSession[] = [
  {
    id: 'sample-session-push',
    date: new Date(now - 7 * DAY).toISOString(),
    splitId: SAMPLE_SPLIT_PUSH_ID,
    splitName: 'Push',
    durationMinutes: 58,
    notes: '',
    isSample: true,
    entries: [
      {
        exerciseId: 'bench-barbell',
        exerciseName: 'Bench Press',
        sets: [
          { weight: 40, reps: 10, rpe: null, completed: true, role: 'warmup', isPR: false },
          { weight: 60, reps: 8,  rpe: null, completed: true, role: 'warmup', isPR: false },
          { weight: 80, reps: 6,  rpe: 8,    completed: true, role: 'working', isPR: false },
          { weight: 80, reps: 5,  rpe: 9,    completed: true, role: 'working', isPR: false },
          { weight: 64, reps: 12, rpe: null, completed: true, role: 'backoff', isPR: false },
        ],
      },
      {
        exerciseId: 'bench-incline-db',
        exerciseName: 'Incline Dumbbell Press',
        sets: [
          { weight: 20, reps: 10, rpe: null, completed: true, role: 'warmup',  isPR: false },
          { weight: 35, reps: 8,  rpe: 7,    completed: true, role: 'working', isPR: false },
          { weight: 35, reps: 7,  rpe: 8,    completed: true, role: 'working', isPR: false },
          { weight: 28, reps: 14, rpe: null, completed: true, role: 'backoff', isPR: false },
        ],
      },
      {
        exerciseId: 'overhead-press',
        exerciseName: 'Overhead Press',
        sets: [
          { weight: 30, reps: 10, rpe: null, completed: true, role: 'warmup',  isPR: false },
          { weight: 55, reps: 6,  rpe: 8,    completed: true, role: 'working', isPR: false },
          { weight: 55, reps: 5,  rpe: 9,    completed: true, role: 'working', isPR: false },
          { weight: 44, reps: 11, rpe: null, completed: true, role: 'backoff', isPR: false },
        ],
      },
      {
        exerciseId: 'tricep-pushdown',
        exerciseName: 'Tricep Pushdown',
        sets: [
          { weight: 20, reps: 12, rpe: null, completed: true, role: 'warmup',  isPR: false },
          { weight: 40, reps: 8,  rpe: 7,    completed: true, role: 'working', isPR: false },
          { weight: 40, reps: 7,  rpe: 8,    completed: true, role: 'working', isPR: false },
          { weight: 32, reps: 15, rpe: null, completed: true, role: 'backoff', isPR: false },
        ],
      },
      {
        exerciseId: 'cable-fly',
        exerciseName: 'Cable Fly',
        sets: [
          { weight: 10, reps: 12, rpe: null, completed: true, role: 'warmup',  isPR: false },
          { weight: 20, reps: 10, rpe: 7,    completed: true, role: 'working', isPR: false },
          { weight: 20, reps: 9,  rpe: 8,    completed: true, role: 'working', isPR: false },
          { weight: 16, reps: 15, rpe: null, completed: true, role: 'backoff', isPR: false },
        ],
      },
      {
        exerciseId: 'lateral-raise',
        exerciseName: 'Lateral Raise',
        sets: [
          { weight: 8,  reps: 12, rpe: null, completed: true, role: 'warmup',  isPR: false },
          { weight: 14, reps: 10, rpe: 7,    completed: true, role: 'working', isPR: false },
          { weight: 14, reps: 9,  rpe: 8,    completed: true, role: 'working', isPR: false },
          { weight: 11, reps: 18, rpe: null, completed: true, role: 'backoff', isPR: false },
        ],
      },
    ],
  },
  {
    id: 'sample-session-pull',
    date: new Date(now - 5 * DAY).toISOString(),
    splitId: SAMPLE_SPLIT_PULL_ID,
    splitName: 'Pull',
    durationMinutes: 52,
    notes: 'Skvělý deadlift dnes.',
    isSample: true,
    entries: [
      {
        exerciseId: 'deadlift',
        exerciseName: 'Deadlift',
        sets: [
          { weight: 60,  reps: 10, rpe: null, completed: true, role: 'warmup',  isPR: false },
          { weight: 100, reps: 5,  rpe: null, completed: true, role: 'warmup',  isPR: false },
          { weight: 140, reps: 5,  rpe: 8,    completed: true, role: 'working', isPR: true  },
          { weight: 112, reps: 8,  rpe: null, completed: true, role: 'backoff', isPR: false },
        ],
      },
      {
        exerciseId: 'pullup',
        exerciseName: 'Pull-up',
        sets: [
          { weight: 0,  reps: 8,  rpe: null, completed: true, role: 'warmup',  isPR: false },
          { weight: 10, reps: 6,  rpe: 7,    completed: true, role: 'working', isPR: false },
          { weight: 10, reps: 5,  rpe: 8,    completed: true, role: 'working', isPR: false },
          { weight: 0,  reps: 14, rpe: null, completed: true, role: 'backoff', isPR: false },
        ],
      },
      {
        exerciseId: 'row-barbell',
        exerciseName: 'Barbell Row',
        sets: [
          { weight: 60, reps: 8,  rpe: null, completed: true, role: 'warmup',  isPR: false },
          { weight: 90, reps: 6,  rpe: 8,    completed: true, role: 'working', isPR: false },
          { weight: 90, reps: 5,  rpe: 9,    completed: true, role: 'working', isPR: false },
          { weight: 72, reps: 12, rpe: null, completed: true, role: 'backoff', isPR: false },
        ],
      },
      {
        exerciseId: 'lat-pulldown',
        exerciseName: 'Lat Pulldown',
        sets: [
          { weight: 40, reps: 10, rpe: null, completed: true, role: 'warmup',  isPR: false },
          { weight: 70, reps: 8,  rpe: 7,    completed: true, role: 'working', isPR: false },
          { weight: 70, reps: 7,  rpe: 8,    completed: true, role: 'working', isPR: false },
          { weight: 56, reps: 14, rpe: null, completed: true, role: 'backoff', isPR: false },
        ],
      },
      {
        exerciseId: 'bicep-curl-db',
        exerciseName: 'Dumbbell Bicep Curl',
        sets: [
          { weight: 12, reps: 12, rpe: null, completed: true, role: 'warmup',  isPR: false },
          { weight: 20, reps: 8,  rpe: 7,    completed: true, role: 'working', isPR: false },
          { weight: 20, reps: 7,  rpe: 8,    completed: true, role: 'working', isPR: false },
          { weight: 16, reps: 14, rpe: null, completed: true, role: 'backoff', isPR: false },
        ],
      },
      {
        exerciseId: 'face-pull',
        exerciseName: 'Face Pull',
        sets: [
          { weight: 15, reps: 15, rpe: null, completed: true, role: 'warmup',  isPR: false },
          { weight: 25, reps: 12, rpe: 7,    completed: true, role: 'working', isPR: false },
          { weight: 25, reps: 11, rpe: 8,    completed: true, role: 'working', isPR: false },
          { weight: 20, reps: 18, rpe: null, completed: true, role: 'backoff', isPR: false },
        ],
      },
    ],
  },
]
```

- [ ] **Přidej export do `src/core/index.ts`**

```ts
export * from './sampleData'
```

- [ ] **Napiš test pro sampleData**

Přidej do `src/core/progression.test.ts`:

```ts
import { SAMPLE_SESSIONS, SAMPLE_SPLITS } from './sampleData'

describe('sampleData', () => {
  it('každý trénink má alespoň 1 entry s alespoň 1 sérií', () => {
    for (const session of SAMPLE_SESSIONS) {
      expect(session.entries.length).toBeGreaterThan(0)
      for (const entry of session.entries) {
        expect(entry.sets.length).toBeGreaterThan(0)
      }
    }
  })

  it('splity i sessions jsou označeny isSample', () => {
    for (const s of SAMPLE_SPLITS) expect(s.isSample).toBe(true)
    for (const s of SAMPLE_SESSIONS) expect(s.isSample).toBe(true)
  })

  it('splitId v sessions odkazuje na existující sample split', () => {
    const splitIds = new Set(SAMPLE_SPLITS.map((s) => s.id))
    for (const session of SAMPLE_SESSIONS) {
      if (session.splitId) expect(splitIds.has(session.splitId)).toBe(true)
    }
  })
})
```

- [ ] **Spusť testy**

```bash
npx vitest run
```

Očekáváno: PASS.

- [ ] **Commit**

```bash
git add src/core/sampleData.ts src/core/index.ts src/core/progression.test.ts
git commit -m "feat: add sample workout data (Push + Pull with full sets)"
```

---

## Task 4: loadSampleData a deleteSampleData v AppState

**Files:**
- Modify: `src/state/AppStateContext.tsx`

- [ ] **Přidej nové akce do interface a implementace**

V souboru přidej do `AppStateValue`:

```ts
loadSampleData: () => void
deleteSampleData: () => void
```

Na začátek souboru přidej import:

```ts
import { SAMPLE_SPLITS, SAMPLE_SESSIONS } from '@/core'
```

Do `useMemo` bloku přidej dvě nové akce:

```ts
loadSampleData: () =>
  setData((d) => ({
    ...d,
    splits: [
      ...d.splits.filter((s) => !s.isSample),
      ...SAMPLE_SPLITS,
    ],
    sessions: [
      ...d.sessions.filter((s) => !s.isSample),
      ...SAMPLE_SESSIONS,
    ],
  })),
deleteSampleData: () =>
  setData((d) => ({
    ...d,
    splits: d.splits.filter((s) => !s.isSample),
    sessions: d.sessions.filter((s) => !s.isSample),
  })),
```

- [ ] **Ověř TypeScript kompilaci**

```bash
npx tsc --noEmit
```

- [ ] **Commit**

```bash
git add src/state/AppStateContext.tsx
git commit -m "feat: add loadSampleData and deleteSampleData actions to AppState"
```

---

## Task 5: Tlačítka ukázkových dat v Nastavení

**Files:**
- Modify: `src/pages/Settings.tsx`

- [ ] **Přidej sekci ukázková data do Settings**

Importuj nové akce a rozšiř komponentu:

```ts
// Přidej do importu z AppStateContext:
const { data, updateSettings, resetAllData, replaceAllData, loadSampleData, deleteSampleData } = useAppState()

// Přidej proměnnou (za `const fileRef = ...`):
const hasSampleData = data.sessions.some((s) => s.isSample) || data.splits.some((s) => s.isSample)
```

Za sekci "O aplikaci" (před uzavírací `</div>`) přidej novou sekci:

```tsx
<section className="space-y-2">
  <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Ukázková data</h2>
  <Card className="space-y-3">
    <p className="text-xs text-muted">
      Načti 2 ukázkové tréninky (Push + Pull) s vyplněnými sériemi — pro rychlé otestování aplikace.
    </p>
    {!hasSampleData ? (
      <Button variant="secondary" size="sm" className="w-full" onClick={loadSampleData}>
        Načíst ukázková data
      </Button>
    ) : (
      <Button
        variant="danger"
        size="sm"
        className="w-full"
        onClick={() => {
          if (confirm('Smazat ukázková data? Vlastní tréninky zůstanou.')) deleteSampleData()
        }}
      >
        Smazat ukázková data
      </Button>
    )}
  </Card>
</section>
```

- [ ] **Ověř TypeScript kompilaci**

```bash
npx tsc --noEmit
```

- [ ] **Commit**

```bash
git add src/pages/Settings.tsx
git commit -m "feat: add load/delete sample data buttons in Settings"
```

---

## Task 6: Dvoustupňový picker tréninku na Dashboardu

**Files:**
- Modify: `src/pages/Dashboard.tsx`

- [ ] **Nahraď picker v Dashboard.tsx**

Přidej nový state nad existující `showSplitPicker`:

```ts
const [splitPickerStep, setSplitPickerStep] = useState<'groups' | string>('groups')
// 'groups' = první krok, string = groupId vybrané skupiny (druhý krok)
```

Sestav mapu skupin (vlož před `return`):

```ts
// Seskup splity podle groupId
type GroupEntry = { groupName: string; splits: typeof splits }
const groupMap = new Map<string, GroupEntry>()
for (const split of splits) {
  const key = split.groupId ?? '__custom__'
  const name = split.groupName ?? 'Vlastní splity'
  if (!groupMap.has(key)) groupMap.set(key, { groupName: name, splits: [] })
  groupMap.get(key)!.splits.push(split)
}
const groups = [...groupMap.entries()]
```

Nahraď celý blok `{showSplitPicker && (...)}` tímto:

```tsx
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
```

Přidej `useState` import pro `splitPickerStep`:

```ts
const [splitPickerStep, setSplitPickerStep] = useState<string>('groups')
```

- [ ] **Ověř TypeScript kompilaci**

```bash
npx tsc --noEmit
```

- [ ] **Commit**

```bash
git add src/pages/Dashboard.tsx
git commit -m "feat: two-step split picker on Dashboard (group → day)"
```

---

## Task 7: ActiveWorkout — oddělené sekce, popis cviku, add/remove cvik

**Files:**
- Modify: `src/pages/ActiveWorkout.tsx`

- [ ] **Přidej removeEntry a addEntry do component state**

Za `const [notes, setNotes] = useState('')` přidej:

```ts
const [showExercisePicker, setShowExercisePicker] = useState(false)

function removeEntry(entryIdx: number) {
  setEntries((prev) => prev.filter((_, i) => i !== entryIdx))
}

function addEntry(exerciseId: string) {
  const exercise = findExercise(exerciseId, data.customExercises)
  if (!exercise || entries.some((e) => e.exerciseId === exerciseId)) return
  const { working: lastWorking, backoff: lastBackoff } = lastPerformance(data.sessions, exerciseId)
  const numWorking = exercise.defaultSets ?? 3
  const workingSets: DraftSet[] = []
  for (let i = 0; i < numWorking; i++) {
    const lastW = lastWorking[i] ?? null
    const sug = suggestWorkingSet(lastW, exercise, { unit: 'kg', smallestPlateKg: settings.smallestPlateKg })
    workingSets.push(blankWorking(sug, lastW ? { weight: lastW.weight, reps: lastW.reps } : null))
  }
  const lastB = lastBackoff[0] ?? null
  const workingWeightProposal = workingSets[0]?.suggestion?.weight ?? null
  const backoffSet = blankBackoff(workingWeightProposal, lastB ? { weight: lastB.weight, reps: lastB.reps } : null, settings)
  setEntries((prev) => [...prev, {
    exerciseId,
    sets: [blankWarmup(), blankWarmup(), ...workingSets, backoffSet],
  }])
  setShowExercisePicker(false)
}
```

Přidej import pro `ExercisePicker` nahoře:

```ts
import { ExercisePicker } from '@/components/ExercisePicker'
```

- [ ] **Přepis renderování každého cviku v JSX**

Nahraď celý blok `{entries.map((entry, ei) => {` až po jeho uzavírací `})}` tímto:

```tsx
{entries.map((entry, ei) => {
  const exercise = findExercise(entry.exerciseId, data.customExercises)
  if (!exercise) return null

  const warmupSets = entry.sets.map((s, si) => ({ s, si })).filter(({ s }) => s.role === 'warmup')
  const workingSets = entry.sets.map((s, si) => ({ s, si })).filter(({ s }) => s.role === 'working')
  const backoffSets = entry.sets.map((s, si) => ({ s, si })).filter(({ s }) => s.role === 'backoff')
  const { working: lastWorking, backoff: lastBackoff } = lastPerformance(data.sessions, exercise.id)
  const firstWorkingSuggestion = workingSets[0]?.s.suggestion

  return (
    <section key={entry.exerciseId} className="rounded-2xl bg-surface border border-border overflow-hidden">
      {/* Záhlaví cviku */}
      <div className="flex items-center gap-3 p-4 border-b border-border">
        <ExerciseImage exercise={exercise} className="h-14 w-14 rounded-xl object-cover shrink-0" />
        <div className="flex-1 min-w-0">
          <h2 className="font-display text-lg font-bold">{exercise.name}</h2>
          <p className="text-xs text-muted">{exercise.muscleGroup} · {exercise.equipment}</p>
        </div>
        <button
          onClick={() => { if (confirm(`Odebrat ${exercise.name} z tréninku?`)) removeEntry(ei) }}
          className="text-muted hover:text-danger text-lg shrink-0 px-1"
          aria-label="Odebrat cvik"
        >✕</button>
      </div>

      {/* Popis cviku */}
      {exercise.description && (
        <DescriptionBlock description={exercise.description} />
      )}

      {/* Minulý výkon */}
      {(lastWorking.length > 0 || lastBackoff.length > 0) && (
        <div className="px-4 py-2 bg-surface-2 border-b border-border">
          <span className="text-xs font-semibold text-muted uppercase tracking-wide">Minule: </span>
          {lastWorking.map((s, i) => (
            <span key={i} className="text-xs text-fg">
              {i > 0 && ' · '}{s.reps}×{s.weight} kg{s.rpe ? ` @${s.rpe}` : ''}
            </span>
          ))}
          {lastBackoff.map((s, i) => (
            <span key={i} className="text-xs text-accent ml-2">B: {s.reps}×{s.weight} kg</span>
          ))}
        </div>
      )}

      <div className="p-4 space-y-4">
        {/* Warm-up sekce */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-muted uppercase tracking-wide">Warm-up</div>
          {warmupSets.map(({ s, si }) => (
            <SetRow key={s.id} set={s} onChange={(p) => updateSet(ei, si, p)} onDelete={() => removeSet(ei, si)} />
          ))}
          <button onClick={() => addSet(ei, 'warmup')} className="text-xs text-muted hover:text-fg border border-dashed border-border rounded-md px-3 py-1.5 w-full">
            + Přidat warm-up
          </button>
        </div>

        {/* Working sekce */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-fg uppercase tracking-wide">Working série</div>
          {workingSets.map(({ s, si }) => (
            <SetRow key={s.id} set={s} onChange={(p) => updateSet(ei, si, p)} onDelete={() => removeSet(ei, si)} />
          ))}
          {firstWorkingSuggestion && (
            <p className="rounded-xl bg-surface-2 px-3 py-2 text-xs text-muted">
              💡 {firstWorkingSuggestion.reason}
            </p>
          )}
          <button onClick={() => addSet(ei, 'working')} className="text-xs text-muted hover:text-fg border border-dashed border-border rounded-md px-3 py-1.5 w-full">
            + Přidat working sérii
          </button>
        </div>

        {/* Back-off sekce */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-accent uppercase tracking-wide">Back-off</div>
          {backoffSets.map(({ s, si }) => (
            <SetRow key={s.id} set={s} onChange={(p) => updateSet(ei, si, p)} onDelete={() => removeSet(ei, si)} />
          ))}
          <button onClick={() => addSet(ei, 'backoff')} className="text-xs text-accent/70 hover:text-accent border border-dashed border-accent/30 rounded-md px-3 py-1.5 w-full">
            + Přidat back-off
          </button>
        </div>
      </div>
    </section>
  )
})}
```

- [ ] **Přidej komponentu DescriptionBlock před hlavní komponentou**

Vlož před `export function ActiveWorkout()`:

```tsx
function DescriptionBlock({ description }: { description: string }) {
  const [open, setOpen] = useState(true)
  return (
    <div className="px-4 py-3 border-b border-border bg-surface-2">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 w-full text-left"
      >
        <span className="text-base">📖</span>
        <span className="text-xs text-muted flex-1 font-medium">Popis cviku</span>
        <span className="text-xs text-muted">{open ? '▲' : '▼'}</span>
      </button>
      {open && <p className="mt-2 text-xs text-muted leading-relaxed">{description}</p>}
    </div>
  )
}
```

Přidej `useState` import do `DescriptionBlock` — je already importován na úrovni souboru.

- [ ] **Přidej tlačítko "Přidat cvik" a ExercisePicker za seznam cviků**

Za `{entries.map(...)}` a před sekci s poznámkou přidej:

```tsx
{/* Přidat cvik */}
<button
  onClick={() => setShowExercisePicker(true)}
  className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border py-4 text-sm text-muted hover:text-fg hover:border-accent/50 transition"
>
  <span className="text-lg">+</span> Přidat cvik
</button>

{showExercisePicker && (
  <div className="fixed inset-0 z-50 bg-bg/95 backdrop-blur-sm flex flex-col">
    <div className="flex items-center gap-3 p-4 border-b border-border">
      <button onClick={() => setShowExercisePicker(false)} className="text-muted hover:text-fg text-xl">✕</button>
      <h2 className="font-display text-lg font-bold">Přidat cvik</h2>
    </div>
    <div className="flex-1 overflow-y-auto p-4">
      <ExercisePicker
        customExercises={data.customExercises}
        selectedIds={entries.map((e) => e.exerciseId)}
        onSelect={addEntry}
      />
    </div>
  </div>
)}
```

- [ ] **Zkontroluj ExercisePicker API**

Otevři `src/components/ExercisePicker.tsx` a ověř, že přijímá `onSelect: (id: string) => void` a `selectedIds: string[]`. Pokud má jiné props, uprav volání výše podle skutečného API.

- [ ] **Ověř TypeScript kompilaci**

```bash
npx tsc --noEmit
```

- [ ] **Commit**

```bash
git add src/pages/ActiveWorkout.tsx
git commit -m "feat: separated warmup/working/backoff sections, exercise description, add/remove exercises"
```

---

## Task 8: WorkoutSummary stránka

**Files:**
- Create: `src/pages/WorkoutSummary.tsx`

- [ ] **Vytvoř `src/pages/WorkoutSummary.tsx`**

```tsx
import { useLocation, useNavigate } from 'react-router-dom'
import type { WorkoutSession } from '@/core'
import { sessionVolume, countScoringSets, epley1RM } from '@/core'
import { Button } from '@/components/ui'
import { formatLongCZ } from '@/lib/format'

interface SummaryState {
  session: WorkoutSession
  previousSession: WorkoutSession | null
}

export function WorkoutSummary() {
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as SummaryState | null

  // Přímá navigace bez state → přesměruj domů
  if (!state?.session) {
    navigate('/', { replace: true })
    return null
  }

  const { session, previousSession } = state
  const volume = Math.round(sessionVolume(session))
  const sets = countScoringSets(session)
  const exerciseCount = session.entries.length
  const prevVolume = previousSession ? Math.round(sessionVolume(previousSession)) : null
  const volumeDelta = prevVolume !== null ? volume - prevVolume : null
  const hasPR = session.entries.some((e) => e.sets.some((s) => s.isPR))
  const prEntries = session.entries.filter((e) => e.sets.some((s) => s.isPR))

  return (
    <div className="min-h-screen bg-bg pb-8">
      {/* Oslavné záhlaví */}
      <div className="bg-gradient-to-b from-[#1a2200] to-bg px-5 pt-12 pb-6 text-center space-y-2">
        <div className="text-5xl">💪</div>
        <h1 className="font-display text-2xl font-black text-accent">Trénink dokončen!</h1>
        <p className="text-sm text-muted">
          {session.splitName} · {formatLongCZ(session.date)}
          {session.durationMinutes ? ` · ${session.durationMinutes} min` : ''}
        </p>
      </div>

      <div className="px-4 space-y-4">
        {/* 4 velké statistiky */}
        <div className="grid grid-cols-2 gap-3">
          <StatCard value={volume.toLocaleString('cs-CZ')} unit="kg" label="Objem" accent />
          <StatCard value={String(sets)} label="Sérií" />
          <StatCard value={String(exerciseCount)} label="Cviků" />
          {volumeDelta !== null ? (
            <StatCard
              value={(volumeDelta >= 0 ? '+' : '') + volumeDelta.toLocaleString('cs-CZ')}
              unit="kg"
              label="vs. minule"
              accent={volumeDelta > 0}
            />
          ) : (
            <StatCard value="—" label="vs. minule" />
          )}
        </div>

        {/* PR badge */}
        {hasPR && (
          <div className="flex items-center gap-3 rounded-2xl bg-accent/10 border border-accent/30 px-4 py-3">
            <span className="text-2xl">🏆</span>
            <div>
              <div className="text-sm font-bold text-accent">Nový osobní rekord!</div>
              <div className="text-xs text-muted">
                {prEntries.map((e) => {
                  const prSet = e.sets.find((s) => s.isPR)!
                  return `${e.exerciseName} — 1RM ≈ ${Math.round(epley1RM(prSet.weight, prSet.reps))} kg`
                }).join(' · ')}
              </div>
            </div>
          </div>
        )}

        {/* Detail cviků */}
        <div className="rounded-2xl bg-surface border border-border overflow-hidden">
          <div className="px-4 py-3 border-b border-border">
            <span className="text-xs font-semibold text-muted uppercase tracking-wide">Detail cviků</span>
          </div>
          {session.entries.map((entry) => {
            const scoringSets = entry.sets.filter((s) => s.completed && s.role !== 'warmup')
            const warmups = entry.sets.filter((s) => s.role === 'warmup' && s.completed)
            return (
              <div key={entry.exerciseId} className="px-4 py-3 border-b border-border last:border-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-semibold">{entry.exerciseName}</span>
                  {entry.sets.some((s) => s.isPR) && (
                    <span className="text-xs font-bold text-accent bg-accent/10 px-1.5 py-0.5 rounded-full">PR</span>
                  )}
                </div>
                <div className="text-xs text-muted space-y-0.5">
                  {warmups.length > 0 && (
                    <div>W: {warmups.map((s) => `${s.reps}×${s.weight}`).join(', ')} kg</div>
                  )}
                  {scoringSets.map((s, i) => (
                    <div key={i}>
                      {s.role === 'backoff' ? 'B' : i + 1}: <span className="text-fg font-semibold">{s.reps}×{s.weight} kg</span>
                      {s.rpe ? <span className="text-muted"> @{s.rpe}</span> : null}
                      {s.isPR && <span className="text-accent font-bold"> PR</span>}
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        {/* CTA */}
        <div className="flex gap-3">
          <Button size="lg" className="flex-1" onClick={() => navigate('/')}>
            Hotovo
          </Button>
          <Button
            variant="secondary"
            size="lg"
            className="px-5"
            onClick={() => {/* Apple Watch / sdílení — zatím placeholder */}}
          >
            Sdílet
          </Button>
        </div>
      </div>
    </div>
  )
}

function StatCard({ value, unit, label, accent }: {
  value: string
  unit?: string
  label: string
  accent?: boolean
}) {
  return (
    <div className="rounded-2xl bg-surface border border-border p-4 text-center">
      <div className={`font-display text-2xl font-black tabular leading-none ${accent ? 'text-accent' : 'text-fg'}`}>
        {value}
        {unit && <span className="ml-1 text-xs font-medium text-muted">{unit}</span>}
      </div>
      <div className="mt-1 text-xs text-muted">{label}</div>
    </div>
  )
}
```

- [ ] **Ověř TypeScript kompilaci**

```bash
npx tsc --noEmit
```

- [ ] **Commit**

```bash
git add src/pages/WorkoutSummary.tsx
git commit -m "feat: add WorkoutSummary celebration screen with stats and PR badge"
```

---

## Task 9: Routing a napojení z ActiveWorkout

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/pages/ActiveWorkout.tsx`

- [ ] **Přidej route do App.tsx**

```tsx
import { WorkoutSummary } from '@/pages/WorkoutSummary'

// Do Routes přidej (vedle /workout/:splitId, mimo <Layout>):
<Route path="/workout-summary" element={<WorkoutSummary />} />
```

- [ ] **Uprav handleFinish v ActiveWorkout.tsx**

Nahraď celou funkci `handleFinish`:

```ts
function handleFinish() {
  const durationMinutes = Math.round((Date.now() - startTime.current) / 60_000)

  const rawEntries: WorkoutEntry[] = entries.map((e) => ({
    exerciseId: e.exerciseId,
    exerciseName: findExercise(e.exerciseId, data.customExercises)?.name ?? e.exerciseId,
    sets: e.sets.map(setToLog),
  }))

  const rawSession = {
    id: createId(),
    date: new Date().toISOString(),
    splitId: split?.id ?? null,
    splitName: split?.name ?? '',
    entries: rawEntries,
    durationMinutes,
    notes,
  }

  const markedSession = markPRs(rawSession, data.sessions)

  // Najdi předchozí trénink se stejným splitem pro srovnání
  const previousSession = data.sessions
    .filter((s) => s.splitId === split?.id)
    .sort((a, b) => b.date.localeCompare(a.date))[0] ?? null

  addSession(markedSession)
  navigate('/workout-summary', { state: { session: markedSession, previousSession } })
}
```

Odstraň staré `showPR` state a celý `if (showPR)` blok — tuto logiku nyní přebírá WorkoutSummary.

Odstraň staré:
```ts
const [showPR, setShowPR] = useState<string | null>(null)
```

A odstraň blok:
```tsx
if (showPR) {
  return (...)
}
```

- [ ] **Ověř TypeScript kompilaci**

```bash
npx tsc --noEmit
```

- [ ] **Spusť všechny testy**

```bash
npx vitest run
```

Očekáváno: všechny PASS.

- [ ] **Commit**

```bash
git add src/App.tsx src/pages/ActiveWorkout.tsx
git commit -m "feat: wire WorkoutSummary route, navigate after workout finish"
```

---

## Task 10: Oprava ExercisePicker API (pokud potřeba)

**Files:**
- Modify: `src/components/ExercisePicker.tsx` (pokud nevyhovuje)

- [ ] **Zkontroluj existující API ExercisePicker**

Otevři `src/components/ExercisePicker.tsx` a zkontroluj props interface. Pokud komponenta přijímá jiné props než `onSelect: (id: string) => void` a `selectedIds: string[]`, uprav volání v `ActiveWorkout.tsx` (Task 7) podle skutečného API.

Pokud props nesedí ani po úpravě volání, přidej do ExercisePicker tyto props a zakomponuj je (např. `selectedIds` vysvítit šedě, `onSelect` zavolat po výběru).

- [ ] **Ověř TypeScript kompilaci**

```bash
npx tsc --noEmit
```

- [ ] **Spusť všechny testy a ověř build**

```bash
npx vitest run && npx tsc --noEmit
```

Očekáváno: PASS, žádné chyby.

- [ ] **Finální commit**

```bash
git add -A
git commit -m "feat: complete split system and workout logging feature"
```

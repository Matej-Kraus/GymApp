# 🏋️ Workout Tracker — kompletní zadání pro Claude Code

> Vlož celý tento soubor do Claude Code jako první zprávu. Je to kompletní specifikace osobní tréninkové aplikace s progresivním přetížením. Postupuj podle fází na konci dokumentu.

---

## 0. Jak chci abys pracoval (čti první)

- **Pracuj inkrementálně, fáze po fázi** (roadmapa je v sekci 11). Nikdy nestav všechno najednou.
- **Po každé fázi mi krátce shrň co jsi udělal**, co bude následovat, a udělej `git commit` se smysluplnou zprávou.
- **Mobile-first.** Aplikaci budu používat hlavně na telefonu v posilovně (palcem, často bez kvalitního signálu) a doma na MacBooku. Musí být skvělá na malé obrazovce.
- **Ptej se, když něco není jasné**, místo abys hádal. Ale netrap mě maličkostmi — rozumná rozhodnutí dělej sám a řekni mi je.
- Píš čistý, čitelný, komentovaný kód. Jsem začátečník, takže mi občas vysvětli proč něco děláš.

---

## 1. Co aplikace dělá (přehled)

Osobní tréninkový deník. Zaznamenávám si každý trénink, aplikace mi hlídá **progresivní přetížení** — tj. před každým cvikem mi navrhne, jakou váhu/opakování mám dnes zvládnout, podle toho jak jsem si vedl minule. Tréninky si ukládám, vracím se k nim, opakuju je a sleduju progres v grafech.

Inspirace vzhledem a filozofií: aplikace **GymRat** — minimalistická, rychlá, tmavá, žádné reklamy, žádný social feed, funguje offline. Čistý nástroj na jednu věc, udělanou pořádně.

---

## 2. Tech stack

- **React 18 + Vite** (rychlý dev server, jednoduché)
- **Tailwind CSS** (styling)
- **React Router** (navigace mezi obrazovkami)
- **recharts** (grafy progresu)
- **localStorage** jako hlavní úložiště + **export/import dat do JSON** (záloha — viz sekce 9)
- **PWA** přes `vite-plugin-pwa` — aplikace půjde nainstalovat na plochu telefonu i Macu a bude fungovat offline
- **Volitelný malý backend proxy** (Node/Express NEBO serverless funkce) pouze pro AI vrstvu — viz sekce 8. Aplikace ale musí být **plně funkční i bez něj**.

---

## 3. Design system

Tmavý, sebevědomý, čitelný. Žádný generický „AI vzhled".

- **Téma:** tmavé. Pozadí grafitově černé (ne čistě #000, spíš #0E0E10 / #141416), karty o odstín světlejší. Vysoký kontrast textu.
- **Akcentní barva:** jedna výrazná (navrhni — např. elektrická limetková `#C6FF00`, nebo sytě oranžová). Používej ji jen na: hlavní CTA, dokončené série, PR (osobní rekord). Zbytek je černobílý.
- **Typografie:** výrazný čitelný display font na nadpisy a čísla (váhy/repy musí jít přečíst na první pohled), neutrální čitelný font na text. Vyhni se Inter/Roboto/Arial — vyber něco charakterního.
- **Čísla jsou hrdinové.** Váhy, opakování, objem — velká, tučná, okamžitě čitelná.
- **Velké touch targety.** Tlačítka a inputy dělej velké — ovládám to zpoceným palcem mezi sériemi.
- **Mikrointerakce (decentní):** animace odškrtnutí dokončené série; oslava při překonání osobního rekordu (krátký glow/konfety, nic přehnaného); plynulé přechody mezi obrazovkami.
- **Konzistence přes CSS proměnné** (barvy, rádiusy, spacing).

---

## 4. Datový model (drž se ho)

Navrhni TypeScript typy / JS objekty zhruba takto a celou appku stav na nich:

```
Exercise {
  id: string
  name: string                 // "Bench Press"
  muscleGroup: string          // "Chest" | "Back" | "Legs" | "Shoulders" | "Arms" | "Core"
  category: string             // "Push" | "Pull" | "Legs" | "Core"  (pro splity)
  equipment: string            // "Barbell" | "Dumbbell" | "Machine" | "Bodyweight" | "Cable"
  isBodyweight: boolean        // pull-ups, dips apod. (váha = tělesná + přidaná)
  imageUrl: string | null
  isCustom: boolean
  defaultRepRange: [number, number]   // např. [8, 12]
  defaultSets: number                 // např. 3
}

Split {
  id: string
  name: string                 // "Push", "Pull", "Legs", "Upper", "Full Body A"...
  exerciseIds: string[]        // pořadí cviků v tréninku
}

SetLog {
  weight: number               // v kg (u bodyweight = přidaná váha, 0 = jen tělo)
  reps: number
  rpe: number | null           // 1–10
  completed: boolean
  isWarmup: boolean
  isPR: boolean                // automaticky vypočítané
}

WorkoutSession {
  id: string
  date: string                 // ISO
  splitId: string | null
  splitName: string            // uloženo i textem (kdyby se split smazal)
  entries: {
    exerciseId: string
    exerciseName: string
    sets: SetLog[]
  }[]
  durationMinutes: number | null
  notes: string
}
```

---

## 5. Knihovna cviků + obrázky

**Nevymýšlej cviky ani obrázky ručně.** Použij open-source databázi:

- **`yuhonas/free-exercise-db`** (GitHub) — 800+ cviků v JSON, public domain, **včetně obrázků** (cesty / hostované obrázky). Stáhni JSON, zmapuj na můj `Exercise` model, kategorizuj na Push / Pull / Legs / Core podle svalové skupiny.
- Obrázky buď bundluj do projektu, nebo načítej z raw GitHub URL. Pokud cvik obrázek nemá → zobraz čistý fallback ikonu podle svalové skupiny.

Předkategorizuj rozumný základ pro každý split (např. Push: bench press, incline press, overhead press, dips, tricep pushdown, cable fly; Pull: deadlift, pull-ups, rows, lat pulldown, biceps curl, face pull; Legs: squat, leg press, RDL, leg curl, leg extension, calf raise).

**Vlastní cviky:** uživatel přidá vlastní cvik — jméno, svalová skupina, kategorie, vybavení, volitelně vlastní obrázek (upload → uložit jako data URL do localStorage). Označit `isCustom: true`.

---

## 6. Funkce — obrazovka po obrazovce

### 6.1 Dashboard (úvodní)
- Velké tlačítko **„Spustit trénink"** → výběr splitu.
- Karta posledního tréninku (datum, split, celkový objem v kg, počet sérií).
- Mini statistiky: tréninků tento týden / měsíc, případně streak.
- Pokud žádná data (první spuštění) → přívětivý empty state, který mě nasměruje vytvořit první split.

### 6.2 Splity (CRUD)
- Seznam mých splitů.
- Vytvořit split: pojmenovat + vybrat cviky z knihovny (vyhledávání + filtr podle svalové skupiny) + nastavit pořadí (drag & drop).
- Editovat / smazat / duplikovat split.
- Předpřipravené šablony na jeden klik: **PPL**, **Upper/Lower**, **A/B/C** — ale vždy plně upravitelné. Můžu si tvořit libovolné vlastní.

### 6.3 Aktivní trénink (srdce aplikace)
- Vyberu split → otevře se trénink se seznamem cviků v daném pořadí.
- U každého cviku: **obrázek, název, svalová skupina**.
- Pod cvikem série. U každé série loguju: **váha (kg) + opakování + RPE (1–10)**. RPE jako rychlý výběr (posuvník nebo tlačítka 6–10).
- **Návrh váhy a opakování** je předvyplněný šedě (placeholder), spočítaný podle minulého tréninku stejného cviku (algoritmus v sekci 7). Můžu ho jedním ťukem přijmout nebo přepsat.
- **U cviku vidím „minule":** co jsem u tohoto cviku zvládl posledně (váha × repy × RPE) — stejně jako GymRat. Klíčová věc.
- Odškrtnutí dokončené série (s animací).
- Přidat/odebrat sérii u cviku. Možnost označit sérii jako warm-up (nepočítá se do progrese ani PR).
- **PR detekce:** když překonám osobní rekord (nejvyšší váha u cviku / nejvyšší odhadované 1RM / nejvyšší objem v sérii) → vizuální oslava + uložit `isPR`.
- Volitelně poznámka k tréninku.
- **„Dokončit trénink"** → uloží celou `WorkoutSession` do localStorage.
- **Rest timer NECHCI** (vynech ho).

### 6.4 Historie tréninků
- **Kalendář** s vizuálně označenými dny, kdy proběhl trénink (tečka/barva).
- Klik na den → detail celého tréninku: všechny cviky, všechny série (váha/repy/RPE), objem, PR odznaky.
- U každého uloženého tréninku tlačítko **„Zopakovat trénink"** → otevře aktivní trénink se stejným splitem a stejnými cviky, s **novými AI/algo návrhy vah** pro progresivní přetížení.
- Editovat / smazat uložený trénink.

### 6.5 Progres & grafy
- Vyberu konkrétní cvik → graf vývoje **v čase** (recharts, čistý line/area, tmavý motiv):
  - max váha za trénink,
  - odhadované 1RM (Epley: `1RM = váha × (1 + repy/30)`),
  - celkový objem (Σ váha × repy).
- Možnost přepnout metriku. **Progres je vždy jen pro stejný cvik** (nemíchat různé cviky do jednoho grafu).
- Seznam osobních rekordů (PR) napříč cviky.

### 6.6 Nastavení
- **Jednotky: kg / lb** (default kg, přepínatelné, korektně převádět při zobrazení).
- **Export dat do JSON** (záloha) a **import ze zálohy** (viz sekce 9).
- **Anthropic API klíč** (volitelné, pro AI vrstvu — viz sekce 8). Když není vyplněn, appka jede na deterministickém algoritmu.
- Zaokrouhlování přírůstků (nejmenší dostupný kotouč, default 2,5 kg).

---

## 7. Progresivní přetížení — přesný algoritmus (deterministický základ)

Tohle je jádro a **musí fungovat i bez AI / bez internetu.** Použij model **double progression** (nejdřív přidávám opakování v rozsahu, pak váhu):

Pro každý cvik se podívej na **pracovní série z posledního tréninku** (warm-up ignoruj) a navrhni:

1. **Žádná historie** (cvik dělám poprvé) → nenavrhuj nic, nech mě zadat volně. Ulož jako baseline.
2. **Trefil jsem horní hranici rep rozsahu na všech pracovních sériích a RPE ≤ 9** → zvyš váhu o nejmenší přírůstek (horní tělo +2,5 kg, dolní tělo / velké tahy +5 kg; zaokrouhli na nastavený kotouč) a **resetuj opakování na spodní hranici** rozsahu.
3. **Byl jsem uvnitř rozsahu, ale ne na horní hranici** → nech stejnou váhu a navrhni **+1 opakování** na sérii (progrese přes repy).
4. **Nedosáhl jsem spodní hranice rozsahu 2 tréninky po sobě** → **deload** ~10 % váhy.
5. RPE beri jako modifikátor: pokud bylo RPE 10 (na doraz) i při splnění repů, raději váhu nezvyšuj a drž.

Návrh ukaž jako šedý placeholder + krátké zdůvodnění jednou větou („Minule 8×60 kg @8 → zkus 8×62,5 kg"). Vždy přepsatelné.

---

## 8. AI vrstva (volitelná) — ČTI POZORNĚ, je tu past

AI má přidat **koučovací komentář v přirozeném jazyce** a případně jemně doladit návrh (motivace, kontext, „wow" efekt). Ale:

### ⚠️ Past, na kterou narazíš: CORS + únik klíče
**Nevolej Anthropic API přímo z prohlížeče (z React frontendu).** Dva problémy:
1. **CORS** — browser request zablokuje.
2. **Únik API klíče** — klíč by byl viditelný v kódu stránky.

### Správné řešení
Udělej **malý backend proxy**, který drží klíč v `.env` a frontend volá jeho endpoint:
- buď minimální **Node/Express server** (`/api/coach`), spuštěný lokálně vedle Vite, klíč v `.env` (`ANTHROPIC_API_KEY`), `.env` v `.gitignore`;
- nebo **serverless funkce** (Vercel/Netlify) když to budu chtít nasadit online.

Frontend pošle proxy posledních 1–3 tréninky daného cviku + deterministický návrh, proxy zavolá Anthropic API a vrátí výsledek.

### Chování
- **Model:** `claude-sonnet-4-20250514`.
- Prompt instruuj, ať vrátí **striktně JSON** (žádný markdown), např.:
  ```json
  { "suggestedWeight": 62.5, "suggestedReps": 8, "note": "Solidní progres na benchi, drž techniku." }
  ```
- Odpověď **vždy zvaliduj** a ber jako doplněk.
- **Fallback:** když klíč chybí, proxy neběží, nebo request selže → tiše použij deterministický algoritmus ze sekce 7. Aplikace nikdy nesmí spadnout kvůli AI.

---

## 9. Detaily, na které lidi zapomínají (oprav je rovnou)

Tohle jsou věci, co jsme v původním zadání neměli — zabuduj je:

- **Bodyweight cviky** (shyby, dipy): váha = přidané závaží, `0` = jen tělo. Progrese i grafy s tím musí počítat.
- **Jednotky kg/lb** v nastavení (default kg), korektní převod při zobrazení a uložení.
- **Editace a mazání** všude: lze upravit/smazat sérii, cvik v tréninku, celý trénink i split.
- **Empty states** pro první spuštění (žádné tréninky, žádné splity) — přívětivé, navigující.
- **Validace vstupů** (záporná váha, prázdné pole, nesmyslné repy) + drobné chybové hlášky.
- **Export / import dat do JSON** — localStorage se může smazat; chci zálohu a obnovu. (Volitelně připomínka zálohovat po X trénincích.)
- **PR odznaky** — vizuálně značit osobní rekordy v historii i v grafech.
- **Volume tracking** — celkový objem (Σ váha × repy) na sérii / cvik / trénink.
- **Odhad 1RM** (Epley) pro smysluplné porovnání napříč různými repy.
- **Responsivita** — testuj na šířce ~375 px (telefon) i na desktopu.
- **Žádný localStorage hack v artefaktech** to neřešíme — tady je to plnohodnotný Vite projekt, localStorage je v pořádku.

---

## 10. Hotovo = (definition of done)

- Vytvořím split, spustím trénink, naloguju série (váha/repy/RPE), dokončím a uloží se.
- Při opakování tréninku vidím „minule" a dostanu návrh váhy (algo, případně s AI komentářem).
- Historie v kalendáři, detail tréninku, zopakování fungují.
- Graf progresu pro konkrétní cvik ukazuje vývoj v čase.
- PR se detekují a značí.
- Export/import dat funguje.
- Appka jde nainstalovat jako PWA a funguje offline (kromě AI vrstvy).
- Funguje plynule na telefonu i na Macu.

---

## 11. Roadmapa implementace (drž toto pořadí)

**Fáze 1 — Základ.** Vite + React + Tailwind + Router projekt. Datový model. localStorage vrstva (`useWorkouts` hook / kontext). Základní layout a tmavý design system (CSS proměnné, font, akcentní barva).

**Fáze 2 — Cviky & splity.** Import `free-exercise-db`, mapování na model, kategorizace, obrázky + fallbacky. Vlastní cviky. CRUD splitů + šablony PPL / Upper-Lower / A-B-C.

**Fáze 3 — Aktivní trénink.** Logování sérií (váha/repy/RPE), warm-up, odškrtávání, „minule", **deterministický algoritmus progresivního přetížení** (sekce 7), PR detekce, uložení session.

**Fáze 4 — Historie.** Kalendář s označenými dny, detail tréninku, editace/mazání, **„Zopakovat trénink"**.

**Fáze 5 — Grafy.** recharts grafy progresu per cvik (max váha / 1RM / objem), seznam PR.

**Fáze 6 — PWA & data.** `vite-plugin-pwa` (manifest, offline), export/import JSON, nastavení (jednotky, kotouč).

**Fáze 7 — AI vrstva (volitelná).** Backend proxy s `.env`, endpoint `/api/coach`, integrace do aktivního tréninku, validace + fallback na algoritmus.

---

**Začni Fází 1.** Vytvoř strukturu projektu, nainstaluj závislosti, postav datový model a design system. Pak mi shrň co jsi udělal a pokračujeme dál. Když narazíš na rozhodnutí, kde si nejsi jistý mým záměrem, zeptej se.

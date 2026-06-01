# 🏋️ Workout Tracker

Osobní tréninkový deník s **progresivním přetížením**. Mobile-first PWA — zaznamenávej
tréninky, aplikace ti hlídá progres a před každým cvikem navrhne váhu/opakování podle
toho, jak sis vedl minule.

> Kompletní zadání projektu je v [`docs/workout-tracker-prompt.md`](docs/workout-tracker-prompt.md).

## Tech stack

- **React 19 + TypeScript + Vite** — rychlý dev server a typová bezpečnost
- **Tailwind CSS v4** — styling přes návrhové tokeny (CSS proměnné)
- **React Router** — navigace mezi obrazovkami
- **localStorage** — hlavní úložiště (data zůstávají v prohlížeči)
- *(později: recharts pro grafy, vite-plugin-pwa pro offline, AI kouč přes backend proxy)*

## Spuštění

```bash
npm install
npm run dev      # vývojový server na http://localhost:5173
npm run build    # produkční build (kontrola typů + bundle)
npm run preview  # náhled produkčního buildu
```

## Stav vývoje (roadmapa)

- [x] **Fáze 1 — Základ:** projekt, datový model, úložiště, design system, navigace
- [ ] **Fáze 2 — Cviky & splity:** knihovna cviků, CRUD splitů, šablony
- [ ] **Fáze 3 — Aktivní trénink:** logování sérií, algoritmus progrese, PR detekce
- [ ] **Fáze 4 — Historie:** kalendář, detail tréninku, zopakování
- [ ] **Fáze 5 — Grafy:** vývoj síly per cvik, osobní rekordy
- [ ] **Fáze 6 — PWA & data:** offline, export/import zálohy
- [ ] **Fáze 7 — AI vrstva (volitelná):** koučovací komentář přes backend proxy

## Struktura projektu

```
src/
  components/   # znovupoužitelné UI (Layout, ikony, tlačítka, karty)
  lib/          # pomocné funkce (úložiště, ID, formátování)
  pages/        # jednotlivé obrazovky (Dashboard, Splity, Historie…)
  state/        # globální stav (React Context + localStorage)
  types/        # datový model (TypeScript typy)
```

## Poznámka k prostředí (Windows)

Pokud `npm install` selže s chybou `UNABLE_TO_VERIFY_LEAF_SIGNATURE` (typicky kvůli
antiviru/firewallu, který rozšifrovává HTTPS), spusť ho s důvěrou v systémové
certifikáty:

```powershell
$env:NODE_OPTIONS = '--use-system-ca'; npm install
```

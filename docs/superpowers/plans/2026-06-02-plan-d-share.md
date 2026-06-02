# Plan D: Sdílení tréninku jako obrázek

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Po dokončení tréninku vygenerovat a sdílet/stáhnout PNG obrázek se statistikami tréninku.

**Architecture:** Generování obrázku probíhá nativně přes Canvas API (bez externích knihoven). Funkce `generateWorkoutImage` nakreslí stats na dark canvas (400×280px). Web Share API se použije na mobilech, jinak stažení.

**Tech Stack:** React 19, TypeScript, Canvas API, Web Share API

---

## Task 1: Funkce generateWorkoutImage + tlačítko Sdílet

**Files:**
- Modify: `src/pages/WorkoutSummary.tsx`

- [ ] **Přidej generateWorkoutImage funkci před WorkoutSummary komponentou**

```ts
function generateWorkoutImage(
  splitName: string,
  date: string,
  volumeKg: number,
  sets: number,
  exercises: number,
  hasPR: boolean,
): string {
  const canvas = document.createElement('canvas')
  canvas.width = 400
  canvas.height = 240
  const ctx = canvas.getContext('2d')!

  // Pozadí
  ctx.fillStyle = '#0d0d0d'
  ctx.fillRect(0, 0, 400, 240)

  // Limetkový pruh vlevo
  ctx.fillStyle = '#C6FF00'
  ctx.fillRect(0, 0, 4, 240)

  // Název splitu
  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 26px -apple-system, BlinkMacSystemFont, sans-serif'
  ctx.fillText(splitName, 24, 46)

  // Datum
  ctx.fillStyle = '#666666'
  ctx.font = '13px -apple-system, BlinkMacSystemFont, sans-serif'
  const dateStr = new Date(date).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' })
  ctx.fillText(dateStr, 24, 68)

  // PR badge
  if (hasPR) {
    ctx.fillStyle = '#C6FF0030'
    ctx.beginPath()
    ctx.roundRect(24, 80, 60, 22, 11)
    ctx.fill()
    ctx.fillStyle = '#C6FF00'
    ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, sans-serif'
    ctx.fillText('🏆 PR', 32, 95)
  }

  // Dělicí čára
  ctx.fillStyle = '#222222'
  ctx.fillRect(24, 116, 352, 1)

  // Stat: Objem
  ctx.fillStyle = '#C6FF00'
  ctx.font = 'bold 36px -apple-system, BlinkMacSystemFont, sans-serif'
  ctx.fillText(volumeKg.toLocaleString('cs-CZ'), 24, 162)
  ctx.fillStyle = '#555555'
  ctx.font = '12px -apple-system, BlinkMacSystemFont, sans-serif'
  ctx.fillText('kg objem', 24, 180)

  // Stat: Série
  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 36px -apple-system, BlinkMacSystemFont, sans-serif'
  ctx.fillText(String(sets), 180, 162)
  ctx.fillStyle = '#555555'
  ctx.font = '12px -apple-system, BlinkMacSystemFont, sans-serif'
  ctx.fillText('sérií', 180, 180)

  // Stat: Cviky
  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 36px -apple-system, BlinkMacSystemFont, sans-serif'
  ctx.fillText(String(exercises), 270, 162)
  ctx.fillStyle = '#555555'
  ctx.font = '12px -apple-system, BlinkMacSystemFont, sans-serif'
  ctx.fillText('cviků', 270, 180)

  // Branding
  ctx.fillStyle = '#333333'
  ctx.font = '10px -apple-system, BlinkMacSystemFont, sans-serif'
  ctx.fillText('Workout Tracker', 24, 222)

  return canvas.toDataURL('image/png')
}
```

- [ ] **Přidej handleShare funkci do WorkoutSummary komponenty**

Za `const prEntries = ...` přidej:

```ts
async function handleShare() {
  const dataUrl = generateWorkoutImage(
    session.splitName,
    session.date,
    volume,
    sets,
    exerciseCount,
    hasPR,
  )

  // Pokus se o Web Share API (mobilní zařízení)
  if (navigator.share && navigator.canShare) {
    try {
      const response = await fetch(dataUrl)
      const blob = await response.blob()
      const file = new File([blob], `workout-${session.date.slice(0, 10)}.png`, { type: 'image/png' })
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: `${session.splitName} — trénink` })
        return
      }
    } catch {
      // Fallback na stažení
    }
  }

  // Fallback: stáhnout jako PNG
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = `workout-${session.date.slice(0, 10)}.png`
  a.click()
}
```

- [ ] **Nahraď placeholder Sdílet tlačítko**

Najdi:
```tsx
<Button
  variant="secondary"
  size="lg"
  className="px-5"
  onClick={() => {/* Apple Watch / sdílení — zatím placeholder */}}
>
  Sdílet
</Button>
```

Nahraď:
```tsx
<Button
  variant="secondary"
  size="lg"
  className="px-5"
  onClick={handleShare}
>
  Sdílet
</Button>
```

- [ ] **Ověř TypeScript a testy**

```bash
npx tsc --noEmit && npx vitest run
```

Očekáváno: 0 chyb, testy prochází. Poznámka: `canvas.roundRect` je dostupná od Chrome 99+. TypeScript může hlásit chybu — pokud ano, přidej `// @ts-ignore` nad volání `ctx.roundRect`.

- [ ] **Commit**

```bash
git add src/pages/WorkoutSummary.tsx
git commit -m "feat: share workout as PNG image (Canvas API + Web Share API)"
```

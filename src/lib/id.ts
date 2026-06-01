/**
 * Vytvoří unikátní ID (pro splity, tréninky, vlastní cviky…).
 * Používáme vestavěné crypto.randomUUID, které je v moderních prohlížečích.
 */
export function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  // Záloha pro starší prostředí — pro naše účely dostatečně unikátní.
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

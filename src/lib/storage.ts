import type { AppData, Settings } from '@/types'

/**
 * VRSTVA ÚLOŽIŠTĚ (localStorage).
 *
 * Celý stav appky držíme jako jeden JSON pod jedním klíčem. Čtení i zápis
 * je obalené v try/catch, takže poškozená nebo chybějící data appku nepoloží
 * — v nejhorším začneme s prázdným stavem.
 */

/** Klíč, pod kterým v localStorage držíme všechna data. */
const STORAGE_KEY = 'workout-tracker:data'

/** Aktuální verze datového formátu (pro budoucí migrace). */
export const DATA_VERSION = 1

/** Výchozí nastavení. */
export const defaultSettings: Settings = {
  unit: 'kg',
  smallestPlateKg: 2.5,
}

/** Prázdný počáteční stav (úplně první spuštění aplikace). */
export function emptyData(): AppData {
  return {
    version: DATA_VERSION,
    customExercises: [],
    splits: [],
    sessions: [],
    settings: { ...defaultSettings },
  }
}

/**
 * Načte data z localStorage. Když nic není (nebo jsou poškozená),
 * vrátí prázdný stav. Chybějící pole doplní z výchozích hodnot
 * (pojistka, kdyby data vznikla ve starší verzi appky).
 */
export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyData()

    const parsed = JSON.parse(raw) as Partial<AppData>
    return {
      version: parsed.version ?? DATA_VERSION,
      customExercises: parsed.customExercises ?? [],
      splits: parsed.splits ?? [],
      sessions: parsed.sessions ?? [],
      settings: { ...defaultSettings, ...(parsed.settings ?? {}) },
    }
  } catch (err) {
    console.error('Nepodařilo se načíst data z localStorage:', err)
    return emptyData()
  }
}

/** Uloží celý stav do localStorage. */
export function saveData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch (err) {
    // Např. když je úložiště plné nebo zakázané (privátní režim).
    console.error('Nepodařilo se uložit data do localStorage:', err)
  }
}

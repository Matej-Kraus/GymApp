import type { SetLog, WorkoutEntry, WorkoutSession } from './types'

/**
 * Statistiky a výpočty nad sériemi/tréninky. Vše čisté funkce.
 */

/**
 * Odhad 1RM (maximum na jedno opakování) podle Epleyho vzorce:
 *   1RM = váha × (1 + opakování / 30)
 * Slouží k porovnání výkonu napříč různým počtem opakování (grafy, PR).
 */
export function epley1RM(weight: number, reps: number): number {
  if (reps <= 0) return 0
  if (reps === 1) return weight
  return weight * (1 + reps / 30)
}

/** Počítá se série do progrese / PR / objemu? (jen dokončené a ne warm-up) */
export function countsTowardProgress(set: SetLog): boolean {
  return set.completed && set.role !== 'warmup'
}

/** Objem jedné série = váha × opakování. */
export function setVolume(set: SetLog): number {
  return set.weight * set.reps
}

/** Objem cviku (součet přes započítané série). */
export function entryVolume(entry: WorkoutEntry): number {
  return entry.sets
    .filter(countsTowardProgress)
    .reduce((sum, set) => sum + setVolume(set), 0)
}

/** Objem celého tréninku (Σ váha × opakování přes započítané série). */
export function sessionVolume(session: WorkoutSession): number {
  return session.entries.reduce((sum, entry) => sum + entryVolume(entry), 0)
}

/** Počet započítaných sérií v tréninku (working + backoff, dokončené). */
export function countScoringSets(session: WorkoutSession): number {
  return session.entries.reduce(
    (n, entry) => n + entry.sets.filter(countsTowardProgress).length,
    0,
  )
}

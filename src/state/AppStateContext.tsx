import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { AppData, Exercise, Settings, Split, WorkoutSession } from '@/types'
import { emptyData, loadData, saveData } from '@/lib/storage'
import { createId } from '@/lib/id'

/**
 * GLOBÁLNÍ STAV APLIKACE.
 *
 * Místo abychom data protahovali přes spoustu komponent ("prop drilling"),
 * dáme je do Reactího Contextu. Kdokoli si o ně řekne hookem `useAppState()`.
 *
 * Data jsou jeden velký objekt (`AppData`). Po KAŽDÉ změně ho uložíme do
 * localStorage (viz useEffect), takže přežijí zavření prohlížeče.
 *
 * Všechny "akce" mění stav neměnně (immutably) — nikdy needitujeme původní
 * objekt, ale vytvoříme nový. To je v Reactu klíčové, aby si všiml změny.
 */

interface AppStateValue {
  data: AppData

  /* Nastavení */
  updateSettings: (patch: Partial<Settings>) => void

  /* Splity */
  addSplit: (split: Split) => void
  updateSplit: (split: Split) => void
  deleteSplit: (id: string) => void
  duplicateSplit: (id: string) => void

  /* Uložené tréninky */
  addSession: (session: WorkoutSession) => void
  updateSession: (session: WorkoutSession) => void
  deleteSession: (id: string) => void

  /* Vlastní cviky */
  addCustomExercise: (exercise: Exercise) => void
  updateCustomExercise: (exercise: Exercise) => void
  deleteCustomExercise: (id: string) => void

  /* Záloha / obnova / reset (využije Fáze 6) */
  replaceAllData: (data: AppData) => void
  resetAllData: () => void
}

const AppStateContext = createContext<AppStateValue | null>(null)

export function AppStateProvider({ children }: { children: ReactNode }) {
  // Stav načteme z localStorage jen jednou — funkce v useState se zavolá
  // pouze při prvním renderu (tzv. "líná" inicializace).
  const [data, setData] = useState<AppData>(() => loadData())

  // Kdykoli se `data` změní, uložíme je. To je celé naše "ukládání".
  useEffect(() => {
    saveData(data)
  }, [data])

  // Objekt s akcemi vytvoříme jen když se změní `data` (ne při každém renderu).
  const value = useMemo<AppStateValue>(
    () => ({
      data,

      updateSettings: (patch) =>
        setData((d) => ({ ...d, settings: { ...d.settings, ...patch } })),

      addSplit: (split) => setData((d) => ({ ...d, splits: [...d.splits, split] })),
      updateSplit: (split) =>
        setData((d) => ({
          ...d,
          splits: d.splits.map((s) => (s.id === split.id ? split : s)),
        })),
      deleteSplit: (id) =>
        setData((d) => ({ ...d, splits: d.splits.filter((s) => s.id !== id) })),
      duplicateSplit: (id) =>
        setData((d) => {
          const original = d.splits.find((s) => s.id === id)
          if (!original) return d
          const copy: Split = {
            ...original,
            id: createId(),
            name: `${original.name} (kopie)`,
          }
          return { ...d, splits: [...d.splits, copy] }
        }),

      addSession: (session) =>
        setData((d) => ({ ...d, sessions: [...d.sessions, session] })),
      updateSession: (session) =>
        setData((d) => ({
          ...d,
          sessions: d.sessions.map((s) => (s.id === session.id ? session : s)),
        })),
      deleteSession: (id) =>
        setData((d) => ({ ...d, sessions: d.sessions.filter((s) => s.id !== id) })),

      addCustomExercise: (exercise) =>
        setData((d) => ({ ...d, customExercises: [...d.customExercises, exercise] })),
      updateCustomExercise: (exercise) =>
        setData((d) => ({
          ...d,
          customExercises: d.customExercises.map((e) =>
            e.id === exercise.id ? exercise : e,
          ),
        })),
      deleteCustomExercise: (id) =>
        setData((d) => ({
          ...d,
          customExercises: d.customExercises.filter((e) => e.id !== id),
        })),

      replaceAllData: (next) => setData(next),
      resetAllData: () => setData(emptyData()),
    }),
    [data],
  )

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
}

/** Hook pro přístup ke globálnímu stavu. Musí být uvnitř <AppStateProvider>. */
export function useAppState(): AppStateValue {
  const ctx = useContext(AppStateContext)
  if (!ctx) {
    throw new Error('useAppState() musí být použit uvnitř <AppStateProvider>.')
  }
  return ctx
}

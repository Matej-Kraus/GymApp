import { useState, useMemo } from 'react'
import type { Category, Exercise, MuscleGroup } from '@/core'
import { cn } from '@/components/ui'
import { ExerciseImage } from '@/components/ExerciseImage'

const CATEGORIES: Array<{ value: Category | 'All'; label: string }> = [
  { value: 'All', label: 'Vše' },
  { value: 'Push', label: 'Push' },
  { value: 'Pull', label: 'Pull' },
  { value: 'Legs', label: 'Legs' },
  { value: 'Core', label: 'Core' },
]

const MUSCLE_CZ: Record<MuscleGroup, string> = {
  Chest: 'Hrudník',
  Back: 'Záda',
  Legs: 'Nohy',
  Shoulders: 'Ramena',
  Arms: 'Paže',
  Core: 'Střed',
}

interface Props {
  exercises: Exercise[]
  /** Již přidané ID cviků (zobrazíme jako označené). */
  selectedIds: string[]
  onToggle: (exercise: Exercise) => void
  onClose: () => void
}

export function ExercisePicker({ exercises, selectedIds, onToggle, onClose }: Props) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<Category | 'All'>('All')

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return exercises.filter((e) => {
      if (category !== 'All' && e.category !== category) return false
      if (q && !e.name.toLowerCase().includes(q)) return false
      return true
    })
  }, [exercises, search, category])

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-bg">
      {/* Záhlaví */}
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <button onClick={onClose} className="text-muted hover:text-fg text-sm font-medium">
          ← Zpět
        </button>
        <h2 className="flex-1 text-base font-semibold">Přidat cviky</h2>
        <span className="text-xs text-muted">{selectedIds.length} vybráno</span>
      </div>

      {/* Vyhledávání */}
      <div className="px-4 py-3 space-y-2">
        <input
          type="search"
          placeholder="Hledat cvik…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-11 w-full rounded-btn bg-surface-2 px-4 text-sm text-fg placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent"
        />
        {/* Filtr kategorií */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map(({ value, label }) => (
            <button
              key={value}
              onClick={() => setCategory(value)}
              className={cn(
                'shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition',
                category === value ? 'bg-accent text-accent-fg' : 'bg-surface-2 text-muted',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Seznam */}
      <div className="flex-1 overflow-y-auto px-4 space-y-1.5 pb-6">
        {filtered.length === 0 && (
          <p className="text-center text-sm text-muted py-8">Žádný cvik nenalezen.</p>
        )}
        {filtered.map((exercise) => {
          const selected = selectedIds.includes(exercise.id)
          return (
            <button
              key={exercise.id}
              onClick={() => onToggle(exercise)}
              className={cn(
                'flex w-full items-center gap-3 rounded-card border p-3 text-left transition',
                selected ? 'border-accent bg-accent/10' : 'border-border bg-surface hover:border-white/20',
              )}
            >
              <ExerciseImage exercise={exercise} className="h-12 w-12 shrink-0 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-sm leading-tight truncate">{exercise.name}</div>
                <div className="text-xs text-muted mt-0.5">
                  {MUSCLE_CZ[exercise.muscleGroup]} · {exercise.equipment}
                  {exercise.isCustom && ' · vlastní'}
                </div>
              </div>
              {selected && (
                <span className="shrink-0 text-accent text-lg">✓</span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

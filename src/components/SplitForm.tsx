import { useState } from 'react'
import type { Exercise, Split } from '@/core'
import { createId, allExercises } from '@/core'
import { Button, Card } from '@/components/ui'
import { ExercisePicker } from '@/components/ExercisePicker'
import { ExerciseImage } from '@/components/ExerciseImage'
import { useAppState } from '@/state/AppStateContext'

const MUSCLE_CZ: Record<Exercise['muscleGroup'], string> = {
  Chest: 'Hrudník', Back: 'Záda', Legs: 'Nohy',
  Shoulders: 'Ramena', Arms: 'Paže', Core: 'Střed',
}

interface Props {
  initial?: Split
  onSave: (split: Split) => void
  onCancel: () => void
}

/** Formulář pro vytvoření / editaci splitu. */
export function SplitForm({ initial, onSave, onCancel }: Props) {
  const { data } = useAppState()
  const exercises = allExercises(data.customExercises)

  const [name, setName] = useState(initial?.name ?? '')
  const [ids, setIds] = useState<string[]>(initial?.exerciseIds ?? [])
  const [pickerOpen, setPickerOpen] = useState(false)
  const [error, setError] = useState('')

  function toggleExercise(ex: Exercise) {
    setIds((prev) =>
      prev.includes(ex.id) ? prev.filter((id) => id !== ex.id) : [...prev, ex.id],
    )
  }

  function moveUp(index: number) {
    if (index === 0) return
    const next = [...ids]
    ;[next[index - 1], next[index]] = [next[index], next[index - 1]]
    setIds(next)
  }

  function moveDown(index: number) {
    if (index === ids.length - 1) return
    const next = [...ids]
    ;[next[index], next[index + 1]] = [next[index + 1], next[index]]
    setIds(next)
  }

  function removeExercise(id: string) {
    setIds((prev) => prev.filter((x) => x !== id))
  }

  function handleSave() {
    if (!name.trim()) { setError('Zadej název splitu.'); return }
    if (ids.length === 0) { setError('Přidej aspoň jeden cvik.'); return }
    onSave({ id: initial?.id ?? createId(), name: name.trim(), exerciseIds: ids })
  }

  return (
    <>
      <div className="space-y-4">
        {/* Název */}
        <div>
          <label className="text-xs font-semibold text-muted">Název splitu</label>
          <input
            type="text"
            placeholder="např. Push, Legs, Upper A…"
            value={name}
            onChange={(e) => { setName(e.target.value); setError('') }}
            className="mt-1 h-12 w-full rounded-btn bg-surface-2 px-4 text-base text-fg placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>

        {/* Pořadí cviků */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-muted">Cviky ({ids.length})</span>
            <button
              onClick={() => setPickerOpen(true)}
              className="text-accent text-xs font-semibold flex items-center gap-1"
            >
              + Přidat cvik
            </button>
          </div>
          {ids.length === 0 && (
            <Card className="py-6 text-center text-sm text-muted border-dashed">
              Zatím žádné cviky. Klikni „+ Přidat cvik".
            </Card>
          )}
          <ul className="space-y-1.5">
            {ids.map((id, i) => {
              const ex = exercises.find((e) => e.id === id)
              if (!ex) return null
              return (
                <li key={id} className="flex items-center gap-2 rounded-card border border-border bg-surface p-2">
                  <ExerciseImage exercise={ex} className="h-10 w-10 shrink-0 rounded-md object-cover" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold truncate">{ex.name}</div>
                    <div className="text-xs text-muted">{MUSCLE_CZ[ex.muscleGroup]}</div>
                  </div>
                  {/* Pořadí — šipky (mobilní friendly, žádný drag & drop) */}
                  <div className="flex gap-0.5">
                    <button
                      onClick={() => moveUp(i)}
                      disabled={i === 0}
                      className="size-8 rounded-md text-muted hover:text-fg disabled:opacity-20 text-sm"
                    >↑</button>
                    <button
                      onClick={() => moveDown(i)}
                      disabled={i === ids.length - 1}
                      className="size-8 rounded-md text-muted hover:text-fg disabled:opacity-20 text-sm"
                    >↓</button>
                    <button
                      onClick={() => removeExercise(id)}
                      className="size-8 rounded-md text-danger/70 hover:text-danger text-sm"
                    >✕</button>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>

        {error && <p className="text-sm text-danger">{error}</p>}

        <div className="flex gap-3 pt-2">
          <Button variant="secondary" className="flex-1" onClick={onCancel}>Zrušit</Button>
          <Button className="flex-1" onClick={handleSave}>Uložit split</Button>
        </div>
      </div>

      {pickerOpen && (
        <ExercisePicker
          exercises={exercises}
          selectedIds={ids}
          onToggle={toggleExercise}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </>
  )
}

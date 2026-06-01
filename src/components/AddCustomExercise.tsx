import { useState } from 'react'
import type { Category, Equipment, Exercise, MuscleGroup } from '@/core'
import { createId } from '@/core'
import { useAppState } from '@/state/AppStateContext'
import { Button, Card, PageHeader } from '@/components/ui'

interface Props { onBack: () => void }

const MUSCLES: MuscleGroup[] = ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core']
const CATEGORIES: Category[] = ['Push', 'Pull', 'Legs', 'Core']
const EQUIPMENTS: Equipment[] = ['Barbell', 'Dumbbell', 'Machine', 'Bodyweight', 'Cable', 'Other']

const CZ: Record<MuscleGroup, string> = {
  Chest: 'Hrudník', Back: 'Záda', Legs: 'Nohy', Shoulders: 'Ramena', Arms: 'Paže', Core: 'Střed',
}

export function AddCustomExercise({ onBack }: Props) {
  const { addCustomExercise } = useAppState()
  const [name, setName] = useState('')
  const [muscle, setMuscle] = useState<MuscleGroup>('Chest')
  const [category, setCategory] = useState<Category>('Push')
  const [equipment, setEquipment] = useState<Equipment>('Barbell')
  const [isBodyweight, setIsBodyweight] = useState(false)
  const [error, setError] = useState('')

  function handleSave() {
    if (!name.trim()) { setError('Zadej název cviku.'); return }
    const exercise: Exercise = {
      id: createId(),
      name: name.trim(),
      muscleGroup: muscle,
      category,
      equipment,
      isBodyweight: isBodyweight || equipment === 'Bodyweight',
      imageUrl: null,
      isCustom: true,
      defaultRepRange: [5, 9],
      defaultSets: 3,
    }
    addCustomExercise(exercise)
    onBack()
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Vlastní cvik" />
      <Card className="space-y-4">
        <div>
          <label className="text-xs font-semibold text-muted">Název</label>
          <input
            value={name}
            onChange={(e) => { setName(e.target.value); setError('') }}
            placeholder="např. Paused Bench Press"
            className="mt-1 h-12 w-full rounded-btn bg-surface-2 px-4 text-base text-fg placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-muted">Svalová skupina</label>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {MUSCLES.map((m) => (
              <button key={m} onClick={() => setMuscle(m)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${muscle === m ? 'bg-accent text-accent-fg' : 'bg-surface-2 text-muted'}`}
              >{CZ[m]}</button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-muted">Kategorie</label>
          <div className="mt-1 flex gap-1.5">
            {CATEGORIES.map((c) => (
              <button key={c} onClick={() => setCategory(c)}
                className={`flex-1 rounded-btn py-2 text-xs font-semibold transition ${category === c ? 'bg-accent text-accent-fg' : 'bg-surface-2 text-muted'}`}
              >{c}</button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-muted">Vybavení</label>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {EQUIPMENTS.map((eq) => (
              <button key={eq} onClick={() => setEquipment(eq)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${equipment === eq ? 'bg-accent text-accent-fg' : 'bg-surface-2 text-muted'}`}
              >{eq}</button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-3 cursor-pointer">
          <div
            onClick={() => setIsBodyweight((v) => !v)}
            className={`h-6 w-11 rounded-full transition-colors ${isBodyweight ? 'bg-accent' : 'bg-surface-2'} relative`}
          >
            <div className={`absolute top-0.5 size-5 rounded-full bg-white transition-transform ${isBodyweight ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </div>
          <span className="text-sm">Cvik s vlastní váhou (váha = přidané závaží)</span>
        </label>

        {error && <p className="text-sm text-danger">{error}</p>}

        <div className="flex gap-3 pt-1">
          <Button variant="secondary" className="flex-1" onClick={onBack}>Zrušit</Button>
          <Button className="flex-1" onClick={handleSave}>Přidat cvik</Button>
        </div>
      </Card>
    </div>
  )
}

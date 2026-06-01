import { useState } from 'react'
import type { Exercise } from '@/core'

const FALLBACK_ICONS: Record<Exercise['muscleGroup'], string> = {
  Chest: '🫁',
  Back: '🦴',
  Legs: '🦵',
  Shoulders: '💪',
  Arms: '💪',
  Core: '⚡',
}

interface Props {
  exercise: Exercise
  className?: string
}

/** Obrázek cviku s fallbackem na ikonu svalové skupiny. */
export function ExerciseImage({ exercise, className = 'h-14 w-14 rounded-lg object-cover' }: Props) {
  const [error, setError] = useState(false)

  if (!exercise.imageUrl || error) {
    return (
      <div className={`${className} flex items-center justify-center bg-surface-2 text-2xl`}>
        {FALLBACK_ICONS[exercise.muscleGroup]}
      </div>
    )
  }

  return (
    <img
      src={exercise.imageUrl}
      alt={exercise.name}
      className={className}
      loading="lazy"
      onError={() => setError(true)}
    />
  )
}

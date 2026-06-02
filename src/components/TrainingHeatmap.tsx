import { useMemo } from 'react'
import type { WorkoutSession } from '@/core'
import { cn } from '@/components/ui'

interface Props {
  sessions: WorkoutSession[]
}

export function TrainingHeatmap({ sessions }: Props) {
  const counts = useMemo(() => {
    const map = new Map<string, number>()
    sessions.forEach((s) => {
      const day = s.date.slice(0, 10)
      map.set(day, (map.get(day) ?? 0) + 1)
    })
    return map
  }, [sessions])

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const startDate = new Date(today)
  startDate.setDate(today.getDate() - 364)
  const dow = startDate.getDay()
  startDate.setDate(startDate.getDate() - (dow === 0 ? 6 : dow - 1))

  const days: (Date | null)[] = []
  const d = new Date(startDate)
  while (d <= today) {
    days.push(new Date(d))
    d.setDate(d.getDate() + 1)
  }
  while (days.length % 7 !== 0) days.push(null)

  const weeks: (Date | null)[][] = []
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7))
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Aktivita</h2>
        <span className="text-xs text-muted">{sessions.length} tréninků</span>
      </div>
      <div className="flex gap-0.5 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-0.5">
            {week.map((day, di) => {
              if (!day) return <div key={di} className="w-3 h-3" />
              const key = day.toISOString().slice(0, 10)
              const count = counts.get(key) ?? 0
              const isToday = key === today.toISOString().slice(0, 10)
              return (
                <div
                  key={di}
                  title={`${key}${count > 0 ? `: ${count} trénink` : ''}`}
                  className={cn(
                    'w-3 h-3 rounded-sm transition-colors',
                    isToday ? 'ring-1 ring-accent' : '',
                    count === 0 ? 'bg-surface-2' :
                    count === 1 ? 'bg-accent/50' :
                    'bg-accent',
                  )}
                />
              )
            })}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-end gap-1.5 text-[9px] text-muted">
        <div className="w-2.5 h-2.5 rounded-sm bg-surface-2" /><span>0</span>
        <div className="w-2.5 h-2.5 rounded-sm bg-accent/50 ml-1" /><span>1</span>
        <div className="w-2.5 h-2.5 rounded-sm bg-accent ml-1" /><span>2+</span>
      </div>
    </div>
  )
}

import { useAppState } from '@/state/AppStateContext'
import { Button, Card, EmptyState, PageHeader } from '@/components/ui'
import { DumbbellIcon, PlusIcon } from '@/components/icons'

/**
 * Obrazovka Splity (placeholder pro Fázi 1).
 * Plné CRUD + knihovna cviků + šablony PPL/Upper-Lower/A-B-C přijde ve Fázi 2.
 */
export function Splits() {
  const { data } = useAppState()
  const { splits } = data

  return (
    <div className="space-y-6">
      <PageHeader
        title="Splity"
        subtitle="Tréninkové plány"
        action={
          <Button size="sm" disabled>
            <PlusIcon className="size-5" /> Nový
          </Button>
        }
      />

      {splits.length === 0 ? (
        <EmptyState
          icon={<DumbbellIcon className="size-7" />}
          title="Zatím žádné splity"
          description="Vytváření splitů, knihovnu 800+ cviků a šablony (PPL, Upper/Lower, A/B/C) doplníme v další fázi."
        />
      ) : (
        <ul className="space-y-2">
          {splits.map((split) => (
            <Card key={split.id} className="flex items-center justify-between">
              <span className="font-semibold">{split.name}</span>
              <span className="text-xs text-muted">{split.exerciseIds.length} cviků</span>
            </Card>
          ))}
        </ul>
      )}
    </div>
  )
}

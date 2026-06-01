import { EmptyState, PageHeader } from '@/components/ui'
import { ChartIcon } from '@/components/icons'

/**
 * Obrazovka Progres (placeholder pro Fázi 1).
 * Grafy vývoje per cvik (max váha / 1RM / objem) a seznam PR přijdou ve Fázi 5.
 */
export function Progress() {
  return (
    <div className="space-y-6">
      <PageHeader title="Progres" subtitle="Grafy a rekordy" />

      <EmptyState
        icon={<ChartIcon className="size-7" />}
        title="Zatím není co zobrazit"
        description="Grafy vývoje síly a seznam osobních rekordů (PR) přidáme ve Fázi 5."
      />
    </div>
  )
}

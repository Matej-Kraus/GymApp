import { useAppState } from '@/state/AppStateContext'
import { EmptyState, PageHeader } from '@/components/ui'
import { CalendarIcon } from '@/components/icons'

/**
 * Obrazovka Historie (placeholder pro Fázi 1).
 * Kalendář s označenými dny, detail tréninku a „Zopakovat trénink" přijdou ve Fázi 4.
 */
export function History() {
  const { data } = useAppState()

  return (
    <div className="space-y-6">
      <PageHeader title="Historie" subtitle="Odtrénované tréninky" />

      <EmptyState
        icon={<CalendarIcon className="size-7" />}
        title={data.sessions.length === 0 ? 'Zatím žádné tréninky' : `${data.sessions.length} tréninků`}
        description="Kalendář s označenými dny a detail tréninku přidáme ve Fázi 4."
      />
    </div>
  )
}

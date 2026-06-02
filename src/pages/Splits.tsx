import { useState } from 'react'
import type { Split } from '@/core'
import { createId, SPLIT_TEMPLATES, findExercise } from '@/core'
import { useAppState } from '@/state/AppStateContext'
import { Button, Card, EmptyState, PageHeader, cn } from '@/components/ui'
import { DumbbellIcon, PlusIcon, ChevronRightIcon } from '@/components/icons'
import { SplitForm } from '@/components/SplitForm'
import { AddCustomExercise } from '@/components/AddCustomExercise'

type View = 'list' | 'new' | { edit: Split } | 'custom'

export function Splits() {
  const { data, addSplit, updateSplit, deleteSplit, duplicateSplit } = useAppState()
  const { splits } = data
  const [view, setView] = useState<View>('list')
  const [templateMenuOpen, setTemplateMenuOpen] = useState(false)

  function applyTemplate(tpl: (typeof SPLIT_TEMPLATES)[number]) {
    tpl.splits.forEach((s) => {
      addSplit({
        id: createId(),
        name: s.name,
        exerciseIds: s.exerciseIds,
        groupId: tpl.groupId,
        groupName: tpl.name,
      })
    })
    setTemplateMenuOpen(false)
  }

  function handleDelete(id: string) {
    if (confirm('Smazat tento split?')) deleteSplit(id)
  }

  if (view === 'new') {
    return (
      <div className="space-y-6">
        <PageHeader title="Nový split" />
        <SplitForm
          onSave={(s) => { addSplit(s); setView('list') }}
          onCancel={() => setView('list')}
        />
      </div>
    )
  }

  if (typeof view === 'object' && 'edit' in view) {
    return (
      <div className="space-y-6">
        <PageHeader title="Upravit split" />
        <SplitForm
          initial={view.edit}
          onSave={(s) => { updateSplit(s); setView('list') }}
          onCancel={() => setView('list')}
        />
      </div>
    )
  }

  if (view === 'custom') {
    return <AddCustomExercise onBack={() => setView('list')} />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Splity"
        subtitle="Tréninkové plány"
        action={
          <Button size="sm" onClick={() => setView('new')}>
            <PlusIcon className="size-4" /> Nový
          </Button>
        }
      />

      {splits.length === 0 ? (
        <EmptyState
          icon={<DumbbellIcon className="size-7" />}
          title="Zatím žádné splity"
          description="Vytvoř si vlastní split nebo vyber šablonu PPL / Upper-Lower / Full Body."
          action={
            <div className="flex gap-3">
              <Button onClick={() => setView('new')}>
                <PlusIcon className="size-4" /> Vytvořit split
              </Button>
            </div>
          }
        />
      ) : (
        <ul className="space-y-2">
          {splits.map((split) => {
            const exerciseCount = split.exerciseIds.length
            const preview = split.exerciseIds
              .slice(0, 3)
              .map((id) => findExercise(id, data.customExercises)?.name ?? '?')
              .join(', ')
            return (
              <Card key={split.id} className="space-y-2">
                <div className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="font-display text-lg font-bold">{split.name}</div>
                    <div className="text-xs text-muted truncate">
                      {exerciseCount} cviků · {preview}{exerciseCount > 3 ? '…' : ''}
                    </div>
                  </div>
                  <ChevronRightIcon className="size-4 text-muted shrink-0" />
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setView({ edit: split })}
                    className="text-xs text-muted hover:text-fg border border-border rounded-md px-3 py-1.5"
                  >Upravit</button>
                  <button
                    onClick={() => duplicateSplit(split.id)}
                    className="text-xs text-muted hover:text-fg border border-border rounded-md px-3 py-1.5"
                  >Duplikovat</button>
                  <button
                    onClick={() => handleDelete(split.id)}
                    className="text-xs text-danger/70 hover:text-danger border border-danger/30 rounded-md px-3 py-1.5"
                  >Smazat</button>
                </div>
              </Card>
            )
          })}
        </ul>
      )}

      {/* Šablony */}
      <section className="space-y-2">
        <button
          onClick={() => setTemplateMenuOpen((o) => !o)}
          className="flex w-full items-center justify-between rounded-card border border-border bg-surface px-4 py-3 text-sm font-semibold"
        >
          <span>Šablony (PPL, Upper-Lower, Full Body)</span>
          <span className={cn('text-muted transition-transform', templateMenuOpen && 'rotate-180')}>▾</span>
        </button>
        {templateMenuOpen && (
          <div className="space-y-2">
            {SPLIT_TEMPLATES.map((tpl) => (
              <Card key={tpl.name} className="space-y-2">
                <div className="font-semibold text-sm">{tpl.name}</div>
                <div className="text-xs text-muted">
                  {tpl.splits.map((s) => `${s.name} (${s.exerciseIds.length} cviků)`).join(' · ')}
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => applyTemplate(tpl)}
                  className="w-full"
                >
                  Přidat šablonu
                </Button>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Vlastní cviky */}
      <section>
        <button
          onClick={() => setView('custom')}
          className="flex w-full items-center gap-3 rounded-card border border-dashed border-border px-4 py-3 text-sm text-muted hover:text-fg"
        >
          <PlusIcon className="size-4" />
          Přidat vlastní cvik
        </button>
      </section>

      {/* Přehled cviků */}
      {data.customExercises.length > 0 && (
        <section className="space-y-1">
          <h2 className="text-xs font-semibold text-muted uppercase tracking-wide">Vlastní cviky</h2>
          {data.customExercises.map((e) => (
            <div key={e.id} className="flex items-center gap-2 rounded-card border border-border bg-surface px-3 py-2">
              <span className="text-sm font-semibold flex-1">{e.name}</span>
              <span className="text-xs text-muted">{e.muscleGroup}</span>
            </div>
          ))}
        </section>
      )}
    </div>
  )
}

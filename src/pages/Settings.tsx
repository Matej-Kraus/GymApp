import { useAppState } from '@/state/AppStateContext'
import { Button, Card, PageHeader, cn } from '@/components/ui'
import type { Unit } from '@/types'

const UNIT_OPTIONS: Unit[] = ['kg', 'lb']
const PLATE_OPTIONS = [1.25, 2.5, 5]

/**
 * Nastavení. Ve Fázi 1 už funguje volba jednotek a nejmenšího kotouče
 * (změny se hned ukládají do localStorage). Export/import a AI klíč přidáme později.
 */
export function Settings() {
  const { data, updateSettings, resetAllData } = useAppState()
  const { unit, smallestPlateKg } = data.settings

  function handleReset() {
    const ok = window.confirm(
      'Opravdu smazat VŠECHNA data (splity, tréninky, nastavení)? Tohle nejde vrátit.',
    )
    if (ok) resetAllData()
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Nastavení" />

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-muted">Jednotky</h2>
        <Card>
          <Segmented
            options={UNIT_OPTIONS.map((u) => ({ value: u, label: u.toUpperCase() }))}
            value={unit}
            onChange={(v) => updateSettings({ unit: v as Unit })}
          />
          <p className="mt-2 text-xs text-muted">
            Interně počítáme vždy v kg, lb se jen zobrazuje.
          </p>
        </Card>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-muted">Nejmenší kotouč</h2>
        <Card>
          <Segmented
            options={PLATE_OPTIONS.map((p) => ({ value: String(p), label: `${p} kg` }))}
            value={String(smallestPlateKg)}
            onChange={(v) => updateSettings({ smallestPlateKg: Number(v) })}
          />
          <p className="mt-2 text-xs text-muted">
            Na násobky tohoto kotouče zaokrouhlujeme návrhy vah u progresivního přetížení.
          </p>
        </Card>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-muted">Data</h2>
        <Card>
          <p className="text-sm text-muted">
            Záloha (export/import do JSON) a AI kouč přijdou v dalších fázích (6 a 7).
          </p>
        </Card>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-danger">Nebezpečná zóna</h2>
        <Button variant="danger" className="w-full" onClick={handleReset}>
          Smazat všechna data
        </Button>
      </section>
    </div>
  )
}

/** Malý přepínač mezi několika možnostmi (segmented control). */
function Segmented({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="flex gap-1 rounded-btn bg-surface-2 p-1">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={cn(
            'h-10 flex-1 rounded-[0.55rem] text-sm font-semibold transition',
            value === opt.value ? 'bg-accent text-accent-fg' : 'text-muted hover:text-fg',
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

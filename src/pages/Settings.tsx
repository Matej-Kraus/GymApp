import { useRef, useState } from 'react'
import { useAppState } from '@/state/AppStateContext'
import { Button, Card, PageHeader, cn } from '@/components/ui'
import { DATA_VERSION, deserialize } from '@/core'
import type { Unit } from '@/core'

const UNIT_OPTIONS: Unit[] = ['kg', 'lb']
const PLATE_OPTIONS = [1.25, 2.5, 5]

export function Settings() {
  const { data, updateSettings, resetAllData, replaceAllData, loadSampleData, deleteSampleData } = useAppState()
  const { unit, smallestPlateKg } = data.settings
  const fileRef = useRef<HTMLInputElement>(null)
  const [importStatus, setImportStatus] = useState<'ok' | 'err' | null>(null)
  const hasSampleData = data.sessions.some((s) => s.isSample) || data.splits.some((s) => s.isSample)

  // ── Export ─────────────────────────────────────────────────────────────
  function handleExport() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `workout-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  // ── Import ─────────────────────────────────────────────────────────────
  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const parsed = deserialize(ev.target?.result as string)
        if (parsed.version !== DATA_VERSION && parsed.sessions.length === 0 && parsed.splits.length === 0) {
          throw new Error('Prázdná nebo neplatná záloha.')
        }
        if (!confirm(`Obnovit ze zálohy? Přijdeš o ${data.sessions.length} uložených tréninků a ${data.splits.length} splitů.`)) return
        replaceAllData(parsed)
        setImportStatus('ok')
      } catch {
        setImportStatus('err')
      }
    }
    reader.readAsText(file)
    // Reset input, aby šlo importovat stejný soubor znovu
    e.target.value = ''
  }

  function handleReset() {
    if (confirm('Opravdu smazat VŠECHNA data? Tohle nejde vrátit.')) resetAllData()
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Nastavení" />

      <section className="space-y-2">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Jednotky</h2>
        <Card>
          <Segmented
            options={UNIT_OPTIONS.map((u) => ({ value: u, label: u.toUpperCase() }))}
            value={unit}
            onChange={(v) => updateSettings({ unit: v as Unit })}
          />
          <p className="mt-2 text-xs text-muted">Interně počítáme vždy v kg, lb je jen zobrazení.</p>
        </Card>
      </section>

      <section className="space-y-2">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Nejmenší kotouč</h2>
        <Card>
          <Segmented
            options={PLATE_OPTIONS.map((p) => ({ value: String(p), label: `${p} kg` }))}
            value={String(smallestPlateKg)}
            onChange={(v) => updateSettings({ smallestPlateKg: Number(v) })}
          />
          <p className="mt-2 text-xs text-muted">Na násobky zaokrouhlujeme návrhy váhy při progresivním přetížení.</p>
        </Card>
      </section>

      <section className="space-y-2">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Data & záloha</h2>
        <Card className="space-y-3">
          <div className="text-xs text-muted">
            {data.sessions.length} tréninků · {data.splits.length} splitů · {data.customExercises.length} vlastních cviků
          </div>
          <Button variant="secondary" className="w-full" onClick={handleExport}>
            Exportovat zálohu (JSON)
          </Button>
          <div>
            <Button variant="secondary" className="w-full" onClick={() => fileRef.current?.click()}>
              Importovat ze zálohy
            </Button>
            <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
            {importStatus === 'ok' && <p className="mt-1.5 text-xs text-accent">Záloha úspěšně obnovena.</p>}
            {importStatus === 'err' && <p className="mt-1.5 text-xs text-danger">Nepodařilo se načíst soubor — zkontroluj formát.</p>}
          </div>
        </Card>
      </section>

      <section className="space-y-2">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">O aplikaci</h2>
        <Card>
          <p className="text-xs text-muted">Workout Tracker · 100 % offline · data v prohlížeči · žádné účty, žádné reklamy.</p>
          <p className="mt-1 text-xs text-muted">Verze dat: {data.version}</p>
        </Card>
      </section>

      <section className="space-y-2">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Ukázková data</h2>
        <Card className="space-y-3">
          <p className="text-xs text-muted">
            Načti 2 ukázkové tréninky (Push + Pull) s vyplněnými sériemi — pro rychlé otestování aplikace.
          </p>
          {!hasSampleData ? (
            <Button variant="secondary" size="sm" className="w-full" onClick={loadSampleData}>
              Načíst ukázková data
            </Button>
          ) : (
            <Button
              variant="danger"
              size="sm"
              className="w-full"
              onClick={() => {
                if (confirm('Smazat ukázková data? Vlastní tréninky zůstanou.')) deleteSampleData()
              }}
            >
              Smazat ukázková data
            </Button>
          )}
        </Card>
      </section>

      <section className="space-y-2">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-danger">Nebezpečná zóna</h2>
        <Button variant="danger" className="w-full" onClick={handleReset}>Smazat všechna data</Button>
      </section>
    </div>
  )
}

function Segmented({ options, value, onChange }: {
  options: { value: string; label: string }[]
  value: string
  onChange: (v: string) => void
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
        >{opt.label}</button>
      ))}
    </div>
  )
}

import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { clock, duration, plain, temp } from '../lib/format'
import { hourly, type CrateKpis } from '../lib/kpi'
import type { CrateId, Reading, Settings } from '../lib/types'
import { useChartColors } from './CompareChart'

const VIEWS = {
  compliance: { label: 'Conformité', title: 'Part du temps mesuré dans la plage cible, heure par heure', unit: ' %', d: 0 },
  outMin: { label: 'Hors seuil', title: 'Minutes passées hors de la plage cible, heure par heure', unit: ' min', d: 0 },
  rate: { label: 'Réchauffement', title: 'Vitesse de réchauffement pour chaque heure', unit: ' °C/h', d: 1 },
  availability: { label: 'Données reçues', title: 'Mesures reçues sur mesures attendues, heure par heure', unit: ' %', d: 0 },
} as const
type View = keyof typeof VIEWS | 'excursions'

export function Analyses({ split, kpis, crates, from, to, settings }: { split: Record<CrateId, Reading[]>; kpis: Record<CrateId, CrateKpis>; crates: CrateId[]; from: number; to: number; settings: Settings }) {
  const [view, setView] = useState<View>('compliance')
  const c = useChartColors()
  const rows = useMemo(() => {
    const h = { A: hourly(split.A, from, to, settings), B: hourly(split.B, from, to, settings) }
    if (view === 'excursions') return []
    return h.A.map((a, i) => ({ t: a.t, A: a[view], B: h.B[i]?.[view] ?? null }))
  }, [split, from, to, settings, view])
  const span = to - from
  return (
    <div>
      <div role="group" aria-label="Choisir une analyse" className="flex flex-wrap gap-2">
        {([...Object.entries(VIEWS).map(([k, v]) => [k, v.label]), ['excursions', 'Excursions']] as [View, string][]).map(([k, l]) => <button key={k} aria-pressed={view === k} className={`btn ${view === k ? 'btn-main' : 'btn-line'}`} onClick={() => setView(k)}>{l}</button>)}
      </div>
      {view === 'excursions' ? (
        <div className="mt-6 space-y-6">
          {crates.map((id) => {
            const ex = kpis[id].excursions
            return (
              <div key={id}>
                <h4 className="font-bold">Caisse {id}</h4>
                <div className="relative mt-2 h-8 bg-tint" aria-hidden>{ex?.map((e) => <span key={e.start} className="absolute inset-y-0 bg-crit" style={{ left: `${((e.start - from) / span) * 100}%`, width: `max(3px, ${(((e.end ?? to) - e.start) / span) * 100}%)` }} />)}</div>
                <div className="mt-1 flex justify-between text-sm text-soft" aria-hidden><span>{clock(from)}</span><span>{clock(to)}</span></div>
                {ex?.length ? <ul className="mt-2 space-y-1">{ex.map((e) => <li key={e.start}>De {clock(e.start)} à {e.end ? clock(e.end) : 'maintenant'} : {duration(e.outMs)} mesurées hors plage, extrême {temp(e.peak)}</li>)}</ul> : <p className="mt-2 text-soft">{ex ? 'Aucune excursion sur cette période.' : 'Aucune mesure sur cette période.'}</p>}
              </div>
            )
          })}
        </div>
      ) : rows.length ? (
        <>
          <p className="mt-5 font-semibold">{VIEWS[view].title}</p>
          <div className="mt-3 h-64" role="img" aria-label={rows.map((r) => `${clock(r.t)} : ${crates.map((id) => `caisse ${id} ${r[id] === null ? 'non disponible' : plain(r[id]!, VIEWS[view].d) + VIEWS[view].unit}`).join(', ')}`).join('. ')}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ top: 8, right: 0, left: -14, bottom: 0 }} barGap={2} accessibilityLayer={false}>
                <CartesianGrid stroke={c.grid} vertical={false} />
                <XAxis dataKey="t" tickFormatter={clock} stroke={c.text} tick={{ fill: c.text, fontSize: 12 }} />
                <YAxis stroke={c.text} tick={{ fill: c.text, fontSize: 12 }} domain={view === 'compliance' || view === 'availability' ? [0, 100] : view === 'outMin' ? [0, 60] : ['auto', 'auto']} />
                <ReferenceLine y={0} stroke={c.text} />
                <Tooltip cursor={{ fill: c.grid, opacity: 0.5 }} isAnimationActive={false} content={({ active, payload, label }) => active && payload?.length ? <div className="rounded-[5px] border border-line bg-panel px-3 py-2 text-sm shadow-lg"><b>À partir de {clock(Number(label))}</b>{payload.map((p) => <p key={String(p.dataKey)}>Caisse {String(p.dataKey)} : <b>{plain(p.value as number, VIEWS[view].d)}{VIEWS[view].unit}</b></p>)}</div> : null} />
                {crates.map((id) => <Bar key={id} dataKey={id} fill={c[id]} maxBarSize={34} isAnimationActive={false} />)}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 flex gap-5 text-sm font-semibold">{crates.map((id) => <span key={id} className="inline-flex items-center gap-2"><span className="size-3.5 border border-line" style={{ background: c[id] }} />Caisse {id}</span>)}</p>
        </>
      ) : <p className="mt-6 text-soft">Période trop courte pour une analyse par heure.</p>}
    </div>
  )
}

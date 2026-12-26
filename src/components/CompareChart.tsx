import { Download, FileSpreadsheet } from 'lucide-react'
import { useMemo, useRef } from 'react'
import { Brush, CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EVENTS } from '../content/fr'
import { downloadChart, downloadCsv } from '../lib/export'
import { clock, full, temp } from '../lib/format'
import { series } from '../lib/kpi'
import type { CrateId, LogEvent, Probe, Reading, Settings } from '../lib/types'
import { useDark } from './ui'

export function useChartColors(sea = false) {
  const dark = useDark() || sea
  return dark
    ? { A: '#22c7ea', B: '#ffffff', grid: '#ffffff26', text: sea ? '#e3f1f6' : '#a5c4d3', zone: '#5fdc8c', bg: '#0a2f43', event: '#a5c4d3', bar: '#22c7ea' }
    : { A: '#0092b8', B: '#082f49', grid: '#cbdce5', text: '#3f6076', zone: '#16a34a', bg: '#ffffff', event: '#3f6076', bar: '#0369a1' }
}

interface Props {
  split: Record<CrateId, Reading[]>; crates: CrateId[]; probe: Probe; from: number; to: number
  settings: Settings; events: LogEvent[]; height?: number | string; tools?: boolean; sea?: boolean; name: string
}

export function CompareChart({ split, crates, probe, from, to, settings: s, events, height = 380, tools = true, sea = false, name }: Props) {
  const c = useChartColors(sea)
  const box = useRef<HTMLDivElement>(null)
  // Une valeur brute par colonne de temps ; une colonne vide reste vide, donc la ligne s'interrompt.
  const data = useMemo(() => {
    const step = Math.max(40_000, Math.ceil((to - from) / 300 / 20_000) * 20_000)
    const n = Math.max(1, Math.ceil((to - from) / step))
    const rows: { t: number; A: number | null; B: number | null }[] = Array.from({ length: n }, (_, i) => ({ t: from + i * step, A: null, B: null }))
    for (const id of crates) for (const p of series(split[id], probe, from, to)) {
      const row = rows[Math.min(n - 1, Math.floor((p.t - from) / step))]
      row[id] = p.v
    }
    return rows
  }, [split, crates, probe, from, to])

  const values = data.flatMap((r) => [r.A, r.B]).filter((v): v is number => v !== null)
  const visible = events.filter((e) => e.t >= from && e.t <= to && e.crates.some((x) => crates.includes(x)))
  if (!values.length)
    return <p className="border border-dashed border-line px-5 py-12 text-center text-soft">{probe === 'fish' ? 'Aucune mesure au niveau du poisson : cette configuration n’a qu’une sonde par caisse.' : 'Aucune mesure sur cette période. Choisissez une période plus longue.'}</p>
  const top = Math.max(s.critical + 1, Math.ceil(Math.max(...values) + 0.5))
  const bottom = Math.min(-1, Math.floor(Math.min(...values) - 0.5))
  const tick = Math.max(1, Math.ceil((top - bottom) / 9))
  const last = (id: CrateId) => data.findLast((r) => r[id] !== null)?.[id] ?? null

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-semibold">
        {crates.map((id) => (
          <span key={id} className="inline-flex items-center gap-2">
            <svg width="30" height="8" aria-hidden><line x1="0" x2="30" y1="4" y2="4" stroke={c[id]} strokeWidth="3.5" strokeDasharray={id === 'B' ? '7 4' : undefined} /></svg>Caisse {id}
          </span>
        ))}
        <span className="inline-flex items-center gap-2"><span className="inline-block h-3.5 w-6" style={{ background: c.zone, opacity: 0.28 }} />Plage cible, {s.min} à {s.max} °C</span>
      </div>
      <div ref={box} style={{ height }} role="img" aria-label={`Courbes de température de ${clock(from)} à ${clock(to)}. ${crates.map((id) => `Caisse ${id} : ${temp(last(id))}`).join('. ')}.`}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 18, right: 12, bottom: 4, left: -14 }} accessibilityLayer={false}>
            <CartesianGrid stroke={c.grid} vertical={false} />
            <ReferenceArea y1={s.min} y2={s.max} fill={c.zone} fillOpacity={0.16} ifOverflow="hidden" />
            <ReferenceLine y={s.critical} stroke={sea ? '#ffc2bd' : '#dc2626'} strokeDasharray="3 4" ifOverflow="hidden" />
            {visible.map((e, i) => <ReferenceLine key={e.id} x={nearest(data, e.t)} stroke={c.event} strokeOpacity={0.55} label={{ value: String(i + 1), position: 'top', fill: c.text, fontSize: 12, fontWeight: 700 }} />)}
            <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={clock} minTickGap={48} stroke={c.text} tick={{ fill: c.text, fontSize: 12 }} />
            <YAxis domain={[bottom, top]} ticks={Array.from({ length: Math.floor((top - bottom) / tick) + 1 }, (_, i) => bottom + i * tick)} interval={0} unit="°" stroke={c.text} tick={{ fill: c.text, fontSize: 12 }} />
            <Tooltip isAnimationActive={false} content={({ active, payload, label }) => active && payload?.length ? (
              <div className="rounded-[5px] border border-line bg-panel px-3 py-2 text-sm text-ink shadow-lg">
                <p className="font-bold">{full(Number(label))}</p>
                {payload.map((p) => <p key={String(p.dataKey)}>Caisse {String(p.dataKey)} : <b>{temp(p.value as number)}</b></p>)}
              </div>) : null} />
            {crates.map((id) => <Line key={id} dataKey={id} type="linear" stroke={c[id]} strokeWidth={sea ? 4 : 2.75} strokeDasharray={id === 'B' ? '8 4' : undefined} dot={false} activeDot={{ r: 5 }} connectNulls={false} isAnimationActive={false} />)}
            {tools && <Brush dataKey="t" height={30} travellerWidth={12} tickFormatter={clock} stroke={c.bar} fill={c.bg} ariaLabel="Zoomer sur une période" />}
          </LineChart>
        </ResponsiveContainer>
      </div>
      {tools && visible.length > 0 && (
        <ol className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-soft">
          {visible.map((e, i) => <li key={e.id}><b className="text-ink">{i + 1}</b> {EVENTS[e.type]}, {clock(e.t)}{e.crates.length === 1 && ` (caisse ${e.crates[0]})`}</li>)}
        </ol>
      )}
      {tools && (
        <div className="mt-5 flex flex-wrap gap-3">
          <button className="btn btn-line" onClick={() => box.current && downloadChart(box.current, name, c.bg)}><Download size={17} aria-hidden />Courbe en PNG</button>
          <button className="btn btn-line" onClick={() => downloadCsv(name, crates.flatMap((id) => split[id]).filter((r) => r.t >= from && r.t <= to))}><FileSpreadsheet size={17} aria-hidden />Mesures en CSV</button>
        </div>
      )}
    </div>
  )
}
const nearest = (rows: { t: number }[], t: number) => rows.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a - t) ? b.t : a), rows[0].t)

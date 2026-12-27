import { RefreshCw } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ALERTS, COOLING, DISCLAIMER, EVENTS } from '../content/fr'
import { CRATES, refresh, useData } from '../data/store'
import { useCrates } from '../data/useCrate'
import { advise } from '../lib/advice'
import { bare, clock, clockS, duration, full, temp } from '../lib/format'
import type { CrateId, Probe, ThermalState } from '../lib/types'
import { Analyses } from './Analyses'
import { CompareChart } from './CompareChart'
import { DemoControls } from './DemoControls'
import { KpiTable } from './KpiTable'
import { gapText, Spark } from './Versus'
import { Swap } from '../motion/bits'
import { FullscreenButton, StateTag, useFullscreen } from './ui'

const PERIODS = { '15': '15 dernières minutes', '60': 'Dernière heure', '360': '6 dernières heures', '720': '12 dernières heures', '1440': '24 dernières heures', all: 'Session complète', custom: 'Période personnalisée' } as const
type Period = keyof typeof PERIODS
export const TONE: Record<ThermalState, string> = { ok: 'bg-ok', watch: 'bg-watch', critical: 'bg-crit', low: 'bg-crit', stale: 'bg-soft' }
const toLocal = (t: number) => { const d = new Date(t); return new Date(t - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16) }

const Label = ({ text, children }: { text: string; children: ReactNode }) => <label className="block"><span className="mb-1 block text-sm font-semibold">{text}</span>{children}</label>

export function Dashboard() {
  const d = useData()
  const [sessionId, setSession] = useState(d.sessions[0].id)
  const [crate, setCrate] = useState<'all' | CrateId>('all')
  const [probe, setProbe] = useState<Probe>('internal')
  const [period, setPeriod] = useState<Period>('all')
  const [custom, setCustom] = useState<{ from: number; to: number } | null>(null)
  const { ref, on, toggle } = useFullscreen<HTMLDivElement>()
  const session = d.sessions.find((s) => s.id === sessionId) ?? d.sessions[0]
  useEffect(() => { setCustom(null); setPeriod('all') }, [session.id])

  const anchor = session.end ?? d.now
  const range = period === 'custom' && custom && custom.to > custom.from ? custom
    : period === 'all' || period === 'custom' ? { from: session.start, to: anchor }
    : { from: Math.max(session.start, anchor - Number(period) * 60_000), to: anchor }
  const v = useCrates(session.id, range)
  const crates = useMemo<CrateId[]>(() => (crate === 'all' ? ['A', 'B'] : [crate]), [crate])
  const lots = d.lots.filter((l) => l.sessionId === session.id)
  const lotOf = { A: lots.find((l) => l.crate === 'A'), B: lots.find((l) => l.crate === 'B') }
  const events = d.events.filter((e) => e.sessionId === session.id)
  const alerts = v.alerts.filter((a) => crates.includes(a.crate) && a.start <= range.to && (a.end ?? range.to) >= range.from)
  const advice = v.ended ? [] : crates.flatMap((c) => advise(c, v.kpis[c], v.alerts, events, d.now, d.settings)).sort((a, b) => a.priority - b.priority)
  const pick = (val: string) => setCrate(val as 'all' | CrateId)

  return (
    <div ref={ref} className="space-y-10 bg-ground [&:fullscreen]:overflow-auto [&:fullscreen]:p-6">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <dl className="flex flex-wrap gap-x-8 gap-y-3 [&_dd]:font-bold [&_dt]:text-sm [&_dt]:text-soft">
          <div><dt>Source</dt><dd>{d.mode === 'demo' ? 'Simulation' : 'ThingSpeak'}</dd></div>
          <div><dt>{d.mode === 'demo' ? 'Heure simulée' : 'Date et heure'}</dt><dd className="tabular-nums">{full(d.now)}</dd></div>
          <div><dt>Connexion</dt><dd>{v.ended ? 'Session terminée' : v.kpis.A.online && v.kpis.B.online ? 'Les deux caisses en ligne' : v.kpis.A.online || v.kpis.B.online ? 'Une caisse hors ligne' : 'Caisses hors ligne'}</dd></div>
          <div><dt>Dernière synchronisation</dt><dd className="tabular-nums">{clockS(d.sync.last)}</dd></div>
        </dl>
        <div className="flex flex-wrap gap-2">
          {d.mode === 'live' && <button className="btn btn-line" disabled={d.sync.busy} onClick={() => refresh()}><RefreshCw size={17} aria-hidden />{d.sync.busy ? 'Actualisation' : 'Actualiser'}</button>}
          <FullscreenButton on={on} toggle={toggle} />
        </div>
      </div>

      <div className={`grid gap-5 ${crates.length === 2 ? 'lg:grid-cols-[1fr_1fr_0.7fr]' : 'lg:grid-cols-[1fr_0.7fr]'}`}>
        {crates.map((c) => { const k = v.kpis[c]; return (
          <article key={c} className="paper-edge overflow-hidden rounded-[6px] bg-panel">
            <div aria-hidden className={`h-1.5 transition-colors duration-500 ${TONE[k.state]}`} />
            <div className="p-5 pb-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4"><h3 className="text-lg">Caisse {c}<span className="ml-2 text-base font-normal text-soft">{COOLING[CRATES[c].cooling]}</span></h3><StateTag state={k.state} /></div>
              <div className="mt-3 flex items-end gap-6"><p className={`num shrink-0 text-[clamp(3.4rem,2.6rem+2vw,5rem)] ${k.state === 'stale' ? 'text-soft' : ''}`}><Swap value={k.current}>{bare(k.current)}</Swap><span className="text-[0.4em]"> °C</span></p><div className="min-w-0 flex-1"><Spark readings={v.split[c]} from={range.from} to={range.to} settings={d.settings} crate={c} /></div></div>
              <p className="mt-2 text-sm text-soft">{v.ended ? 'Session terminée' : k.lastT === null ? 'Aucune mesure reçue' : `${k.online ? 'Mesure de' : 'Hors ligne. Dernière valeur reçue à'} ${clockS(k.lastT)}`}</p>
            </div>
          </article>) })}
        <div className="flex flex-col justify-center rounded-[6px] bg-navy p-5 text-white"><h3 className="text-lg">Écart A moins B</h3><p className="num mt-3 text-[clamp(3.4rem,2.6rem+2vw,5rem)]"><Swap value={v.gap}>{bare(v.gap, true)}</Swap><span className="text-[0.4em]"> °C</span></p><p className="mt-2 text-sm text-white/90">{gapText(v.gap)}</p></div>
      </div>

      <DemoControls />

      <div className="grid grid-cols-2 gap-x-3 gap-y-4 rounded-[6px] bg-tint p-4 md:p-5 lg:grid-cols-3 xl:grid-cols-6" role="group" aria-label="Filtres">
        <Label text="Session"><select className="field" value={session.id} onChange={(e) => setSession(e.target.value)}>{d.sessions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Label>
        <Label text="Période"><select className="field" value={period} onChange={(e) => { const p = e.target.value as Period; if (p === 'custom') setCustom(range); setPeriod(p) }}>{Object.entries(PERIODS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Label>
        <Label text="Caisse"><select className="field" value={crate} onChange={(e) => pick(e.target.value)}><option value="all">Les deux</option><option value="A">Caisse A</option><option value="B">Caisse B</option></select></Label>
        <Label text="Lot"><select className="field" value={crate} disabled={!lots.length} onChange={(e) => pick(e.target.value)}><option value="all">{lots.length ? 'Tous les lots' : 'Aucun lot renseigné'}</option>{lots.map((l) => <option key={l.id} value={l.crate}>{l.id}</option>)}</select></Label>
        <Label text="Refroidissement"><select className="field" value={crate} onChange={(e) => pick(e.target.value)}><option value="all">Tous</option><option value="A">{COOLING.plates}</option><option value="B">{COOLING.ice}</option></select></Label>
        <Label text="Sonde de la courbe"><select className="field" value={probe} onChange={(e) => setProbe(e.target.value as Probe)}><option value="internal">Intérieur de la caisse</option><option value="fish">Niveau du poisson</option></select></Label>
        {period === 'custom' && custom && <>
          <Label text="Du"><input type="datetime-local" className="field" value={toLocal(custom.from)} min={toLocal(session.start)} max={toLocal(anchor)} onChange={(e) => e.target.value && setCustom({ ...custom, from: Date.parse(e.target.value) })} /></Label>
          <Label text="Au"><input type="datetime-local" className="field" value={toLocal(custom.to)} min={toLocal(session.start)} max={toLocal(anchor)} onChange={(e) => e.target.value && setCustom({ ...custom, to: Date.parse(e.target.value) })} /></Label>
          {custom.to <= custom.from && <p className="self-end pb-2 font-semibold text-crit" role="alert">La fin doit être après le début.</p>}
        </>}
      </div>

      <div className="grid gap-x-12 gap-y-10 xl:grid-cols-[1.35fr_1fr]">
        <div className="min-w-0 space-y-12">
          <section>
            <h3 className="mb-4 text-xl">{crates.length === 2 ? 'Les deux caisses, heure par heure' : `Température de la caisse ${crates[0]}`}</h3>
            <CompareChart split={v.split} crates={crates} probe={probe} from={range.from} to={range.to} settings={d.settings} events={events} name={`marsa-smart-${session.id}`} />
          </section>
          <section><h3 className="mb-4 text-xl">Analyses par heure</h3><Analyses split={v.split} kpis={v.kpis} crates={crates} from={range.from} to={range.to} settings={d.settings} /></section>
        </div>
        <section className="min-w-0"><h3 className="mb-3 text-xl">Indicateurs, {PERIODS[period].toLowerCase()}</h3>
          <KpiTable kpis={v.kpis} crates={crates} gap={v.gap} alerts={v.alerts} lots={lotOf} settings={d.settings} ended={v.ended} period={PERIODS[period]} from={range.from} to={range.to} />
        </section>
      </div>

      <section id="recommandations">
        <h3 className="text-xl">Recommandations logistiques</h3>
        {advice.length ? (
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {advice.map((a) => (
              <li key={a.id} className="grid gap-x-6 gap-y-1 py-4 md:grid-cols-[8rem_1fr_16rem]">
                <span className={`font-bold ${a.priority === 1 ? 'text-crit' : a.priority === 2 ? 'text-watch' : 'text-soft'}`}>{['', 'Urgent', 'À vérifier', 'À surveiller', 'Rien à faire'][a.priority]}</span>
                <div><p className="font-bold">{a.action}</p><p className="text-soft">{a.why}</p></div>
                <p className="md:text-right"><b>Caisse {a.crate}</b><br />{a.data}</p>
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 text-soft">{v.ended ? 'La session est terminée : aucune action en cours.' : 'Aucune mesure reçue : aucune recommandation possible.'}</p>}
        <p className="mt-4 max-w-[75ch] font-semibold">{DISCLAIMER}</p>
      </section>

      <div className="grid gap-12 lg:grid-cols-2">
        <section>
          <h3 className="text-xl">Alertes</h3>
          <p className="mt-1 text-sm text-soft">Calculées dans ce navigateur, tant que la page est ouverte.</p>
          {alerts.length ? <ul className="mt-3 divide-y divide-line border-y border-line">{alerts.map((a) => (
            <li key={a.id} className="flex items-baseline justify-between gap-4 py-3">
              <div><p className="font-bold">{ALERTS[a.type]}, caisse {a.crate}</p><p className="text-sm text-soft">{clock(a.start)}{a.end ? ` à ${clock(a.end)}` : ''}, {duration((a.end ?? anchor) - a.start)}{a.value !== null && `, extrême ${temp(a.value)}`}</p></div>
              <span className={`shrink-0 font-bold ${a.end === null && !v.ended ? 'text-crit' : 'text-soft'}`}>{a.end !== null ? 'Résolue' : v.ended ? 'Non résolue' : 'Active'}</span>
            </li>))}</ul> : <p className="mt-3 text-soft">Aucune alerte sur cette période.</p>}
        </section>
        <section>
          <h3 className="text-xl">Journal logistique</h3>
          <p className="mt-1 text-sm text-soft">Un événement proche d’une hausse n’en est pas forcément la cause.</p>
          {events.length ? <ol className="mt-3 divide-y divide-line border-y border-line">{events.map((e) => (
            <li key={e.id} className="flex gap-5 py-3"><time className="w-14 shrink-0 font-bold tabular-nums" dateTime={new Date(e.t).toISOString()}>{clock(e.t)}</time><div><p className="font-semibold">{EVENTS[e.type]}{e.crates.length === 1 && `, caisse ${e.crates[0]}`}</p>{e.comment && <p className="text-sm text-soft">{e.comment}</p>}</div></li>))}</ol> : <p className="mt-3 text-soft">Aucun événement enregistré pour cette session.</p>}
        </section>
      </div>

      <section>
        <h3 className="text-xl">Lots de la session</h3>
        {lots.length ? <ul className="mt-3 divide-y divide-line border-y border-line">{lots.filter((l) => crates.includes(l.crate)).map((l) => (
          <li key={l.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4">
            <div><p className="font-bold">{l.id}{l.simulated && ' (lot fictif)'}</p><p className="text-soft">{CRATES[l.crate].code}, {l.species}, pêché il y a {duration(l.caughtAt === null ? null : d.now - l.caughtAt)}</p></div>
            <span className="flex items-center gap-5">{!v.ended && <StateTag state={v.kpis[l.crate].state} />}<Link className="btn btn-line" to={`/tracabilite/${l.id}`}>Ouvrir la fiche</Link></span>
          </li>))}</ul> : <p className="mt-3 text-soft">Aucun lot n’est encore associé à la session réelle. L’équipe peut en créer un dans l’administration.</p>}
      </section>
    </div>
  )
}

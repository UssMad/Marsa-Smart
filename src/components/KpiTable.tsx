import { Activity, Clock, Fish, Gauge, Hourglass, Info, Link2, ListChecks, Percent, ShieldCheck, Siren, Thermometer, ThermometerSnowflake, ThermometerSun, Timer, TrendingDown, TrendingUp, Unplug, Waves, Wifi } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { KPI_TEXT } from '../content/fr'
import type { Alert } from '../lib/alerts'
import { NA, duration, pct, plain, temp } from '../lib/format'
import { completeness, type CrateKpis } from '../lib/kpi'
import type { CrateId, Lot, Settings } from '../lib/types'

const ICONS: Record<string, typeof Info> = {
  current: Thermometer, fish: Fish, min: ThermometerSnowflake, max: ThermometerSun, mean: Waves, probeGap: Activity, compliance: Percent, monitored: Clock,
  out: Timer, excursions: Activity, alerts: Siren, state: ShieldCheck, online: Wifi, crateGap: Link2, rate: TrendingUp, autonomy: Hourglass, first: Timer,
  gain: Percent, availability: Gauge, interruptions: Unplug, completeness: ListChecks, age: Clock,
}
const CORE = ['current', 'fish', 'min', 'max', 'mean', 'probeGap', 'compliance', 'out', 'excursions', 'alerts', 'state', 'monitored', 'online']
const GROUPS: Record<string, string> = { current: 'Température', compliance: 'Conformité', monitored: 'Surveillance' }
const MORE = ['crateGap', 'rate', 'autonomy', 'first', 'gain', 'availability', 'interruptions', 'completeness', 'age']

interface Props { kpis: Record<CrateId, CrateKpis>; crates: CrateId[]; gap: number | null; alerts: Alert[]; lots: Partial<Record<CrateId, Lot>>; settings: Settings; ended: boolean; period: string; from: number; to: number }

export function KpiTable(p: Props) {
  const [open, setOpen] = useState<string | null>(null)
  const { kpis, settings: s } = p
  const gain = kpis.A.compliance !== null && kpis.B.compliance !== null ? kpis.A.compliance - kpis.B.compliance : null
  const thermalAlerts = (c: CrateId) => p.alerts.filter((a) => a.crate === c && a.type !== 'offline' && a.start <= p.to && (a.end ?? p.to) >= p.from).length

  const cell = (key: string, c: CrateId): ReactNode => {
    const k = kpis[c]
    const hot = (v: number | null) => (v === null ? '' : v > s.critical || v < s.min ? 'text-crit' : v > s.max ? 'text-watch' : '')
    const T = (v: number | null) => <span className={hot(v)}>{temp(v)}</span>
    switch (key) {
      case 'current': return <>{T(k.current)}{k.trend !== null && Math.abs(k.trend) >= 0.1 && <small className="mt-0.5 flex items-center gap-1 font-medium text-soft">{k.trend > 0 ? <TrendingUp size={14} aria-hidden /> : <TrendingDown size={14} aria-hidden />}{temp(k.trend, true)} en 10 min</small>}</>
      case 'fish': return T(k.fish)
      case 'min': return T(k.min)
      case 'max': return T(k.max)
      case 'mean': return T(k.mean)
      case 'probeGap': return temp(k.probeGap)
      case 'compliance': return pct(k.compliance)
      case 'monitored': return <>{duration(k.monitoredMs)}{k.monitoredMs !== null && <small className="block font-medium text-soft">dont {duration(k.coveredMs)} mesurées</small>}</>
      case 'out': return k.outMs === null ? NA : duration(k.outMs)
      case 'excursions': return k.excursions === null ? NA : k.excursions.length
      case 'alerts': return k.current === null ? NA : thermalAlerts(c)
      case 'state': return k.excursions === null ? NA : k.excursions.length ? <span className="text-crit">Non conforme</span> : <span className="text-ok">Conforme</span>
      case 'online': return p.ended ? 'Session terminée' : k.online ? 'En ligne' : <span className="text-crit">Hors ligne</span>
      case 'rate': return k.rate === null ? NA : `${plain(k.rate, 1, true)} °C/h`
      case 'autonomy': return k.autonomy === null ? NA : k.autonomy.atLeast ? `Au moins ${duration(k.autonomy.ms)}` : duration(k.autonomy.ms)
      case 'first': return k.firstExcursionMs !== null ? duration(k.firstExcursionMs) : k.current === null ? NA : 'Aucune excursion'
      case 'availability': return pct(k.availability)
      case 'interruptions': return k.interruptions ?? NA
      case 'completeness': return pct(completeness(p.lots[c]))
      case 'age': return p.ended ? 'Session terminée' : duration(k.ageS === null ? null : k.ageS * 1000)
    }
  }
  const shared = (key: string) => key === 'crateGap' ? temp(p.gap, true) : gain === null ? NA : `${plain(gain, 1, true)} points`

  const table = (keys: string[], caption: string) => (
    <table className="w-full border-collapse text-left">
      <caption className="sr-only">{caption}, {p.period}</caption>
      <thead><tr className="border-b-2 border-ink align-bottom text-sm">
        <th scope="col" className="py-2 pr-3 font-bold">Indicateur</th>
        {p.crates.map((c) => <th key={c} scope="col" className="w-[27%] py-2 pl-2 font-bold sm:w-[24%]">Caisse {c}</th>)}
      </tr></thead>
      <tbody>
        {keys.flatMap((key) => {
          const { name, def } = KPI_TEXT[key]
          const Icon = ICONS[key]
          const single = key === 'crateGap' || key === 'gain'
          const row = (
            <tr key={key} className="border-b border-line align-top transition-colors hover:bg-tint">
              <th scope="row" className="py-3 pr-3 font-medium">
                <button className="flex w-full items-start gap-2.5 text-left" aria-expanded={open === key} aria-controls={`def-${key}`} onClick={() => setOpen(open === key ? null : key)}>
                  <Icon size={18} className="mt-1 hidden shrink-0 text-link sm:block" aria-hidden />
                  <span className="text-[0.95rem] leading-snug sm:text-base">{name}</span>
                  <Info size={15} className="mt-1 ml-auto shrink-0 text-soft" aria-hidden /><span className="sr-only">, voir la définition</span>
                </button>
                {open === key && <p id={`def-${key}`} className="mt-1.5 text-sm font-normal text-soft sm:pl-7">{def}</p>}
              </th>
              {single
                ? <td colSpan={p.crates.length} className="py-3 pl-2 text-[0.95rem] font-bold tabular-nums sm:text-lg">{shared(key)}</td>
                : p.crates.map((c) => <td key={c} className="py-3 pl-2 text-[0.95rem] leading-snug font-bold tabular-nums sm:text-lg">{cell(key, c)}</td>)}
            </tr>
          )
          return GROUPS[key] ? [<tr key={`g-${key}`}><th colSpan={p.crates.length + 1} scope="colgroup" className="pt-5 pb-1 font-display text-2xl text-link">{GROUPS[key]}</th></tr>, row] : [row]
        })}
      </tbody>
    </table>
  )
  return (
    <div>
      {table(CORE, 'Indicateurs principaux')}
      <details className="mt-6 border border-line bg-panel px-4 py-3 sm:px-5">
        <summary className="py-1 text-lg font-bold">Analyse avancée <span className="text-base font-normal text-soft">(9 indicateurs)</span></summary>
        <div className="mt-3">{table(MORE, 'Analyse avancée')}</div>
      </details>
    </div>
  )
}

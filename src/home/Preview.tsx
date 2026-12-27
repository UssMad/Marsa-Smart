import { ArrowRight } from 'lucide-react'
import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { CompareChart } from '../components/CompareChart'
import { ALERTS } from '../content/fr'
import { useData } from '../data/store'
import { useCrates } from '../data/useCrate'
import { clock } from '../lib/format'
import { useSeen } from '../motion/hooks'

export default function Preview() {
  const ref = useRef<HTMLDivElement>(null)
  const seen = useSeen(ref), d = useData(), v = useCrates()
  const open = v.alerts.filter((a) => a.end === null)
  return (
    <div ref={ref} data-in={seen}>
      <div className="trace min-w-0"><CompareChart split={v.split} crates={['A', 'B']} probe="internal" from={v.from} to={v.to} settings={d.settings} events={v.session ? d.events.filter((e) => e.sessionId === v.session.id) : []} height="clamp(20rem, 48svh, 34rem)" tools={false} name="apercu" /></div>
      <div className="mt-7 flex flex-wrap items-center justify-between gap-x-10 gap-y-4 border-t border-line pt-6">
        <p className={`text-lg font-bold ${open.length ? 'text-crit' : ''}`}>{open.length ? <span className="alarm inline-block">{ALERTS[open[0].type]}, caisse {open[0].crate}, depuis {clock(open[0].start)}</span> : 'Aucune alerte ouverte'}</p>
        <Link to="/solution#dashboard" className="btn btn-main">Ouvrir le dashboard complet<ArrowRight size={18} aria-hidden /></Link>
      </div>
    </div>
  )
}

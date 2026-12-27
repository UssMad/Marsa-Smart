import { Cloud, Cpu, MonitorDot, Smartphone, Thermometer } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { FLOW } from '../content/voyage'
import { useData } from '../data/store'
import { clockS } from '../lib/format'
import { useAlive, useReduced, useSeen } from '../motion/hooks'
import { Backdrop } from '../motion/media'
import { still } from '../motion/still'

const Waves = () => <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="12" cy="19" r="1.2" fill="currentColor" />{['M8.5 15.5a5 5 0 0 1 7 0', 'M5.5 12a9.2 9.2 0 0 1 13 0', 'M2.5 8.5a13.5 13.5 0 0 1 19 0'].map((d, i) => <path key={d} d={d} className="wave" style={{ '--i': i } as React.CSSProperties} />)}</svg>
const ICONS = [<Thermometer className="size-8" aria-hidden />, <Cpu className="size-8" aria-hidden />, <Waves />, <Cloud className="size-8" aria-hidden />, <MonitorDot className="size-8" aria-hidden />, <Smartphone className="size-8" aria-hidden />]
const i = (n: number) => ({ '--i': n }) as React.CSSProperties

export function DataFlow({ title = 'De la sonde à l’écran', id }: { title?: string; id?: string }) {
  const ref = useRef<HTMLElement>(null)
  const seen = useSeen(ref), alive = useAlive(ref, '-20% 0px'), d = useData(), reduced = useReduced(), paused = still.use()
  const [at, setAt] = useState(0), [mine, setMine] = useState(false)
  // Le signal avance seul jusqu'à ce que le visiteur choisisse une étape.
  useEffect(() => {
    if (!alive || mine || reduced || paused) return
    const t = setInterval(() => setAt((k) => (k + 1) % FLOW.length), 2600)
    return () => clearInterval(t)
  }, [alive, mine, reduced, paused])
  const pick = (k: number) => { setMine(true); setAt(k) }
  return (
    <section ref={ref} id={id} data-in={seen} data-alive={alive} className="relative overflow-hidden bg-abyss py-14 text-white md:py-24">
      <Backdrop name="vague-digitale-loop" media="object-[70%_100%]" />
      <div aria-hidden className="absolute inset-0 bg-linear-to-b from-abyss via-abyss/70 to-abyss/60" />
      <div className="wrap relative">
        <h2 className="arrive">{title}</h2>
        <ol className="mt-10 lg:flex">
          {FLOW.map((n, k) => (
            <li key={n.name} className="relative pb-7 last:pb-0 lg:flex-1 lg:pb-0">
              {k < FLOW.length - 1 && <span aria-hidden className="absolute top-16 bottom-0 left-[31px] w-[3px] lg:top-[31px] lg:right-0 lg:bottom-auto lg:left-16 lg:h-[3px] lg:w-auto">
                <span className="wire wire-y absolute inset-0 bg-white/25 lg:hidden" style={i(k)} /><span className="wire absolute inset-0 hidden bg-white/25 lg:block" style={i(k)} />
                {seen && [0, 1, 2].map((q) => <span key={q} className="packet" style={i(k + q * 1.58)}><span className="absolute -top-1 -left-1 size-[11px] rounded-full bg-cyan" /></span>)}
              </span>}
              <button aria-pressed={at === k} aria-controls="etape-signal" onClick={() => pick(k)} onPointerEnter={(e) => { if (e.pointerType === 'mouse') pick(k) }} className="node group flex w-full gap-5 text-left lg:flex-col lg:gap-4 lg:pr-6" style={i(k)}>
                <span className={`relative z-10 grid size-16 shrink-0 place-items-center rounded-full border-2 border-cyan transition-colors duration-300 ${at === k ? 'pulse bg-cyan text-navy' : 'bg-abyss text-[#22c7ea] group-hover:bg-navy'}`}>{ICONS[k]}</span>
                <span className="block"><b className="block text-xl leading-snug">{n.name}</b><span className="mt-1 block text-white/90">{n.text}</span></span>
              </button>
            </li>
          ))}
        </ol>
        <div id="etape-signal" aria-live={mine ? 'polite' : 'off'} className="mt-9 grid min-h-[9.5rem] border-t border-white/25 pt-6 lg:min-h-[7rem]">
          <div key={at} className="step-in grid content-start gap-x-14 gap-y-3 text-lg md:grid-cols-[1.3fr_1fr]"><p><b className="font-display mr-3 text-3xl text-[#22c7ea]">{FLOW[at].name}</b>{FLOW[at].plain}</p><p className="text-white/85"><b className="text-white">Sa limite :</b> {FLOW[at].limit}</p></div>
        </div>
        <p className="mt-6 max-w-[80ch] text-white/85">Les points qui circulent sont une animation illustrative. {d.mode === 'demo' ? 'En ce moment, le site affiche une simulation : aucune sonde n’envoie de données.' : `En ce moment, le site lit ThingSpeak. Dernière synchronisation : ${clockS(d.sync.last)}.`}</p>
      </div>
    </section>
  )
}

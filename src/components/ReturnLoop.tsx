import { useEffect, useRef, useState } from 'react'
import { RETURN_LOOP } from '../content/fr'
import { useAlive, useReduced } from '../motion/hooks'
import { Pic } from '../motion/media'
import { still } from '../motion/still'

const N = RETURN_LOOP.length
const spot = (i: number) => { const a = (i / N) * Math.PI * 2 - Math.PI / 2; return { left: `${50 + 41 * Math.cos(a)}%`, top: `${50 + 41 * Math.sin(a)}%` } }

/** Logistique inverse : les plaques tournent, la consigne revient. */
export function ReturnLoop() {
  const ref = useRef<HTMLDivElement>(null)
  const alive = useAlive(ref, '-15% 0px'), reduced = useReduced(), paused = still.use()
  const [at, setAt] = useState(0), [mine, setMine] = useState(false)
  useEffect(() => {
    if (!alive || mine || reduced || paused) return
    const t = setInterval(() => setAt((k) => (k + 1) % N), 2800)
    return () => clearInterval(t)
  }, [alive, mine, reduced, paused])
  return (
    <div ref={ref} data-alive={alive} className="grid items-center gap-x-[clamp(2rem,5vw,6rem)] gap-y-12 lg:grid-cols-[1.15fr_1fr]">
      <figure>
        <div className="drift"><Pic path="point-echange" alt="Illustration d’un guichet au port où un pêcheur échange des plaques eutectiques" w={1500} h={844} sizes="(min-width: 1024px) 52vw, 92vw" className="aspect-[4/3] w-full object-cover" /></div>
        <figcaption className="mt-3"><b className="text-watch">Concept proposé, à valider.</b> <span className="text-soft">Illustration : ce point d’échange n’existe pas encore.</span></figcaption>
      </figure>
      <div>
        <div className="relative mx-auto aspect-square w-full max-w-[34rem]">
          <svg viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90" aria-hidden>
            <circle cx="50" cy="50" r="41" fill="none" className="stroke-line" strokeWidth="0.7" />
            <circle cx="50" cy="50" r="41" fill="none" className="stroke-cyan transition-[stroke-dashoffset] duration-700 ease-out" strokeWidth="1" pathLength={N} strokeDasharray={N} strokeDashoffset={N - at} />
            <circle cx="50" cy="50" r="35" fill="none" className="orbit stroke-link" strokeWidth="0.35" pathLength={360} />
          </svg>
          <ol>
            {RETURN_LOOP.map((s, i) => <li key={s.name} className="absolute -translate-1/2" style={spot(i)}><button aria-pressed={at === i} aria-label={`${i + 1}. ${s.name}`} onClick={() => { setMine(true); setAt(i) }} className={`num grid size-[clamp(3.2rem,14vw,4.5rem)] place-items-center rounded-full border-2 text-3xl transition-colors duration-300 ${at === i ? 'border-cyan bg-cyan text-navy' : 'border-line bg-panel text-ink hover:border-cyan'}`}>{i + 1}</button></li>)}
          </ol>
          <div aria-live={mine ? 'polite' : 'off'} className="absolute inset-[24%] grid place-items-center text-center"><div key={at} className="step-in"><h3 className="font-display text-[clamp(1.5rem,1rem+1.6vw,2.4rem)] leading-tight">{RETURN_LOOP[at].name}</h3><p className="mt-2 text-[0.95rem] leading-snug text-soft">{RETURN_LOOP[at].text}</p></div></div>
        </div>
      </div>
    </div>
  )
}

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { VOYAGE } from '../content/voyage'
import { useAlive, useReduced, useScrub, useWide } from '../motion/hooks'
import { Pic } from '../motion/media'
import { glide, topbar } from '../motion/Smooth'

const X0 = 90, DX = 200, BASE = 200, UP = 176, BAND = 134
const stops = VOYAGE.map((s, i) => [X0 + i * DX, BASE - s.heat * UP] as const)
const curve = stops.reduce((d, [x, y], i) => {
  if (!i) return `M0,${BASE - 12} C40,${BASE - 12} 50,${y} ${x},${y}`
  const [px, py] = stops[i - 1]
  return `${d} C${px + DX * 0.45},${py} ${x - DX * 0.45},${y} ${x},${y}`
}, '') + ` C${X0 + 6 * DX + 50},${stops[6][1]} 1360,${stops[6][1] + 6} 1400,${stops[6][1] + 6}`
const warm = (i: number) => BASE - VOYAGE[i].heat * UP < BAND

const Mood = ({ on }: { on: boolean }) => <span className={`font-bold ${on ? 'text-watch' : 'text-ok'}`}>{on ? 'Le froid peut se perdre ici' : 'Le froid tient, si rien ne l’interrompt'}</span>
const Facts = ({ i }: { i: number }) => (
  <dl className="grid gap-y-[clamp(0.6rem,1.6vh,1.2rem)] text-[clamp(1rem,0.8rem+0.5vh+0.2vw,1.35rem)]">
    <div><dt className="font-bold">Ce qui peut arriver</dt><dd className="mt-0.5 text-soft">{VOYAGE[i].risk}</dd></div>
    <div><dt className="font-bold text-link">Ce que MARSA SMART montre</dt><dd className="mt-0.5 text-soft">{VOYAGE[i].see}</dd></div>
  </dl>
)

export function Journey() {
  const section = useRef<HTMLElement>(null), path = useRef<SVGPathElement>(null), token = useRef<SVGGElement>(null), done = useRef<SVGRectElement>(null), rail = useRef<HTMLOListElement>(null)
  const wide = useWide(), reduced = useReduced(), cinema = wide && !reduced
  const near = useAlive(section, '80% 0px')
  const [at, setAt] = useState(0)
  const [seen, setSeen] = useState<Set<number>>(new Set())
  // Seules l'image affichée et ses voisines sont téléchargées.
  useEffect(() => { if (near) setSeen((s) => new Set([...s, at, Math.min(6, at + 1), Math.max(0, at - 1)])) }, [near, at])

  const place = (p: number) => {
    const el = path.current
    if (!el) return
    const len = el.getTotalLength(), q = 0.052 + p * 0.9, a = el.getPointAtLength(len * q)
    done.current?.setAttribute('width', String(a.x))
    token.current?.setAttribute('transform', `translate(${a.x} ${a.y})`)
    token.current?.classList.toggle('is-warm', a.y < BAND)
    setAt(Math.max(0, Math.min(6, Math.round((a.x - X0) / DX))))
  }
  useScrub(section, cinema, place)
  useEffect(() => { place(0) }, [cinema])
  const swipe = () => { const r = rail.current; if (r) place(r.scrollLeft / Math.max(1, r.scrollWidth - r.clientWidth)) }
  const go = (i: number) => {
    if (!cinema) { const r = rail.current; r?.scrollTo({ left: ((r.scrollWidth - r.clientWidth) * i) / 6, behavior: reduced ? 'instant' : 'smooth' }); return }
    const el = section.current
    if (!el) return
    const r = el.getBoundingClientRect(), top = topbar()
    glide(scrollY + r.top - top + (r.height - innerHeight + top) * (i / 6))
  }

  const head = <><h2>Sept étapes, sept occasions de perdre le froid</h2><p className={`mt-2 max-w-[70ch] text-lg text-soft ${cinema ? '[@media(max-height:820px)]:hidden' : ''}`}>Suivez une caisse, de la barque au consommateur. Quand la ligne monte, le poisson se réchauffe.</p></>
  const note = <p className="text-sm text-soft">Courbe et images d’illustration : elles montrent où le froid peut se perdre, ce ne sont pas des mesures.</p>
  const line = (
    <svg viewBox="0 36 1400 194" preserveAspectRatio={cinema ? undefined : 'none'} className={`block w-full overflow-visible ${cinema ? '' : 'h-24'}`} aria-hidden>
      <rect x="0" y={BAND} width="1400" height={BASE - BAND + 14} className="fill-ok/12" />
      {cinema && <><text x="14" y={BAND + 22} className="fill-ok text-[15px] font-bold">Au froid</text><text x="14" y={BAND - 10} className="fill-watch text-[15px] font-bold">Trop chaud</text></>}
      <path d={curve} fill="none" className="stroke-line" strokeWidth="3" vectorEffect="non-scaling-stroke" />
      <clipPath id="fait"><rect ref={done} x="0" y="0" width="0" height="260" /></clipPath>
      <path ref={path} clipPath="url(#fait)" d={curve} fill="none" className="stroke-cyan" strokeWidth={cinema ? 6 : 4} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      {cinema && stops.map(([x, y], i) => <line key={x} x1={x} x2={x} y1={y + 14} y2="230" className={`transition-colors duration-300 ${i <= at ? 'stroke-cyan' : 'stroke-line'}`} strokeWidth="2" strokeDasharray="2 6" />)}
      <g ref={token} className="journey-token">
        {cinema ? <><circle r="30" className="halo" /><rect x="-21" y="-13" width="42" height="27" rx="4" className="fill-ocean" /><rect x="-25" y="-17" width="50" height="8" rx="3" className="fill-navy dark:fill-white" /><rect x="7" y="-6" width="8" height="13" rx="2" fill="#fff" /><rect x="10" y="-3" width="2" height="7" fill="#00b4d8" /></>
          : <ellipse rx="32" ry="17" className="halo" style={{ opacity: 1 }} />}
      </g>
    </svg>
  )

  if (!cinema) return (
    <section id="trajet" ref={section} className="overflow-hidden py-14 md:py-20">
      <div className="wrap">{head}</div>
      <div className="mt-6">{line}</div>
      <ol ref={rail} onScroll={swipe} tabIndex={0} aria-label="Les sept étapes, défilement horizontal" className="rail mt-5 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4">
        {VOYAGE.map((s, i) => (
          <li key={s.name} aria-current={at === i ? 'step' : undefined} className="w-[min(82vw,30rem)] shrink-0 snap-center">
            <Pic path={s.pic} alt={`Illustration, étape ${s.name}`} w={1500} h={844} sizes="82vw" className="aspect-video w-full object-cover" />
            <h3 className="mt-4 font-display text-3xl font-bold">{s.name}</h3><p className="mb-3"><Mood on={warm(i)} /></p><Facts i={i} />
          </li>
        ))}
      </ol>
      <div className="wrap mt-3 flex items-center gap-3">
        <button className="btn btn-line" disabled={at === 0} onClick={() => go(at - 1)} aria-label="Étape précédente"><ChevronLeft size={20} aria-hidden /></button>
        <p role="status" className="min-w-36 text-center font-bold">{VOYAGE[at].name}, {at + 1} sur 7</p>
        <button className="btn btn-line" disabled={at === 6} onClick={() => go(at + 1)} aria-label="Étape suivante"><ChevronRight size={20} aria-hidden /></button>
      </div>
      <div className="wrap mt-5">{note}</div>
    </section>
  )
  return (
    <section id="trajet" ref={section} aria-label="Le trajet du poisson" style={{ height: '360svh' }}>
      <div className="sticky top-[var(--topbar)] flex h-[calc(100svh-var(--topbar))] flex-col overflow-hidden pt-[clamp(1rem,3vh,3rem)] pb-3">
        <div className="wrap">{head}</div>
        <div className="wrap mt-[clamp(0.75rem,2.5vh,2rem)] grid min-h-0 flex-1 grid-cols-[1.25fr_1fr] gap-x-[clamp(2rem,4vw,5rem)]">
          <div className="relative min-h-0 overflow-hidden bg-tint">
            {VOYAGE.map((s, i) => seen.has(i) && <Pic key={s.name} path={s.pic} alt={at === i ? `Illustration, étape ${s.name}` : ''} w={1500} h={844} sizes="58vw" eager className={`absolute inset-0 size-full object-cover transition-[opacity,scale] duration-[420ms] ease-out ${at === i ? '' : 'scale-[1.05] opacity-0'}`} />)}
          </div>
          <div key={at} className="step-in min-h-0 self-center"><p className="font-display text-[clamp(2rem,1rem+3vh+0.8vw,4.6rem)] leading-none font-bold">{VOYAGE[at].name}</p><p className="mt-2 mb-[clamp(0.6rem,2vh,1.5rem)]"><Mood on={warm(at)} /></p><Facts i={at} /></div>
        </div>
        <div className="relative mx-auto mt-[clamp(0.5rem,2vh,2rem)] w-full max-w-[min(110rem,calc(30svh*7.2))] shrink-0 pb-11">
          {line}
          <ol className="absolute inset-x-0 bottom-0 h-11">
            {VOYAGE.map(({ name }, i) => <li key={name} className="absolute bottom-0 -translate-x-1/2" style={{ left: `${((X0 + i * DX) / 1400) * 100}%` }}><button onClick={() => go(i)} aria-current={at === i ? 'step' : undefined} className={`min-h-11 px-2 text-lg font-bold whitespace-nowrap transition-colors duration-300 ${at === i ? 'text-ink' : 'text-soft hover:text-ink'}`}>{name}</button></li>)}
          </ol>
        </div>
        <div className="wrap">{note}</div>
      </div>
    </section>
  )
}

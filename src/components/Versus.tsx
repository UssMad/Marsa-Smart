import { COOLING } from '../content/fr'
import { useData } from '../data/store'
import { CRATES } from '../data/store'
import { useCrates } from '../data/useCrate'
import { bare, clockS, pct, temp } from '../lib/format'
import { series } from '../lib/kpi'
import type { CrateId, Reading, Settings } from '../lib/types'
import { Swap } from '../motion/bits'
import { Pic } from '../motion/media'
import { OnlineTag, StateTag } from './ui'

/** Courbe miniature des mesures reçues. Rien ne s'affiche sans historique, et un trou reste un trou. */
export function Spark({ readings, from, to, settings: s, crate, className = '' }: { readings: Reading[]; from: number; to: number; settings: Settings; crate: CrateId; className?: string }) {
  const all = series(readings, 'internal', from, to)
  if (all.length < 3) return null
  const every = Math.ceil(all.length / 160), pts = all.filter((_, i) => i % every === 0 || i === all.length - 1)
  const lo = Math.min(-0.5, ...pts.map((p) => p.v)), hi = Math.max(s.critical + 0.5, ...pts.map((p) => p.v))
  const X = (t: number) => ((t - from) / Math.max(1, to - from)) * 300, Y = (v: number) => 58 - ((v - lo) / (hi - lo)) * 54
  const hole = s.offlineAfterS * 1000 * 1.01 + 20_000 * every
  const d = pts.map((p, i) => `${i && p.t - pts[i - 1].t < hole ? 'L' : 'M'}${X(p.t).toFixed(1)} ${Y(p.v).toFixed(1)}`).join('')
  const end = pts[pts.length - 1]
  return (
    <svg viewBox="0 0 300 62" preserveAspectRatio="none" role="img" aria-label={`Caisse ${crate}, évolution de ${temp(pts[0].v)} à ${temp(end.v)}`} className={`block h-16 w-full ${className}`}>
      <rect x="0" width="300" y={Y(s.max)} height={Y(s.min) - Y(s.max)} className="fill-ok/15" />
      <path d={d} fill="none" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeDasharray={crate === 'B' ? '7 4' : undefined} className={crate === 'A' ? 'stroke-[#0092b8] dark:stroke-cyan' : 'stroke-ink'} />
    </svg>
  )
}

export const gapText = (gap: number | null) => gap === null ? 'Pas de mesure comparable' : gap < 0 ? `La caisse A est plus froide de ${temp(-gap)}` : gap > 0 ? `La caisse B est plus froide de ${temp(gap)}` : 'Les deux caisses sont à égalité'

/** Les deux caisses côte à côte, même cadrage, avec leurs mesures reçues. */
export function Versus({ detail = false }: { detail?: boolean }) {
  const d = useData(), v = useCrates()
  const side = (c: CrateId) => {
    const k = v.kpis[c]
    return (
      <article key={c} className="min-w-0">
        <Pic path={c === 'A' ? 'caisse-plaques' : 'caisse-glace'} alt={c === 'A' ? 'Caisse bleue garnie de sardines sur des plaques eutectiques' : 'Caisse bleue garnie de sardines sur un lit de glace'} w={1536} h={1024} sizes="(min-width: 1024px) 36vw, (min-width: 640px) 46vw, 90vw" className="crate-shot mx-auto aspect-[3/2] w-full max-w-[34rem] object-contain" />
        <div className="mt-2 flex items-end justify-between gap-4">
          <div><h3 className="font-display text-3xl">Caisse {c}</h3><p className="text-soft">{COOLING[CRATES[c].cooling]}</p></div>
          <p className={`num text-[clamp(3.6rem,2.4rem+3.2vw,6.2rem)] ${k.state === 'stale' ? 'text-soft' : ''}`}><Swap value={k.current}>{bare(k.current)}</Swap><span className="text-[0.38em]"> °C</span></p>
        </div>
        <p className="mt-3 flex flex-wrap items-center justify-between gap-x-5 gap-y-1"><StateTag state={k.state} /><OnlineTag online={k.online} /></p>
        {detail && <><Spark className="mt-4" readings={v.split[c]} from={v.from} to={v.to} settings={d.settings} crate={c} />
          <dl className="mt-3 grid grid-cols-2 gap-x-6 border-t border-line pt-3 [&_dd]:font-bold [&_dd]:tabular-nums [&_dt]:text-sm [&_dt]:text-soft"><div><dt>Temps dans la plage</dt><dd>{pct(k.compliance)}</dd></div><div className="text-right"><dt>Dernière mesure</dt><dd>{clockS(k.lastT)}</dd></div></dl></>}
      </article>
    )
  }
  return (
    <div>
      <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-[1fr_auto_1fr] lg:gap-x-[clamp(2rem,4vw,5rem)]">
        {side('A')}
        <div className="order-last border-t border-line pt-5 text-center sm:col-span-2 lg:order-none lg:col-span-1 lg:self-center lg:border-t-0 lg:pt-0">
          <h3 className="text-lg">Écart A moins B</h3>
          <p className="num mt-2 text-[clamp(3.6rem,2.4rem+3.2vw,6.2rem)] text-link"><Swap value={v.gap}>{bare(v.gap, true)}</Swap><span className="text-[0.38em]"> °C</span></p>
          <p className="mx-auto mt-3 max-w-[18ch] font-semibold">{gapText(v.gap)}</p>
        </div>
        {side('B')}
      </div>
      <p className="mt-8 text-sm text-soft">{d.mode === 'demo' ? 'Mesures simulées, pas un résultat d’essai. ' : 'Mesures des sondes, reçues par ThingSpeak. '}{!__STANDALONE__ && 'Les images des caisses sont des illustrations.'}</p>
    </div>
  )
}

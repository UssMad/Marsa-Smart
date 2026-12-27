import { OctagonAlert, RefreshCw, TriangleAlert, Tv } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CompareChart } from '../components/CompareChart'
import { DemoControls } from '../components/DemoControls'
import { FullscreenButton, PageHead, StateTag, useFullscreen, useTitle } from '../components/ui'
import { ALERTS, COOLING } from '../content/fr'
import { CRATES, refresh, useData } from '../data/store'
import { useCrates } from '../data/useCrate'
import { headline } from '../lib/alerts'
import { bare, clock, clockS, duration, temp } from '../lib/format'
import { series } from '../lib/kpi'
import { TONE } from '../components/Dashboard'
import { gapText, Spark } from '../components/Versus'
import { Swap } from '../motion/bits'
import { still } from '../motion/still'

export default function Temperatures() {
  useTitle('Températures en direct')
  const d = useData()
  const v = useCrates()
  const { ref, on, toggle } = useFullscreen<HTMLDivElement>()
  const active = headline(v.alerts), paused = still.use()
  const lot = (c: 'A' | 'B') => d.lots.find((l) => l.crate === c && l.sessionId === v.session.id)
  const recent = { A: series(v.split.A, 'internal').slice(-6).reverse(), B: series(v.split.B, 'internal').slice(-6).reverse() }
  const s = d.settings
  return (
    <>
      <PageHead compact title="Températures en direct" image="capteur"><p>Source : {d.mode === 'demo' ? 'scénario simulé' : 'sondes DS18B20, via ThingSpeak'}. Plage cible de l’expérience : {s.min} à +{s.max} °C.</p></PageHead>
      <div ref={ref} className="wrap space-y-10 bg-ground pt-4 pb-14 [&:fullscreen]:w-full [&:fullscreen]:overflow-auto [&:fullscreen]:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-64 font-semibold tabular-nums"><p>{d.mode === 'demo' && !d.running ? 'Démonstration en pause' : `Prochaine actualisation dans ${d.sync.next} s`}<span className="block font-normal text-soft">Dernière synchronisation : {clockS(d.sync.last)}</span></p>{(d.mode === 'live' || d.running) && !paused && <div aria-hidden className="mt-2 h-1 overflow-hidden bg-line"><div className="h-full origin-left bg-cyan transition-transform duration-1000 ease-linear" style={{ transform: `scaleX(${Math.min(1, d.sync.next / 20)})` }} /></div>}</div>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-main" disabled={d.sync.busy} onClick={() => refresh()}><RefreshCw size={17} aria-hidden />Actualiser</button>
            <FullscreenButton on={on} toggle={toggle} />
            <Link className="btn btn-line" to="/presentation"><Tv size={17} aria-hidden />Mode TV</Link>
          </div>
        </div>

        <div aria-live="polite">{active.length > 0 && <ul className="space-y-2">{active.map((a) => { const soft = a.type === 'watch' || a.type === 'offline', Icon = soft ? TriangleAlert : OctagonAlert; return <li key={a.id} className={`step-in flex items-center gap-3 rounded-[6px] border-2 px-5 py-3 text-lg font-bold ${soft ? 'border-watch text-watch' : 'border-crit bg-crit/10 text-crit'}`}><Icon size={22} className="shrink-0" aria-hidden />{soft ? 'Vigilance' : 'Critique'} : {ALERTS[a.type].toLowerCase()}, caisse {a.crate}, depuis {clock(a.start)}</li> })}</ul>}</div>

        <div className="grid gap-6 md:grid-cols-2">
          {(['A', 'B'] as const).map((c) => {
            const k = v.kpis[c]
            return (
              <article key={c} className="paper-edge overflow-hidden rounded-[6px] bg-panel">
                <div className={`h-2.5 transition-colors duration-500 ${TONE[k.state]}`} aria-hidden />
                <div className="p-6 md:p-8">
                  <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2"><div><h2 className="text-4xl">Caisse {c}</h2><p className="mt-1 text-soft">{COOLING[CRATES[c].cooling]}</p></div><p className="inline-flex items-center gap-2.5 text-lg font-bold"><span key={k.lastT} aria-hidden className={`size-3 rounded-full ${k.online ? 'beat bg-ok text-ok' : 'border-2 border-soft'}`} />{k.online ? 'En ligne' : 'Hors ligne'}</p></div>
                  <p className={`num mt-6 text-[clamp(6rem,3.6rem+8vw,13rem)] ${k.state === 'stale' ? 'text-soft' : ''}`}><Swap value={k.current}>{bare(k.current)}</Swap><span className="text-[0.35em]"> °C</span></p>
                  <p className="mt-4 text-xl"><StateTag state={k.state} /></p>
                  <Spark className="mt-4 h-20!" readings={v.split[c]} from={v.from} to={v.to} settings={s} crate={c} />
                  {!k.online && k.current !== null && <p className="mt-2 font-semibold">Ce n’est pas une mesure en direct : c’est la dernière valeur reçue.</p>}
                  <dl className="mt-6 divide-y divide-line border-t border-line [&>div]:flex [&>div]:justify-between [&>div]:gap-4 [&>div]:py-2.5 [&_dd]:text-right [&_dd]:font-semibold [&_dt]:text-soft">
                    <div><dt>Mesure de</dt><dd className="tabular-nums">{clockS(k.lastT)}</dd></div>
                    <div><dt>Ancienneté</dt><dd className="tabular-nums">{duration(k.ageS === null ? null : k.ageS * 1000)}</dd></div>
                    <div><dt>Au niveau du poisson</dt><dd>{temp(k.fish)}</dd></div>
                    <div><dt>Identifiant</dt><dd>{CRATES[c].code}</dd></div>
                    <div><dt>Lot</dt><dd>{lot(c) ? <Link className="text-link underline underline-offset-4" to={`/tracabilite/${lot(c)!.id}`}>{lot(c)!.id}</Link> : 'Non renseigné'}</dd></div>
                  </dl>
                  <Link to="/solution#dashboard" className="btn btn-line mt-6">Voir le dashboard complet</Link>
                </div>
              </article>
            )
          })}
        </div>

        <section>
          <h2>Depuis quand s’écartent-elles ?</h2>
          <p className="mt-3 mb-6 text-lg">Écart actuel, A moins B : <b><Swap value={v.gap}>{temp(v.gap, true)}</Swap></b>. {gapText(v.gap)}.</p>
          <CompareChart split={v.split} crates={['A', 'B']} probe="internal" from={v.from} to={v.to} settings={s} height="clamp(22rem, 52svh, 38rem)" events={d.events.filter((e) => e.sessionId === v.session.id)} name={`marsa-smart-${v.session.id}`} />
        </section>

        <DemoControls />

        <div className="grid gap-12 lg:grid-cols-2">
          <section><h2 className="text-3xl">Dernières mesures</h2>
            <div className="mt-4 grid grid-cols-2 gap-8">{(['A', 'B'] as const).map((c) => <div key={c}><h3>Caisse {c}</h3><ul className="mt-2 divide-y divide-line border-y border-line tabular-nums">{recent[c].map((p) => <li key={p.t} className="flex justify-between gap-2 py-2"><span className="text-soft">{clockS(p.t)}</span><b>{temp(p.v)}</b></li>)}{!recent[c].length && <li className="py-2 text-soft">Aucune mesure reçue</li>}</ul></div>)}</div>
          </section>
          <section><h2 className="text-3xl">Lire les couleurs</h2>
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {([['ok', `De ${s.min} à +${s.max} °C`], ['watch', `Au-dessus de ${s.max} °C, jusqu’à ${s.critical} °C`], ['critical', `Au-dessus de ${s.critical} °C`], ['low', `En dessous de ${s.min} °C`], ['stale', `Aucune mesure depuis plus de ${s.offlineAfterS} s`]] as const).map(([k, t]) => <li key={k} className="flex flex-wrap justify-between gap-x-4 py-2.5"><StateTag state={k} /><span className="text-soft">{t}</span></li>)}
            </ul>
            <p className="mt-3 text-sm text-soft">Seuils choisis pour l’expérience. Ils ne constituent pas une certification sanitaire ou réglementaire.</p>
          </section>
        </div>
      </div>
    </>
  )
}

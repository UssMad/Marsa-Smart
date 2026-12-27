import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Maquette } from '../components/Maquette'
import { Dashboard } from '../components/Dashboard'
import { ReturnLoop } from '../components/ReturnLoop'
import { Versus } from '../components/Versus'
import { PageHead, Section, useTitle } from '../components/ui'
import { CHAIN, COOLING, PARTS } from '../content/fr'
import { CRATES, useData } from '../data/store'
import { useCrates } from '../data/useCrate'
import { NA, duration, pct, temp } from '../lib/format'
import type { CrateId } from '../lib/types'
import { DataFlow } from '../home/DataFlow'
import { Pic } from '../motion/media'

const TOC = [['problematique', 'Problématique'], ['fonctionnement', 'Fonctionnement'], ['prototype', 'Prototype'], ['flux', 'Flux logistiques'], ['retour', 'Retour des plaques'], ['comparaison', 'Comparaison'], ['dashboard', 'Dashboard'], ['tracabilite', 'Traçabilité'], ['recommandations', 'Recommandations']] as const

function RiskChain() {
  const [i, setI] = useState(0)
  return (
    <div>
      <div className="overflow-x-auto pb-3">
        <ol className="flex min-w-[56rem]">
          {CHAIN.map((s, n) => (
            <li key={s.name} className="flex-1">
              <button aria-pressed={i === n} onClick={() => setI(n)} className={`h-full w-full border-t-4 pt-3 pr-3 text-left font-bold ${i === n ? 'border-cyan text-ink' : 'border-line text-soft hover:border-ocean'}`}>{s.name}</button>
            </li>
          ))}
        </ol>
      </div>
      <div className="mt-4 bg-tint px-6 py-6 md:px-8" aria-live="polite">
        <h3 className="text-xl">{CHAIN[i].name} : ce qui peut arriver</h3>
        <p className="mt-1.5 max-w-[65ch] text-lg">{CHAIN[i].risk}</p>
      </div>
    </div>
  )
}

function Comparison() {
  const { kpis, gap, session } = useCrates()
  const r = (label: string, f: (c: CrateId) => string) => <tr key={label} className="border-b border-line"><th scope="row" className="py-3 pr-4 font-medium">{label}</th>{(['A', 'B'] as const).map((c) => <td key={c} className="w-[30%] py-3 pr-2 font-bold tabular-nums">{f(c)}</td>)}</tr>
  const cond = session.conditions
  const conditions = [['Température initiale', cond.initial], ['Température ambiante', cond.ambient], ['Position des sondes', cond.probes], ['Exposition', cond.exposure], ['Quantité de poisson', cond.fish], ['Quantité de glace', cond.ice], ['Nombre et masse des plaques', cond.plates]] as const
  const missing = conditions.filter(([, v]) => !v).length
  return (
    <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
      <table className="w-full self-start text-left">
        <caption className="mb-3 text-left font-semibold text-soft">{session.name}, depuis le début</caption>
        <thead><tr className="border-b-2 border-ink"><td /><th scope="col" className="py-2">Caisse A</th><th scope="col" className="py-2">Caisse B</th></tr></thead>
        <tbody>
          {r('Refroidissement', (c) => COOLING[CRATES[c].cooling])}
          {r('Température actuelle', (c) => temp(kpis[c].current))}
          {r('Minimum', (c) => temp(kpis[c].min))}
          {r('Maximum', (c) => temp(kpis[c].max))}
          {r('Moyenne', (c) => temp(kpis[c].mean))}
          {r('Durée de surveillance', (c) => duration(kpis[c].monitoredMs))}
          {r('Durée hors seuil', (c) => duration(kpis[c].outMs))}
          {r('Excursions', (c) => String(kpis[c].excursions?.length ?? NA))}
          {r('Taux de conformité', (c) => pct(kpis[c].compliance))}
          {r('Autonomie observée', (c) => { const a = kpis[c].autonomy; return a ? `${a.atLeast ? 'Au moins ' : ''}${duration(a.ms)}` : NA })}
          <tr><th scope="row" className="py-3 font-medium">Écart A moins B</th><td colSpan={2} className="py-3 font-bold">{temp(gap, true)}</td></tr>
        </tbody>
      </table>
      <div>
        <h3 className="text-xl">Conditions de l’expérience</h3>
        <dl className="mt-3 divide-y divide-line border-y border-line">{conditions.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2.5"><dt className="text-soft">{k}</dt><dd className="text-right font-semibold">{v ?? 'Non renseigné'}</dd></div>)}</dl>
        {missing > 0 && <p className="mt-4 font-semibold text-watch">{missing} conditions ne sont pas renseignées. La comparaison ne permet pas encore de conclure.</p>}
        {session.simulated && <p className="mt-3">Ces chiffres viennent d’un scénario inventé. Ils montrent l’outil, pas la performance des plaques.</p>}
      </div>
    </div>
  )
}

/** Le sommaire suit la lecture et montre la section en cours. */
function Toc() {
  const [at, setAt] = useState('')
  const list = useRef<HTMLUListElement>(null)
  useEffect(() => {
    const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setAt(e.target.id) }), { rootMargin: '-30% 0px -65% 0px' })
    TOC.forEach(([id]) => { const el = document.getElementById(id); if (el) o.observe(el) })
    return () => o.disconnect()
  }, [])
  useEffect(() => { const a = list.current?.querySelector<HTMLElement>('[aria-current]'), box = list.current?.parentElement; if (a && box) box.scrollTo({ left: a.offsetLeft - 40, behavior: 'smooth' }) }, [at])
  return <div className="toc sticky top-[var(--topbar)] z-30 border-b border-line bg-ground"><nav aria-label="Dans cette page" className="wrap overflow-x-auto [scrollbar-width:none]"><ul ref={list} className="relative flex gap-6 font-semibold whitespace-nowrap">{TOC.map(([id, t]) => <li key={id}><Link to={`#${id}`} aria-current={at === id ? 'location' : undefined} className={`inline-flex min-h-12 items-center border-b-[3px] transition-colors ${at === id ? 'border-cyan text-ink' : 'border-transparent text-soft hover:text-ink'}`}>{t}</Link></li>)}</ul></nav></div>
}

export default function Solution() {
  useTitle('Notre solution')
  const d = useData()
  const lot = d.lots[0]
  return (
    <>
      <PageHead title="Voir le froid, du quai à l’étal" image="port"><p>Le poisson change de mains plusieurs fois avant d’être vendu. MARSA SMART garde une trace de sa température entre chaque étape.</p></PageHead>
      <Toc />

      <Section id="problematique" title="Le froid se perd entre deux mains" intro="À l’arrivée, une caisse tiède ne dit pas où la chaleur est entrée. Choisissez une étape pour voir le risque."><RiskChain /></Section>

      <DataFlow id="fonctionnement" title="Le chemin d’une mesure" />

      <Section id="prototype" title="Ce qu’il y a dans le prototype">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
          <figure className="self-start lg:sticky lg:top-40"><Pic path="vue-eclatee" alt="Vue éclatée : sardines, plaques eutectiques, puis caisse bleue avec son boîtier" w={1024} h={1536} small={false} className="crate-shot mx-auto max-h-[70svh] w-auto" /><figcaption className="mt-3 text-center text-sm text-soft">Visuel illustratif du prototype. <Link to="/#caisse" className="font-semibold text-link underline underline-offset-4">Ouvrir la caisse en 3D</Link></figcaption></figure>
          <div className="divide-y divide-line border-y border-line">
            {PARTS.map((p, i) => (
              <details key={p.name} open={i === 0} className="group py-4">
                <summary className="text-xl font-bold">{p.name}<span className="mt-0.5 block text-base font-normal text-soft">{p.role}</span></summary>
                <dl className="mt-4 grid gap-4 sm:grid-cols-3 [&_dt]:text-sm [&_dt]:font-bold [&_dt]:text-link"><div><dt>Fonctionnement</dt><dd>{p.how}</dd></div><div><dt>Intérêt logistique</dt><dd>{p.use}</dd></div><div><dt>Limite</dt><dd>{p.limit}</dd></div></dl>
              </details>
            ))}
          </div>
        </div>
      </Section>

      <Section id="flux" title="Trois flux, six étapes" intro="Le poisson descend vers le consommateur, l’argent remonte vers le pêcheur, l’information circule dans les deux sens." className="bg-navy text-white [&_p]:text-white/90">
        <Maquette />
        <div className="overflow-x-auto pb-4" tabIndex={0} role="region" aria-label="Tableau des flux, défilement horizontal">
          <table className="w-full min-w-[70rem] table-fixed text-left align-top">
            <thead><tr><td className="w-32" />{CHAIN.map((s) => <th key={s.name} scope="col" className="px-3 pb-4 align-bottom text-lg leading-tight">{s.name}</th>)}</tr></thead>
            <tbody className="[&_td]:border-t [&_td]:border-white/20 [&_td]:px-3 [&_td]:py-4 [&_td]:align-top [&_td]:text-[0.95rem] [&_th]:border-t [&_th]:border-white/20 [&_th]:py-4 [&_th]:align-top">
              <tr><th scope="row" className="text-[#22c7ea]">Physique</th>{CHAIN.map((s) => <td key={s.name}>{s.physical}</td>)}</tr>
              <tr><th scope="row" className="text-[#8df0b0]">Information</th>{CHAIN.map((s) => <td key={s.name}>{s.info}</td>)}</tr>
              <tr><th scope="row" className="text-[#ffd27a]">Financier</th>{CHAIN.map((s) => <td key={s.name}>{s.money}</td>)}</tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="retour" title="Le retour des plaques" intro="Tous les pêcheurs n’ont pas de congélateur. Nous proposons un point collectif au port, avec une consigne. Cette organisation reste à valider : elle n’existe pas encore."><ReturnLoop /></Section>
      <Section id="comparaison" title="Plaques ou glace ?" intro="Deux caisses partent ensemble. La A contient des plaques eutectiques, la B de la glace." className="border-t border-line"><Versus detail /><div className="mt-14"><Comparison /></div></Section>
      <Section id="dashboard" title="Dashboard de surveillance thermique" className="border-t border-line"><Dashboard /></Section>

      <Section id="tracabilite" title="Chaque lot a sa fiche" className="border-t border-line" intro="Espèce, zone de pêche, port, heures de pêche et de mise en caisse : la fiche s’ouvre avec le numéro du lot ou le QR code de la caisse.">
        <div className="flex flex-wrap gap-3"><Link to="/tracabilite" className="btn btn-main">Chercher un lot</Link>{lot && <Link to={`/tracabilite/${lot.id}`} className="btn btn-line">Voir un exemple fictif</Link>}</div>
      </Section>
    </>
  )
}

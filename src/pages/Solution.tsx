import { ArrowDown, ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { img } from '../assets'
import { Maquette } from '../components/Maquette'
import { Dashboard } from '../components/Dashboard'
import { PageHead, Section, useTitle } from '../components/ui'
import { CHAIN, COOLING, PARTS, RETURN_LOOP } from '../content/fr'
import { CRATES, useData } from '../data/store'
import { useCrates } from '../data/useCrate'
import { NA, duration, pct, temp } from '../lib/format'
import type { CrateId } from '../lib/types'

const TOC = [['problematique', 'Problématique'], ['fonctionnement', 'Fonctionnement'], ['prototype', 'Prototype'], ['flux', 'Flux logistiques'], ['comparaison', 'Comparaison'], ['dashboard', 'Dashboard'], ['tracabilite', 'Traçabilité'], ['recommandations', 'Recommandations']] as const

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

const NODES = [
  { name: 'Sondes DS18B20', by: 'fil', text: 'Mesurent la température dans chaque caisse.' }, { name: 'ESP32', by: 'WiFi', text: 'Lit les sondes et prépare l’envoi.' },
  { name: 'ThingSpeak', by: 'Internet', text: 'Reçoit et horodate chaque relevé.' }, { name: 'MARSA SMART', by: 'navigateur', text: 'Vérifie les mesures et calcule les indicateurs.' },
  { name: 'Utilisateur', by: '', text: 'Consulte la caisse depuis un QR code.' },
]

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

export default function Solution() {
  useTitle('Notre solution')
  const d = useData()
  const lot = d.lots[0]
  return (
    <>
      <PageHead title="Voir le froid, du quai à l’étal"><p>Le poisson change de mains plusieurs fois avant d’être vendu. MARSA SMART garde une trace de sa température entre chaque étape.</p></PageHead>
      <nav aria-label="Dans cette page" className="wrap overflow-x-auto"><ul className="flex gap-6 border-b border-line py-3 font-semibold whitespace-nowrap">{TOC.map(([id, t]) => <li key={id}><Link to={`#${id}`} className="text-link underline-offset-4 hover:underline">{t}</Link></li>)}</ul></nav>

      <Section id="problematique" title="Le froid se perd entre deux mains" intro="À l’arrivée, une caisse tiède ne dit pas où la chaleur est entrée. Choisissez une étape pour voir le risque."><RiskChain /></Section>

      <Section id="fonctionnement" title="Le chemin d’une mesure" className="bg-tint">
        <ol className="flex flex-col gap-2 lg:flex-row lg:items-stretch">
          {NODES.map((n, i) => (
            <li key={n.name} className="flex flex-1 flex-col gap-2 lg:flex-row lg:items-center">
              <div className="flex-1 self-stretch bg-panel px-5 py-5"><h3>{n.name}</h3><p className="mt-1 text-[0.95rem] text-soft">{n.text}</p></div>
              {n.by && <span className="flex items-center gap-2 px-2 text-sm font-semibold text-link lg:flex-col lg:gap-0 lg:px-0">{n.by}<ArrowRight size={20} aria-hidden className="hidden lg:block" /><ArrowDown size={18} aria-hidden className="lg:hidden" /></span>}
            </li>
          ))}
        </ol>
        <p className="mt-6 max-w-[70ch]">Ce chemin est numérique. Le poisson, les caisses et les plaques suivent le leur, décrit dans les <Link to="#flux" className="font-semibold text-link underline underline-offset-4">flux logistiques</Link>.</p>
      </Section>

      <Section id="prototype" title="Ce qu’il y a dans le prototype">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
          <figure className="self-start lg:sticky lg:top-36"><img src={img.quai} alt="Caisse bleue remplie de poisson et de glace, avec un boîtier capteur accroché au bord" width={701} height={380} loading="lazy" className="w-full" /><figcaption className="mt-2 text-sm text-soft">Visuel illustratif du prototype.</figcaption></figure>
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
        <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_1.8fr] lg:gap-14">
          <div><h3 className="font-display text-3xl">Le retour des plaques</h3><p className="mt-3">Tous les pêcheurs n’ont pas de congélateur. Nous proposons un point collectif au port, avec une consigne. Cette organisation reste à valider : elle n’existe pas encore.</p></div>
          <ol className="divide-y divide-white/20 border-y border-white/20">{RETURN_LOOP.map((s, i) => <li key={s.name} className="grid grid-cols-[2.5rem_1fr] items-baseline gap-x-3 py-3 sm:grid-cols-[2.5rem_14rem_1fr]"><span className="num text-2xl text-turq">{i + 1}</span><b>{s.name}</b><span className="col-start-2 text-white/90 sm:col-start-3">{s.text}</span></li>)}</ol>
        </div>
      </Section>

      <Section id="comparaison" title="Plaques ou glace ?" intro="Deux caisses partent ensemble. La A contient des plaques eutectiques, la B de la glace."><Comparison /></Section>
      <Section id="dashboard" title="Dashboard de surveillance thermique" className="border-t border-line"><Dashboard /></Section>

      <Section id="tracabilite" title="Chaque lot a sa fiche" className="bg-tint" intro="Espèce, zone de pêche, port, heures de pêche et de mise en caisse : la fiche s’ouvre avec le numéro du lot ou le QR code de la caisse.">
        <div className="flex flex-wrap gap-3"><Link to="/tracabilite" className="btn btn-main">Chercher un lot</Link>{lot && <Link to={`/tracabilite/${lot.id}`} className="btn btn-line">Voir un exemple fictif</Link>}</div>
      </Section>
    </>
  )
}

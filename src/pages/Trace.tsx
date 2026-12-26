import { Search } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CompareChart } from '../components/CompareChart'
import { QrCard } from '../components/QrCard'
import { OnlineTag, PageHead, Section, StateTag, useTitle } from '../components/ui'
import { COOLING, DISCLAIMER, EVENTS } from '../content/fr'
import { CRATES, useData } from '../data/store'
import { useCrates } from '../data/useCrate'
import { bare, clockS, duration, full, pct, temp } from '../lib/format'
import { completeness } from '../lib/kpi'
import type { CrateId, EventType } from '../lib/types'

/** Accepte CAISSE-A, caisse1, A, 1. */
export function parseCrate(v: string): CrateId | null {
  const m = v.trim().toUpperCase().match(/^(?:CAISSE)?[\s-]*([AB12])$/)
  return m ? (m[1] === 'A' || m[1] === '1' ? 'A' : 'B') : null
}

function LotSearch() {
  const d = useData()
  const go = useNavigate()
  const [q, setQ] = useState('')
  const [err, setErr] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const v = q.trim()
    if (!v) return setErr('Entrez un numéro de lot ou un identifiant de caisse.')
    const lot = d.lots.find((l) => l.id.toLowerCase() === v.toLowerCase())
    const crate = parseCrate(v)
    if (lot) go(`/tracabilite/${lot.id}`)
    else if (crate) go(`/caisse/${CRATES[crate].code}`)
    else setErr(`Aucun lot ni caisse « ${v} ». Vérifiez le numéro écrit sous le QR code.`)
  }
  return (
    <form onSubmit={submit} noValidate className="max-w-2xl">
      <label htmlFor="q" className="font-bold">Numéro de lot ou identifiant de caisse</label>
      <div className="mt-2 flex flex-wrap gap-2">
        <input id="q" className="field min-h-12 flex-1 basis-60 text-lg" value={q} onChange={(e) => { setQ(e.target.value); setErr('') }} placeholder="CAISSE-A" autoComplete="off" aria-invalid={!!err} aria-describedby={err ? 'q-err' : undefined} />
        <button className="btn btn-main min-h-12"><Search size={18} aria-hidden />Chercher</button>
      </div>
      {err && <p id="q-err" role="alert" className="mt-2 font-semibold text-crit">{err}</p>}
    </form>
  )
}

export function Trace() {
  useTitle('Traçabilité')
  const d = useData()
  return (
    <>
      <PageHead title="D’où vient ce poisson ?"><p>Entrez le numéro du lot, ou scannez le QR code de la caisse avec l’appareil photo du téléphone.</p></PageHead>
      <div className="wrap space-y-16 py-12">
        <LotSearch />
        <section><h2 className="text-4xl">{d.mode === 'demo' ? 'Lots fictifs à consulter' : 'Lots publiés'}</h2>
          {d.lots.length ? <ul className="mt-5 divide-y divide-line border-y border-line">{d.lots.map((l) => <li key={l.id}><Link to={`/tracabilite/${l.id}`} className="grid gap-x-6 py-4 hover:bg-tint sm:grid-cols-[14rem_1fr_auto]"><b className="text-link underline underline-offset-4">{l.id}</b><span>{l.species}, {l.port}</span><span className="text-soft">Caisse {l.crate}</span></Link></li>)}</ul> : <p className="mt-4 text-soft">Aucun lot n’est encore publié.</p>}
        </section>
        <section><h2 className="text-4xl">QR codes du stand</h2>
          <div className="mt-6 grid gap-10 lg:grid-cols-2">
            <QrCard path="/" title="Le projet" file="qr-marsa-smart" /><QrCard path="/solution#dashboard" title="Le dashboard" file="qr-dashboard" />
            <QrCard path="/caisse/CAISSE-A" title="Caisse A" file="qr-caisse-a" /><QrCard path="/caisse/CAISSE-B" title="Caisse B" file="qr-caisse-b" />
            {!__STANDALONE__ && <QrCard path="/catalogue" title="Le catalogue et le dépliant" file="qr-catalogue" />}
          </div>
        </section>
      </div>
    </>
  )
}

const JOURNEY: [string, EventType[]][] = [['Capture', ['capture']], ['Débarquement', ['landing']], ['Mise en caisse', ['boxing']], ['Criée', ['handover']], ['Transport', ['departure', 'arrival']], ['Commercialisation', []]]

export function LotPage() {
  const { lotId = '' } = useParams()
  const d = useData()
  const lot = d.lots.find((l) => l.id.toLowerCase() === lotId.toLowerCase())
  const v = useCrates(lot?.sessionId)
  useTitle(lot ? `Lot ${lot.id}` : 'Lot introuvable')
  if (!lot) return <><PageHead title="Lot introuvable"><p>Aucun lot publié ne porte le numéro « {lotId} ».</p></PageHead><div className="wrap py-12"><LotSearch /></div></>
  const k = v.kpis[lot.crate]
  const events = d.events.filter((e) => e.sessionId === lot.sessionId && e.crates.includes(lot.crate))
  const NR = 'Non renseigné'
  const rows: [string, string][] = [
    ['Espèce', lot.species ?? NR], ['Origine géographique', lot.origin ?? NR], ['Zone de pêche', lot.zone ?? NR], ['Port de débarquement', lot.port ?? NR],
    ['Date et heure de pêche', full(lot.caughtAt)], ['Mise en caisse', full(lot.boxedAt)], ['Temps écoulé depuis la capture', lot.caughtAt === null ? NR : duration(d.now - lot.caughtAt)],
    ['Caisse', CRATES[lot.crate].code], ['Refroidissement', COOLING[CRATES[lot.crate].cooling]],
  ]
  return (
    <>
      <PageHead title={`Lot ${lot.id}`}>{lot.simulated && <p className="font-bold text-[#ffd27a]">Lot fictif, créé pour la démonstration.</p>}</PageHead>
      <div className="wrap grid gap-x-16 gap-y-14 py-12 lg:grid-cols-[1.15fr_1fr]">
        <section><h2 className="text-4xl">Identité du lot</h2>
          <dl className="mt-5 divide-y divide-line border-y border-line">{rows.map(([a, b]) => <div key={a} className="flex flex-wrap justify-between gap-x-6 py-3"><dt className="text-soft">{a}</dt><dd className={b === NR ? 'text-watch font-semibold' : 'font-bold'}>{b}</dd></div>)}</dl>
          <p className="mt-3 text-soft">Fiche complète à {pct(completeness(lot))}.</p>
        </section>
        <section><h2 className="text-4xl">Parcours</h2>
          <ol className="mt-5 border-l-4 border-cyan">{JOURNEY.map(([name, types]) => { const es = events.filter((e) => types.includes(e.type)); return (
            <li key={name} className="py-3 pl-6"><h3 className="text-lg">{name}</h3>{es.length ? es.map((e) => <p key={e.id} className="text-soft">{es.length > 1 && `${EVENTS[e.type]}, `}{full(e.t)}</p>) : <p className="font-semibold text-watch">Non renseignée</p>}</li>) })}</ol>
        </section>
        <section className="lg:col-span-2"><h2 className="text-4xl">Historique thermique</h2>
          <p className="mt-3 mb-6 text-lg">{v.ended ? 'Surveillance terminée.' : <StateTag state={k.state} />} De {temp(k.min)} à {temp(k.max)}, {pct(k.compliance)} du temps mesuré dans la plage cible.</p>
          <CompareChart split={v.split} crates={[lot.crate]} probe="internal" from={v.from} to={v.to} settings={d.settings} events={events} name={`marsa-smart-${lot.sessionId}-${lot.id}`} />
          <p className="mt-6 max-w-[75ch] font-semibold">{DISCLAIMER}</p>
        </section>
        <section className="lg:col-span-2"><QrCard path={`/tracabilite/${lot.id}`} title={`QR code du lot ${lot.id}`} file={`qr-${lot.id}`} /></section>
      </div>
    </>
  )
}

export function CratePage() {
  const { crateId = '' } = useParams()
  const id = parseCrate(crateId)
  const d = useData()
  const v = useCrates()
  useTitle(id ? `Caisse ${id}` : 'Caisse introuvable')
  if (!id) return <><PageHead title="Caisse introuvable"><p>Aucune caisse ne porte l’identifiant « {crateId} ».</p></PageHead><div className="wrap py-12"><LotSearch /></div></>
  const k = v.kpis[id], other = id === 'A' ? 'B' : 'A'
  const lot = d.lots.find((l) => l.crate === id && l.sessionId === v.session.id)
  return (
    <>
      <PageHead title={`Caisse ${id}`}>
        <p>{COOLING[CRATES[id].cooling]}</p>
        <p className="num mt-6 text-[clamp(7rem,5rem+10vw,12rem)] text-white">{bare(k.current)}<span className="text-[0.35em]"> °C</span></p>
        <p className="mt-5 flex flex-wrap gap-x-6"><StateTag state={k.state} sea /><OnlineTag online={k.online} /><span>Mesure de {clockS(k.lastT)}</span></p>
      </PageHead>
      <Section title="Ce que vous regardez" intro={id === 'A' ? 'Cette caisse garde le poisson au froid avec des plaques eutectiques réutilisables. Une sonde y relève la température toutes les 20 secondes.' : 'Cette caisse sert de témoin. Elle garde le poisson au froid avec de la glace, comme d’habitude, pour comparer avec la caisse A.'} className="pt-4 md:pt-6">
        <div className="flex flex-wrap gap-3">
          {lot && <Link className="btn btn-main" to={`/tracabilite/${lot.id}`}>Voir le poisson de cette caisse</Link>}
          <Link className="btn btn-line" to={`/caisse/${CRATES[other].code}`}>Voir la caisse {other}</Link>
          <Link className="btn btn-line" to="/solution#dashboard">Ouvrir le dashboard</Link>
        </div>
        <div className="mt-10"><CompareChart split={v.split} crates={['A', 'B']} probe="internal" from={v.from} to={v.to} settings={d.settings} events={d.events.filter((e) => e.sessionId === v.session.id)} tools={false} height={300} name="caisse" /></div>
      </Section>
    </>
  )
}

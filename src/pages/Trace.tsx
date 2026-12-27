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
import { Swap } from '../motion/bits'
import { Pic } from '../motion/media'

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
      <PageHead title="D’où vient ce poisson ?" image="journey/03-criee"><p>Entrez le numéro du lot, ou scannez le QR code de la caisse avec l’appareil photo du téléphone.</p></PageHead>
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

const JOURNEY: [string, EventType[], string?][] = [['Capture', ['capture'], 'journey/01-pecheur'], ['Débarquement', ['landing'], 'journey/02-debarquement'], ['Mise en caisse', ['boxing']], ['Criée', ['handover'], 'journey/03-criee'], ['Transport', ['departure', 'arrival'], 'journey/05-transport'], ['Commercialisation', [], 'journey/06-poissonnerie']]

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
    ['Lot', lot.id], ['Espèce', lot.species ?? NR], ['Origine géographique', lot.origin ?? NR], ['Zone de pêche', lot.zone ?? NR], ['Port de débarquement', lot.port ?? NR],
    ['Date et heure de pêche', full(lot.caughtAt)], ['Mise en caisse', full(lot.boxedAt)], ['Temps écoulé depuis la capture', lot.caughtAt === null ? NR : duration(d.now - lot.caughtAt)],
    ['Caisse', CRATES[lot.crate].code], ['Refroidissement', COOLING[CRATES[lot.crate].cooling]],
  ]
  const FACTS = [['Port de débarquement', lot.port ?? NR], ['Pêché il y a', lot.caughtAt === null ? NR : duration(d.now - lot.caughtAt)], ['Température actuelle', v.ended ? 'Session terminée' : temp(k.current)], ['Temps dans la plage cible', pct(k.compliance)]] as const
  return (
    <>
      <PageHead title={lot.species ?? `Lot ${lot.id}`} image="journey/01-pecheur"><p className="text-xl font-bold">Lot {lot.id}</p>{lot.simulated && <p className="mt-1 font-bold text-[#ffd27a]">Lot fictif, créé pour la démonstration.</p>}</PageHead>
      <div className="wrap pt-6"><dl className="grid gap-x-10 gap-y-6 border-b border-line pb-9 sm:grid-cols-2 lg:grid-cols-4 [&_dd]:font-display [&_dd]:text-[clamp(1.8rem,1.4rem+1.2vw,2.8rem)] [&_dd]:leading-tight [&_dd]:font-bold [&_dt]:text-soft">{FACTS.map(([a, b]) => <div key={a}><dt>{a}</dt><dd className={b === NR ? 'text-watch' : ''}>{b}</dd></div>)}</dl></div>
      <div className="wrap grid gap-x-16 gap-y-14 py-12 lg:grid-cols-[1.15fr_1fr]">
        <section><h2 className="text-4xl">Identité du lot</h2>
          <dl className="mt-5 divide-y divide-line border-y border-line">{rows.map(([a, b]) => <div key={a} className="flex flex-wrap justify-between gap-x-6 py-3"><dt className="text-soft">{a}</dt><dd className={b === NR ? 'text-watch font-semibold' : 'font-bold'}>{b}</dd></div>)}</dl>
          <p className="mt-3 text-soft">Fiche complète à {pct(completeness(lot))}.</p>
        </section>
        <section><h2 className="text-4xl">Parcours</h2>
          <ol className="mt-6">{JOURNEY.map(([name, types, pic]) => { const es = events.filter((e) => types.includes(e.type)); return (
            <li key={name} className="group relative grid grid-cols-[1.25rem_1fr_auto] gap-x-5 pb-7 last:pb-0"><span aria-hidden className={`absolute top-3 bottom-0 left-[8px] w-1 group-last:hidden ${es.length ? 'bg-cyan' : 'bg-line'}`} /><span aria-hidden className={`relative mt-1.5 size-5 rounded-full border-4 border-ground ${es.length ? 'bg-cyan' : 'bg-line'}`} /><div><h3 className="text-xl">{name}</h3>{es.length ? es.map((e) => <p key={e.id} className="text-soft">{es.length > 1 && `${EVENTS[e.type]}, `}{full(e.t)}</p>) : <p className="font-semibold text-watch">Non renseignée</p>}</div><Pic path={pic ?? (lot.crate === 'A' ? 'caisse-plaques' : 'caisse-glace')} alt="" w={1500} h={844} sizes="9rem" className={`aspect-video w-28 sm:w-40 ${pic ? 'object-cover' : 'object-contain'} ${es.length ? '' : 'opacity-40'}`} /></li>) })}</ol>{!__STANDALONE__ && <p className="mt-3 text-sm text-soft">Images d’illustration, pas des photos de ce lot.</p>}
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
      <PageHead title={`Caisse ${id}`} cutout={id === 'A' ? 'caisse-plaques' : 'caisse-glace'}>
        <p>{COOLING[CRATES[id].cooling]}</p>
        <p className="num mt-6 text-[clamp(7rem,5rem+10vw,12rem)] text-white"><Swap value={k.current}>{bare(k.current)}</Swap><span className="text-[0.35em]"> °C</span></p>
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

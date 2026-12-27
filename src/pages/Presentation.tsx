import { Maximize2, Pause, Play, Settings2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { img } from '../assets'
import { CompareChart } from '../components/CompareChart'
import { SourceStrip } from '../components/Layout'
import { QrCode, usePublicUrl } from '../components/QrCard'
import { OnlineTag, StateTag, useTitle } from '../components/ui'
import { gapText } from '../components/Versus'
import { ALERTS, COOLING, STEPS } from '../content/fr'
import { VOYAGE } from '../content/voyage'
import { CRATES, useData } from '../data/store'
import { useCrates } from '../data/useCrate'
import { headline } from '../lib/alerts'
import { bare, clock, clockS, duration, full, pct, temp } from '../lib/format'
import { Swap } from '../motion/bits'
import { Backdrop, Pic } from '../motion/media'

const SLIDES = ['Projet', 'Températures', 'Comparaison', 'Trajet', 'Traçabilité', 'QR code'] as const
interface Tour { every: number; on: number[] }
const DEFAULT: Tour = { every: 20, on: [0, 1, 2, 3, 4, 5] }
const saved = (): Tour => { try { const t = JSON.parse(localStorage.getItem('marsa-tv') ?? '') as Tour; return [10, 20, 40].includes(t.every) && Array.isArray(t.on) && t.on.length ? { every: t.every, on: t.on.filter((i) => i in SLIDES) } : DEFAULT } catch { return DEFAULT } }

/** Les sept étapes, une image après l'autre pendant la durée de l'écran. */
function Trip({ every }: { every: number }) {
  const [at, setAt] = useState(0)
  useEffect(() => { const t = setInterval(() => setAt((i) => (i + 1) % 7), (every * 1000) / 7); return () => clearInterval(t) }, [every])
  const s = VOYAGE[at]
  return (
    <div className="flex h-full flex-col gap-[2vh]">
      <h1 className="text-[clamp(2.2rem,6.5vh,5rem)]">Sept étapes, sept occasions de perdre le froid</h1>
      <div className="grid min-h-0 flex-1 gap-[3vw] lg:grid-cols-[1.5fr_1fr]">
        <div className="relative min-h-60 overflow-hidden">{VOYAGE.map((v, i) => <Pic key={v.name} path={v.pic} alt={i === at ? `Illustration, étape ${v.name}` : ''} w={1500} h={844} small={false} className={`absolute inset-0 size-full object-cover transition-opacity duration-700 ${i === at ? '' : 'opacity-0'}`} />)}</div>
        <div key={at} className="step-in self-center text-[clamp(1.1rem,2.7vh,2.1rem)]"><p className="font-display text-[clamp(2.6rem,9vh,7rem)] leading-none font-bold text-turq">{s.name}</p><p className="mt-[3vh] font-bold">Ce qui peut arriver</p><p>{s.risk}</p><p className="mt-[2vh] font-bold">Ce que MARSA SMART montre</p><p>{s.see}</p></div>
      </div>
      <ol className="hidden gap-2 text-[clamp(0.9rem,2vh,1.5rem)] md:flex font-semibold">{VOYAGE.map((v, i) => <li key={v.name} className={`flex-1 border-t-4 pt-2 transition-colors duration-500 ${i <= at ? 'border-cyan' : 'border-white/25 text-white/75'}`}>{v.name}</li>)}</ol>
    </div>
  )
}

/** Écran de stand 16:9 : lisible à plusieurs mètres, sans menu. */
export default function Presentation() {
  useTitle('Mode présentation')
  const [slide, setSlide] = useState(1), [auto, setAuto] = useState(true), [setup, setSetup] = useState(false)
  const [tour, setTour] = useState(saved)
  const d = useData()
  const v = useCrates()
  const localOnly = /^http:/.test(usePublicUrl('/'))
  useEffect(() => { try { localStorage.setItem('marsa-tv', JSON.stringify(tour)) } catch { /* sans stockage */ } }, [tour])
  useEffect(() => {
    if (!auto) return
    const id = setTimeout(() => setSlide((s) => tour.on.find((i) => i > s) ?? tour.on[0]), tour.every * 1000)
    return () => clearTimeout(id)
  }, [auto, slide, tour])
  const active = headline(v.alerts), lot = d.lots.find((l) => l.sessionId === v.session.id) ?? d.lots[0]
  const flip = (i: number) => setTour((t) => { const on = t.on.includes(i) ? t.on.filter((x) => x !== i) : [...t.on, i].sort(); return on.length ? { ...t, on } : t })
  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-abyss text-white lg:h-dvh">
      <div aria-hidden className="absolute inset-0 -z-10">{slide === 0 ? <><Backdrop key="film" name="voyage-poisson" /><div className="absolute inset-0 bg-linear-to-r from-abyss via-abyss/85 to-abyss/25" /></> : <><Backdrop key="vague" name="vague-digitale-loop" className="opacity-45" media="object-bottom" /><div className="absolute inset-0 bg-abyss/40" /></>}</div>
      <SourceStrip />
      <header className="flex items-center justify-between gap-6 px-[3vw] py-[1.6vh]">
        <img src={img.white} alt="MARSA SMART" width={760} height={289} className="h-[clamp(3rem,10vh,8rem)] w-auto" />
        <p className="num text-right text-[clamp(1.6rem,4.6vh,3.6rem)]">{clockS(d.now)}{d.mode === 'demo' && <span className="block pt-1 font-sans text-[clamp(0.9rem,1.8vh,1.4rem)] font-semibold">heure simulée</span>}</p>
      </header>
      <main key={slide} className="page-in min-h-0 flex-1 px-[3vw] pb-[1vh]">
        {slide === 0 && <div className="flex h-full max-w-[62vw] flex-col justify-center max-lg:max-w-none"><h1 className="text-[clamp(2.6rem,min(13vh,12vw),10rem)] leading-[0.95]">La chaîne du froid devient intelligente.</h1><ol className="mt-[4vh] space-y-[1.2vh] text-[clamp(1.1rem,2.7vh,2.2rem)]">{STEPS.map((s, i) => <li key={s.name} className="flex gap-4"><b className="num w-8 shrink-0 pt-1 text-turq">{i + 1}</b><span><b>{s.name}.</b> {s.text}</span></li>)}</ol><p className="mt-[3vh] text-[clamp(0.9rem,1.8vh,1.3rem)] text-white/85">Images d’illustration</p></div>}
        {slide === 1 && <div className="flex h-full flex-col gap-[1.5vh]"><h1 className="sr-only">Températures en direct</h1>
          <div className="grid gap-[2vw] md:grid-cols-2 lg:grid-cols-[1fr_1fr_0.75fr_auto]">
            {(['A', 'B'] as const).map((c) => <div key={c}><p className="text-[clamp(1.1rem,2.7vh,2.2rem)] font-bold">Caisse {c}, <span className="font-medium">{COOLING[CRATES[c].cooling].toLowerCase()}</span></p><p className="num mt-[1.5vh] text-[clamp(6rem,min(22vh,13vw),18rem)]"><Swap value={v.kpis[c].current}>{bare(v.kpis[c].current)}</Swap><span className="text-[0.35em]"> °C</span></p><p className="mt-[1.5vh] flex flex-wrap gap-x-6 text-[clamp(1rem,2.4vh,1.9rem)]"><StateTag state={v.kpis[c].state} sea /><OnlineTag online={v.kpis[c].online} /></p></div>)}
            <div><p className="text-[clamp(1.1rem,2.7vh,2.2rem)] font-bold">Écart A moins B</p><p className="num mt-[1.5vh] text-[clamp(4rem,14vh,11rem)] text-turq"><Swap value={v.gap}>{bare(v.gap, true)}</Swap><span className="text-[0.4em]"> °C</span></p>{active.length > 0 && <ul className="mt-[2vh] space-y-1 text-[clamp(1rem,2.2vh,1.7rem)] font-bold text-[#ffc2bd]">{active.slice(0, 2).map((a) => <li key={a.id}>{ALERTS[a.type]}, caisse {a.crate}</li>)}</ul>}</div>
            <div className="hidden lg:block"><QrCode path="/" className="size-[22vh]" /><p className="mt-2 max-w-[22vh] text-[clamp(0.85rem,1.7vh,1.3rem)] font-semibold">{localOnly ? 'Adresse locale : code inactif sur un téléphone' : 'Suivre sur mon téléphone'}</p></div>
          </div>
          <div className="min-h-64 flex-1"><CompareChart split={v.split} crates={['A', 'B']} probe="internal" from={v.from} to={v.to} settings={d.settings} events={[]} tools={false} sea height="clamp(14rem, 33vh, 34rem)" name="tv" /></div>
        </div>}
        {slide === 2 && <div className="grid h-full items-center gap-[3vw] lg:grid-cols-[1fr_1.35fr]">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-1">{(['A', 'B'] as const).map((c) => <figure key={c} className="flex flex-col items-center gap-x-[1.5vw] lg:flex-row"><Pic path={c === 'A' ? 'caisse-plaques' : 'caisse-glace'} alt="" w={1536} h={1024} small={false} className="crate-shot h-[28vh] w-auto max-w-full object-contain" /><figcaption className="text-[clamp(1.1rem,3vh,2.4rem)] font-bold">Caisse {c}<span className="block text-[0.7em] font-medium">{COOLING[CRATES[c].cooling]}</span></figcaption></figure>)}</div>
          <div><h1 className="text-[clamp(2.4rem,7.5vh,6rem)]">Plaques ou glace ?</h1>
          <table className="mt-[1.5vh] w-full text-left text-[clamp(1rem,2.6vh,2.2rem)]"><thead><tr className="border-b-2 border-turq"><td /><th scope="col" className="py-2">Caisse A</th><th scope="col">Caisse B</th></tr></thead><tbody className="[&_td]:py-[0.8vh] [&_td]:font-bold [&_tr]:border-b [&_tr]:border-white/20">
            {([['Température actuelle', (c) => temp(v.kpis[c].current)], ['Température moyenne', (c) => temp(v.kpis[c].mean)], ['Maximum', (c) => temp(v.kpis[c].max)], ['Temps dans la plage cible', (c) => pct(v.kpis[c].compliance)], ['Durée hors seuil', (c) => duration(v.kpis[c].outMs)], ['Excursions', (c) => String(v.kpis[c].excursions?.length ?? '--')]] as [string, (c: 'A' | 'B') => string][]).map(([l, f]) => <tr key={l}><th scope="row" className="font-medium">{l}</th><td>{f('A')}</td><td>{f('B')}</td></tr>)}</tbody></table>
          <p className="mt-[1.5vh] text-[clamp(1.05rem,2.6vh,2rem)] font-bold text-turq">{gapText(v.gap)}</p>
          <p className="mt-[1vh] text-[clamp(1rem,2.2vh,1.6rem)]">{v.session.simulated ? 'Scénario inventé pour montrer l’outil. Ce n’est pas un résultat d’essai.' : 'Mesures brutes de la session en cours. Aucune conclusion scientifique.'}</p></div></div>}
        {slide === 3 && <Trip every={tour.every} />}
        {slide === 4 && <div className="grid h-full items-center gap-[4vw] lg:grid-cols-[1fr_1fr]"><div><h1 className="text-[clamp(2.6rem,min(11vh,11vw),8rem)]">Chaque lot a sa fiche</h1>{lot ? <><dl className="mt-[3vh] divide-y divide-white/20 border-y border-white/20 text-[clamp(1.1rem,2.8vh,2.2rem)]">{[['Lot', lot.id], ['Espèce', lot.species ?? 'Non renseigné'], ['Port de débarquement', lot.port ?? 'Non renseigné'], ['Pêché le', full(lot.caughtAt)], ['Caisse', CRATES[lot.crate].code]].map(([a, b]) => <div key={a} className="flex justify-between gap-6 py-[1.2vh]"><dt>{a}</dt><dd className="text-right font-bold">{b}</dd></div>)}</dl>{lot.simulated && <p className="mt-[2vh] text-[clamp(1rem,2.2vh,1.6rem)] font-bold text-[#ffd27a]">Lot fictif, créé pour la démonstration.</p>}</> : <p className="mt-[3vh] text-[clamp(1.1rem,2.8vh,2rem)]">Aucun lot n’est encore publié.</p>}</div><Pic path="journey/01-pecheur" alt="Illustration : un pêcheur remonte son filet" w={1536} h={1024} small={false} className="max-h-[66vh] w-full object-cover" /></div>}
        {slide === 5 && <div className="grid h-full items-center gap-[4vw] lg:grid-cols-[auto_1fr]"><QrCode path="/" className="size-[min(62vh,80vw)]" /><div><h1 className="text-[clamp(2.6rem,min(11vh,11vw),9rem)]">Suivez les caisses sur votre téléphone</h1><p className="mt-[3vh] text-[clamp(1.2rem,3vh,2.4rem)]">Scannez le code avec l’appareil photo. Aucune application à installer.</p>{localOnly && <p className="mt-[2vh] text-[clamp(1rem,2.4vh,1.8rem)] font-bold text-[#ffd27a]">Adresse locale : ce code ne marchera qu’après la mise en ligne du site.</p>}</div></div>}
      </main>
      {auto && <div aria-hidden className="h-1 bg-white/15"><div key={`${slide}-${tour.every}`} className="tour h-full origin-left bg-cyan" style={{ animationDuration: `${tour.every}s` }} /></div>}
      <footer className="flex flex-wrap items-center justify-between gap-3 bg-abyss/70 px-[3vw] py-[1.4vh]">
        <p className="font-semibold">Dernière synchronisation : {clock(d.sync.last)}</p>
        <div className="flex flex-wrap items-center gap-2">
          {SLIDES.map((s, i) => <button key={s} aria-pressed={slide === i} onClick={() => setSlide(i)} className={`btn ${slide === i ? 'btn-main' : 'btn-sea'}`}>{s}</button>)}
          <button className="btn btn-sea" onClick={() => setAuto(!auto)}>{auto ? <Pause size={17} aria-hidden /> : <Play size={17} aria-hidden />}{auto ? 'Arrêter la rotation' : 'Lancer la rotation'}</button>
          <div className="relative" onKeyDown={(e) => { if (e.key === 'Escape') setSetup(false) }}>
            <button className="btn btn-sea" aria-expanded={setup} aria-controls="tv-reglages" aria-label="Régler la rotation" onClick={() => setSetup(!setup)}><Settings2 size={17} aria-hidden /></button>
            {setup && <div id="tv-reglages" className="step-in absolute right-0 bottom-full z-20 mb-3 w-72 rounded-[6px] bg-panel p-5 text-ink shadow-2xl">
              <fieldset><legend className="mb-1.5 font-bold">Écrans affichés</legend>{SLIDES.map((s, i) => <label key={s} className="flex min-h-9 items-center gap-3"><input type="checkbox" className="size-5 accent-[#0369a1]" checked={tour.on.includes(i)} onChange={() => flip(i)} />{s}</label>)}</fieldset>
              <fieldset className="mt-3"><legend className="mb-1.5 font-bold">Durée de chaque écran</legend><div className="flex gap-1">{[10, 20, 40].map((n) => <button key={n} aria-pressed={tour.every === n} className={`btn flex-1 ${tour.every === n ? 'btn-main' : 'btn-line'}`} onClick={() => setTour({ ...tour, every: n })}>{n} s</button>)}</div></fieldset>
            </div>}
          </div>
          <button className="btn btn-sea" aria-label="Plein écran" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})}><Maximize2 size={17} aria-hidden /></button>
          <Link to="/temperatures" className="btn btn-sea" aria-label="Quitter le mode présentation"><X size={18} aria-hidden /></Link>
        </div>
      </footer>
    </div>
  )
}

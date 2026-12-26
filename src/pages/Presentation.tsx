import { Maximize2, Pause, Play, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { img } from '../assets'
import { CompareChart } from '../components/CompareChart'
import { SourceStrip } from '../components/Layout'
import { QrCode } from '../components/QrCard'
import { OnlineTag, StateTag, useTitle } from '../components/ui'
import { ALERTS, COOLING, STEPS } from '../content/fr'
import { CRATES, useData } from '../data/store'
import { useCrates } from '../data/useCrate'
import { headline } from '../lib/alerts'
import { bare, clock, clockS, duration, pct, temp } from '../lib/format'

const SLIDES = ['Projet', 'Températures', 'Comparaison', 'QR code'] as const
const EVERY_S = 20

/** Écran de stand 16:9 : lisible à plusieurs mètres, sans menu. */
export default function Presentation() {
  useTitle('Mode présentation')
  const [slide, setSlide] = useState(1)
  const [auto, setAuto] = useState(true)
  const d = useData()
  const v = useCrates()
  useEffect(() => {
    if (!auto) return
    const id = setInterval(() => setSlide((s) => (s + 1) % SLIDES.length), EVERY_S * 1000)
    return () => clearInterval(id)
  }, [auto, slide])
  const active = headline(v.alerts)
  return (
    <div className="flex min-h-dvh flex-col bg-navy text-white lg:h-dvh lg:overflow-hidden">
      <SourceStrip />
      <header className="flex items-center justify-between gap-6 px-[3vw] py-[1.6vh]">
        <img src={img.white} alt="MARSA SMART" width={760} height={289} className="h-[clamp(2.75rem,8vh,5.5rem)] w-auto" />
        <p className="num text-right text-[clamp(1.6rem,4.6vh,3.2rem)]">{clockS(d.now)}{d.mode === 'demo' && <span className="block pt-1 font-sans text-base font-semibold">heure simulée</span>}</p>
      </header>
      <main className="min-h-0 flex-1 px-[3vw] pb-[1vh]">
        {slide === 0 && <div className="grid h-full items-center gap-[3vw] lg:grid-cols-[1.1fr_1fr]"><div><h1 className="text-[clamp(3rem,11vh,8rem)]">La chaîne du froid devient intelligente.</h1><ol className="mt-[4vh] space-y-[1.2vh] text-[clamp(1.1rem,2.7vh,1.9rem)]">{STEPS.map((s, i) => <li key={s.name} className="flex gap-4"><b className="num w-8 shrink-0 pt-1 text-turq">{i + 1}</b><span><b>{s.name}.</b> {s.text}</span></li>)}</ol></div><img src={img.port} alt="" className="max-h-full w-full object-cover" /></div>}
        {slide === 1 && <div className="flex h-full flex-col gap-[1.5vh]"><h1 className="sr-only">Températures en direct</h1>
          <div className="grid gap-[2vw] md:grid-cols-2 lg:grid-cols-[1fr_1fr_0.8fr]">
            {(['A', 'B'] as const).map((c) => <div key={c}><p className="text-[clamp(1.1rem,2.7vh,2rem)] font-bold">Caisse {c}, <span className="font-medium">{COOLING[CRATES[c].cooling].toLowerCase()}</span></p><p className="num mt-[1.5vh] text-[clamp(6rem,min(23vh,15vw),17rem)]">{bare(v.kpis[c].current)}<span className="text-[0.35em]"> °C</span></p><p className="mt-[1.5vh] flex flex-wrap gap-x-6 text-[clamp(1rem,2.4vh,1.7rem)]"><StateTag state={v.kpis[c].state} sea /><OnlineTag online={v.kpis[c].online} /></p></div>)}
            <div><p className="text-[clamp(1.1rem,2.7vh,2rem)] font-bold">Écart A moins B</p><p className="num mt-[1.5vh] text-[clamp(4rem,14vh,10rem)] text-turq">{bare(v.gap, true)}<span className="text-[0.4em]"> °C</span></p>{active.length > 0 && <ul className="mt-[2vh] space-y-1 text-[clamp(1rem,2.2vh,1.6rem)] font-bold text-[#ffc2bd]">{active.slice(0, 2).map((a) => <li key={a.id}>{ALERTS[a.type]}, caisse {a.crate}</li>)}</ul>}</div>
          </div>
          <div className="min-h-64 flex-1"><CompareChart split={v.split} crates={['A', 'B']} probe="internal" from={v.from} to={v.to} settings={d.settings} events={[]} tools={false} sea height="clamp(15rem, 34vh, 26rem)" name="tv" /></div>
        </div>}
        {slide === 2 && <div className="flex h-full flex-col justify-center"><h1 className="text-[clamp(2.6rem,9vh,6.5rem)]">Plaques ou glace ?</h1>
          <table className="mt-[3vh] w-full text-left text-[clamp(1.1rem,3.4vh,2.4rem)]"><thead><tr className="border-b-2 border-turq"><td /><th scope="col" className="py-2">Caisse A</th><th scope="col">Caisse B</th></tr></thead><tbody className="[&_td]:py-[1.3vh] [&_td]:font-bold [&_tr]:border-b [&_tr]:border-white/20 [&_tbody_th]:font-medium">
            {([['Température moyenne', (c) => temp(v.kpis[c].mean)], ['Maximum', (c) => temp(v.kpis[c].max)], ['Temps dans la plage cible', (c) => pct(v.kpis[c].compliance)], ['Durée hors seuil', (c) => duration(v.kpis[c].outMs)], ['Excursions', (c) => String(v.kpis[c].excursions?.length ?? '--')]] as [string, (c: 'A' | 'B') => string][]).map(([l, f]) => <tr key={l}><th scope="row" className="font-medium">{l}</th><td>{f('A')}</td><td>{f('B')}</td></tr>)}</tbody></table>
          <p className="mt-[3vh] text-[clamp(1rem,2.4vh,1.6rem)]">{v.session.simulated ? 'Scénario inventé pour montrer l’outil. Ce n’est pas un résultat d’essai.' : 'Mesures brutes de la session en cours. Aucune conclusion scientifique.'}</p></div>}
        {slide === 3 && <div className="grid h-full items-center gap-[4vw] lg:grid-cols-[auto_1fr]"><QrCode path="/" className="size-[min(62vh,80vw)]" /><div><h1 className="text-[clamp(3rem,11vh,8rem)]">Suivez les caisses sur votre téléphone</h1><p className="mt-[3vh] text-[clamp(1.2rem,3vh,2rem)]">Scannez le code avec l’appareil photo. Aucune application à installer.</p></div></div>}
      </main>
      <footer className="flex flex-wrap items-center justify-between gap-3 px-[3vw] py-[1.4vh]">
        <p className="font-semibold">Dernière synchronisation : {clock(d.sync.last)}</p>
        <div className="flex flex-wrap items-center gap-2">
          {SLIDES.map((s, i) => <button key={s} aria-pressed={slide === i} onClick={() => setSlide(i)} className={`btn ${slide === i ? 'btn-main' : 'btn-sea'}`}>{s}</button>)}
          <button className="btn btn-sea" onClick={() => setAuto(!auto)}>{auto ? <Pause size={17} aria-hidden /> : <Play size={17} aria-hidden />}{auto ? 'Arrêter la rotation' : 'Lancer la rotation'}</button>
          <button className="btn btn-sea" aria-label="Plein écran" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})}><Maximize2 size={17} aria-hidden /></button>
          <Link to="/temperatures" className="btn btn-sea" aria-label="Quitter le mode présentation"><X size={18} aria-hidden /></Link>
        </div>
      </footer>
    </div>
  )
}

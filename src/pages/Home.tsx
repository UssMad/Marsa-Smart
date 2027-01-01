import { ArrowDown, ArrowRight, BookOpen } from 'lucide-react'
import { lazy, Suspense, useRef, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import bay from '../assets/baie.webp'
import { Films, Institutions } from '../components/Institutions'
import { Section, useTitle } from '../components/ui'
import { Versus } from '../components/Versus'
import { PILLARS, STEPS } from '../content/fr'
import { useData } from '../data/store'
import { DataFlow } from '../home/DataFlow'
import { Journey } from '../home/Journey'
import { Magnetic } from '../motion/bits'
import { useAlive } from '../motion/hooks'
import { Backdrop, MotionToggle, Pic, WaveEdge } from '../motion/media'

const CrateStage = lazy(() => import('../home/CrateStage'))
const Preview = lazy(() => import('../home/Preview'))
const n = (i: number) => ({ '--i': i }) as CSSProperties

export function Home() {
  useTitle('Accueil')
  const d = useData()
  const hero = useRef<HTMLElement>(null)
  const alive = useAlive(hero)
  return (
    <>
      <section ref={hero} data-alive={alive} className="relative flex min-h-[calc(100svh-var(--topbar))] flex-col overflow-hidden bg-abyss text-white lg:min-h-[max(34rem,calc(100svh-var(--topbar)-5.5rem))]">
        {__STANDALONE__ ? <img src={bay} alt="" className="absolute inset-0 size-full object-cover object-right" /> : <Backdrop name="MARSA-SMART-Hero-Waves" eager className="hero-sail" media="object-[82%_100%] lg:object-[100%_46%]" />}
        <div aria-hidden className="hero-shade absolute inset-0" />
        <div className="wrap relative flex flex-1 flex-col justify-start pt-9 pb-40 lg:justify-center lg:pt-6 lg:pb-32">
          <div className="hero-words max-w-[50rem]">
            <h1 className="text-[clamp(2.75rem,1.2rem+5vw,6rem)] leading-[0.95]"><span className="rise"><span>La chaîne du froid</span></span><span className="rise" style={n(1)}><span>devient intelligente.</span></span></h1>
            <p className="surface mt-5 text-[clamp(1.2rem,1rem+0.7vw,1.7rem)] font-bold text-turq" style={n(3)}>De la barque au marché, la maîtrise du froid.</p>
            <p className="surface mt-2 max-w-[46ch] text-lg" style={n(4)}>Deux caisses de poisson, une sonde dans chacune. Voyez à quelle heure leurs températures se séparent.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <span className="surface" style={n(5)}><Magnetic><Link to="/temperatures" className="btn btn-main">Voir les températures en direct</Link></Magnetic></span>
              <span className="surface" style={n(6)}><Link to="/solution" className="btn btn-sea bg-abyss/60">Découvrir notre solution</Link></span>
              <span className="surface" style={n(7)}><Link to="/tracabilite" className="btn btn-sea bg-abyss/60">Consulter la traçabilité</Link></span>
            </div>
          </div>
        </div>
        <div className="wrap absolute inset-x-0 bottom-[clamp(3rem,2rem+4vw,7rem)] z-10 flex items-center justify-between text-white"><a href="#releves" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold hover:underline"><ArrowDown size={18} aria-hidden className="sink" />Voir les relevés</a>{!__STANDALONE__ && <MotionToggle />}</div>
        <WaveEdge fill="fill-ground" className="absolute! inset-x-0 -bottom-px" />
      </section>

      <section id="releves" aria-label="Relevés des deux caisses" className="pt-2 pb-14 md:pb-20"><div className="wrap"><Versus detail /></div></section>

      <section className="relative flex min-h-[78svh] items-center overflow-hidden bg-abyss text-white">
        <Backdrop name="ocean-3d-loop" />
        <div aria-hidden className="absolute inset-0 bg-linear-to-b from-abyss/20 via-abyss/45 to-abyss" />
        <WaveEdge fill="fill-ground" className="absolute! inset-x-0 -top-px rotate-180" />
        <div className="wrap relative py-32"><p className="arrive max-w-[19ch] font-display text-[clamp(2.4rem,1.2rem+4.6vw,6rem)] leading-[1.02] font-bold">À l’arrivée, une caisse tiède ne dit pas où la chaleur est entrée.</p><p className="mt-6 max-w-[48ch] text-xl">La nôtre garde l’heure de chaque hausse. Ouvrez-la pour voir comment.</p></div>
      </section>

      <div id="caisse"><Suspense fallback={<div className="h-svh bg-abyss" />}><CrateStage /></Suspense></div>
      <Journey />
      <DataFlow />
      <Section title="Deux courbes, une réponse" intro={d.mode === 'demo' ? 'Aperçu du dashboard, sur des mesures simulées.' : 'Aperçu du dashboard, sur les mesures réelles de la session en cours.'}><Suspense fallback={<div className="wait h-[28rem] bg-tint" />}><Preview /></Suspense></Section>

      <section className="border-t border-line py-14 md:py-20"><div className="wrap">
        <h2 className="arrive">Comment ça marche ?</h2>
        <ol className="mt-9 grid gap-y-8 md:grid-cols-5">
          {STEPS.map((s, i) => (
            <li key={s.name} className="relative border-l-4 border-cyan pl-5 md:border-t-4 md:border-l-0 md:pt-5 md:pr-6 md:pl-0">
              <span className="num block text-5xl text-link">{i + 1}</span>
              <h3 className="mt-3 text-xl">{s.name}</h3>
              <p className="mt-1 text-soft">{s.text}</p>
            </li>
          ))}
        </ol>
      </div></section>

      <section className="grid bg-tint lg:grid-cols-2">
        {!__STANDALONE__ && <figure className="drift relative min-h-80 lg:min-h-[36rem]"><Pic path="capteur" alt="QR code collé sur une caisse de sardines" w={1536} h={1024} sizes="(min-width: 1024px) 50vw, 100vw" className="absolute inset-0 size-full object-cover" /><figcaption className="absolute bottom-0 left-0 bg-abyss/80 px-3 py-1.5 text-sm text-white">Illustration de la caisse et de son QR code</figcaption></figure>}
        <div className="self-center px-[clamp(1.25rem,4vw,5rem)] py-14 lg:py-20">
          <h2 className="arrive">Ce que la caisse connectée change</h2>
          <dl className="mt-8 grid max-w-[52rem] gap-x-10 gap-y-7 sm:grid-cols-2">{PILLARS.map((p) => <div key={p.name}><dt className="text-xl font-bold">{p.name}</dt><dd className="mt-1.5 text-soft">{p.text}</dd></div>)}</dl>
        </div>
      </section>

      {!__STANDALONE__ && <section className="bg-abyss py-14 text-white md:py-20"><div className="wrap"><h2 className="arrive">Le trajet du poisson en vidéo</h2><div className="mt-9"><Films /></div></div></section>}

      {!__STANDALONE__ && (
        <section className="overflow-hidden">
          <div className="wrap grid items-center gap-x-16 gap-y-10 pt-14 md:grid-cols-2 md:pt-0">
            <div className="md:py-20">
              <h2 className="arrive">Le projet tient dans la main</h2>
              <p className="mt-4 max-w-[46ch] text-lg text-soft">Huit pages et un dépliant à trois volets, à feuilleter à l’écran. Au fil des pages, passez du papier aux courbes, à la traçabilité ou à la maquette 3D.</p>
              <Link to="/catalogue" className="btn btn-main mt-7"><BookOpen size={18} aria-hidden />Feuilleter le catalogue</Link>
            </div>
            <Link to="/catalogue" tabIndex={-1} aria-hidden="true" className="group relative mx-auto block h-72 w-full max-w-[34rem] self-end md:h-[27rem]">
              <img src="/catalogue/couverture.webp" alt="" loading="lazy" className="absolute top-8 right-[8%] w-[38%] rotate-[9deg] shadow-2xl transition-transform duration-300 group-hover:rotate-[12deg]" />
              <img src="/catalogue/page-1.webp" alt="" loading="lazy" className="absolute top-4 left-[6%] w-[58%] -rotate-[5deg] shadow-2xl transition-transform duration-300 group-hover:-rotate-[7deg]" />
            </Link>
          </div>
        </section>
      )}

      <section className="border-t border-line py-14">
        <div className="wrap grid items-center gap-10 lg:grid-cols-[auto_1fr] lg:gap-16">
          <Institutions />
          <div>
            <h2>Un projet étudiant de l’ISIAM Agadir</h2>
            <p className="mt-3 max-w-[65ch] text-lg text-soft">MARSA SMART est réalisé par les étudiants du Master Logistique et présenté au Salon Halieutis 2027. ISIAM fait partie d’Universiapolis, Université Internationale d’Agadir.</p>
            <Link to="/infos" className="mt-4 inline-flex min-h-11 items-center gap-2 font-bold text-link underline-offset-4 hover:underline">Mieux connaître le projet<ArrowRight size={17} aria-hidden /></Link>
          </div>
        </div>
      </section>
    </>
  )
}

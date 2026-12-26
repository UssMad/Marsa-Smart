import { BookOpen } from 'lucide-react'
import { Link } from 'react-router-dom'
import { img } from '../assets'
import { Institutions, Films } from '../components/Institutions'
import { Chevron, OnlineTag, Section, StateTag, useTitle } from '../components/ui'
import { COOLING, PILLARS, STEPS } from '../content/fr'
import { CRATES, useData } from '../data/store'
import { useCrates } from '../data/useCrate'
import { bare, clockS, temp } from '../lib/format'

export function Home() {
  useTitle('Accueil')
  const d = useData()
  const { kpis, gap } = useCrates()
  return (
    <>
      <section className="relative overflow-hidden bg-abyss text-white">
        <div className="absolute inset-y-0 right-0 hidden w-[56%] md:block">
          <img src={img.port} alt="Caisse de sardines sur glace, équipée d’un capteur, sur un quai de nuit" width={699} height={496} className="size-full object-cover object-[40%_100%]" style={{ maskImage: 'linear-gradient(90deg, transparent, #000 34%)' }} fetchPriority="high" />
        </div>
        <div className="wrap relative pt-10 pb-8 md:pt-16 md:pb-40 lg:pt-20">
          <div className="max-w-[34rem]">
            <h1 className="text-[clamp(3rem,2rem+4.6vw,5.75rem)] leading-[0.95]">La chaîne du froid devient intelligente.</h1>
            <p className="mt-5 text-xl font-bold text-turq">De la barque au marché, la maîtrise du froid.</p>
            <p className="mt-3 max-w-[46ch] text-lg text-white/90">Deux caisses de poisson, une sonde dans chacune. Regardez leurs températures se séparer, et voyez à quelle heure cela commence.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/temperatures" className="btn btn-main">Voir les températures en direct</Link>
              <Link to="/solution" className="btn btn-sea bg-abyss/60">Découvrir notre solution</Link>
              <Link to="/tracabilite" className="btn btn-sea bg-abyss/60">Consulter la traçabilité</Link>
            </div>
            <p className="mt-6 font-semibold text-white/85">Salon Halieutis, Agadir 2027</p>
          </div>
        </div>
        <img src={img.port} alt="Caisse de sardines sur glace, équipée d’un capteur, sur un quai de nuit" width={699} height={496} className="block w-full md:hidden" />
        <Chevron fill="fill-[#0277b0]" className="relative -mt-14 h-16 cut-in md:absolute md:bottom-0 md:mt-0 md:h-36" />
      </section>

      <section aria-label="Températures des deux caisses" className="grid text-white md:grid-cols-3">
        {(['A', 'B'] as const).map((c) => (
          <div key={c} className={`px-6 pt-3 pb-10 md:px-10 ${c === 'A' ? 'bg-[#0277b0] md:pl-[max(1.25rem,calc((100vw-78rem)/2))]' : 'bg-ocean'}`}>
            <h2 className="font-sans text-xl leading-snug">Caisse {c}<span className="block text-base font-medium text-white/90">{COOLING[CRATES[c].cooling]}</span></h2>
            <p className="num mt-4 text-[clamp(5rem,3.5rem+5vw,8rem)]">{bare(kpis[c].current)}<span className="text-[0.4em]"> °C</span></p>
            <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1"><StateTag state={kpis[c].state} sea /><OnlineTag online={kpis[c].online} /></p>
            <p className="mt-1 text-white/90">Mesure de {clockS(kpis[c].lastT)}</p>
          </div>
        ))}
        <div className="bg-[#075483] px-6 pt-3 pb-10 md:px-10">
          <h2 className="font-sans text-xl leading-snug">Écart A moins B<span className="block text-base font-medium text-white/90">Au même moment</span></h2>
          <p className="num mt-4 text-[clamp(5rem,3.5rem+5vw,8rem)]">{bare(gap, true)}<span className="text-[0.4em]"> °C</span></p>
          <p className="mt-4 font-bold">{gap === null ? 'Pas de mesure comparable' : gap < 0 ? `La caisse A est plus froide de ${temp(-gap)}` : gap > 0 ? `La caisse B est plus froide de ${temp(gap)}` : 'Les deux caisses sont à égalité'}</p>
          <p className="mt-1 text-white/90">Source : {d.mode === 'demo' ? 'simulation, pas un résultat d’essai' : 'sondes via ThingSpeak'}</p>
        </div>
      </section>

      <Section title="Comment ça marche ?">
        <ol className="grid gap-y-8 md:grid-cols-5">
          {STEPS.map((s, i) => (
            <li key={s.name} className="relative border-l-4 border-cyan pl-5 md:border-t-4 md:border-l-0 md:pt-5 md:pr-6 md:pl-0">
              <span className="num block text-5xl text-link">{i + 1}</span>
              <h3 className="mt-3 text-xl">{s.name}</h3>
              <p className="mt-1 text-soft">{s.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <section className="bg-tint">
        <div className="relative overflow-hidden">
          <img src={img.boat} alt="Chalutier devant la baie d’Agadir au coucher du soleil" width={2105} height={930} loading="lazy" className="block min-h-72 w-full object-cover md:max-h-[42rem]" />
          <Chevron fill="fill-tint" className="absolute bottom-[-1px] h-1/2" />
        </div>
        <div className="wrap grid gap-10 pt-6 pb-16 md:pb-20 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
          <h2>Ce que la caisse connectée change</h2>
          <dl className="grid gap-x-12 gap-y-8 sm:grid-cols-2">
            {PILLARS.map((p) => <div key={p.name}><dt className="text-xl font-bold">{p.name}</dt><dd className="mt-1.5 text-soft">{p.text}</dd></div>)}
          </dl>
        </div>
      </section>

      {!__STANDALONE__ && <Section title="Le trajet du poisson en vidéo"><Films /></Section>}

      {!__STANDALONE__ && (
        <section className="overflow-hidden bg-navy text-white">
          <div className="wrap grid items-center gap-x-16 gap-y-10 pt-14 md:grid-cols-2 md:pt-0">
            <div className="md:py-20">
              <h2>Le projet tient dans la main</h2>
              <p className="mt-4 max-w-[46ch] text-lg text-white/90">Huit pages et un dépliant à trois volets, à feuilleter à l’écran. Au fil des pages, passez du papier aux courbes, à la traçabilité ou à la maquette 3D.</p>
              <Link to="/catalogue" className="btn btn-main mt-7"><BookOpen size={18} aria-hidden />Feuilleter le catalogue</Link>
            </div>
            <Link to="/catalogue" tabIndex={-1} aria-hidden="true" className="group relative mx-auto block h-72 w-full max-w-[28rem] self-end md:h-[25rem]">
              <img src="/catalogue/couverture.webp" alt="" loading="lazy" className="absolute top-8 right-[8%] w-[38%] rotate-[9deg] shadow-2xl transition-transform duration-300 group-hover:rotate-[12deg]" />
              <img src="/catalogue/page-1.webp" alt="" loading="lazy" className="absolute top-4 left-[6%] w-[58%] -rotate-[5deg] shadow-2xl transition-transform duration-300 group-hover:-rotate-[7deg]" />
            </Link>
          </div>
        </section>
      )}

      <section className="border-t border-line bg-panel py-14">
        <div className="wrap grid items-center gap-10 lg:grid-cols-[auto_1fr] lg:gap-16">
          <Institutions />
          <div>
            <h2>Un projet étudiant de l’ISIAM Agadir</h2>
            <p className="mt-3 max-w-[60ch] text-lg text-soft">MARSA SMART est réalisé par les étudiants du Master Logistique et présenté au Salon Halieutis 2027. ISIAM fait partie d’Universiapolis, Université Internationale d’Agadir.</p>
          </div>
        </div>
      </section>
    </>
  )
}

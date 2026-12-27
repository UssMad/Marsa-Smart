import { BookOpen } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Institutions, Films } from '../components/Institutions'
import { PageHead, Section, useTitle } from '../components/ui'
import { CONTACT, FAQ, TEAM } from '../content/fr'

const ABOUT = [
  ['Notre mission', 'Rendre la température du poisson visible par tous ceux qui le manipulent, du pêcheur au poissonnier.'],
  ['Notre vision', 'Une pêche artisanale où chaque caisse raconte son trajet, sans matériel coûteux ni application à installer.'],
  ['Le contexte', 'Dans la pêche artisanale, le poisson passe par plusieurs intervenants. Entre deux, la glace fond et personne ne sait dire à quelle heure le froid a été perdu.'],
  ['Nos objectifs', 'Mesurer en continu, dater chaque excursion, comparer plaques et glace dans des conditions documentées, et relier chaque relevé à un lot.'],
  ['Les bénéfices attendus', 'Réagir plus tôt et mieux cibler les contrôles. Ces bénéfices sont des hypothèses : l’essai doit encore les vérifier.'],
] as const
const LIMITS = ['Une sonde mesure un seul point de la caisse.', 'Sans réseau, les mesures n’arrivent plus.', 'Les QR codes et les alertes sont en cours de validation.', 'Aucun résultat expérimental n’est encore publié.']
const NEXT = ['Passer de deux à quatre sondes, dont une au contact du poisson.', 'Tester le point de recongélation avec des acteurs du port.', 'Surveiller les alertes depuis un serveur, même quand personne ne regarde le site.']

export function Infos() {
  useTitle('Informations')
  return (
    <>
      <PageHead title="Le projet, en clair" image="port"><p>MARSA SMART est un projet étudiant en logistique et commerce international, mené à l’ISIAM Agadir pour le Salon Halieutis 2027.</p></PageHead>
      <div className="wrap py-12 md:py-16"><dl className="divide-y divide-line border-y border-line">{ABOUT.map(([t, x]) => <div key={t} className="grid gap-x-10 gap-y-1 py-6 md:grid-cols-[17rem_1fr]"><dt className="font-display text-2xl leading-tight font-bold">{t}</dt><dd className="max-w-[65ch] text-lg">{x}</dd></div>)}</dl></div>
      <section className="bg-tint py-14"><div className="wrap grid gap-12 md:grid-cols-2">
        <div><h2 className="text-4xl">Ce qui manque encore</h2><ul className="mt-5 list-disc space-y-2 pl-5 text-lg">{LIMITS.map((x) => <li key={x}>{x}</li>)}</ul></div>
        <div><h2 className="text-4xl">La suite</h2><ul className="mt-5 list-disc space-y-2 pl-5 text-lg">{NEXT.map((x) => <li key={x}>{x}</li>)}</ul></div>
      </div></section>
      <Section id="faq" title="Questions fréquentes"><div className="max-w-4xl divide-y divide-line border-y border-line">{FAQ.map((f) => <details key={f.q} className="py-4"><summary className="text-lg font-bold">{f.q}</summary><p className="mt-2 max-w-[65ch] text-lg text-soft">{f.a}</p></details>)}</div></Section>
      {!__STANDALONE__ && <Section id="documentation" title="Vidéos et documents" className="border-t border-line"><div className="space-y-10"><Films /><div><Link className="btn btn-main" to="/catalogue"><BookOpen size={18} aria-hidden />Feuilleter le catalogue et le dépliant</Link></div></div></Section>}
      <section id="equipe" className="border-t border-line py-14"><div className="wrap grid items-center gap-10 lg:grid-cols-[1fr_auto]">
        <div><h2>L’équipe</h2><p className="mt-4 text-lg"><b>Réalisé par les étudiants du Master Logistique</b><br />ISIAM Agadir, Universiapolis, Université Internationale d’Agadir</p>
          {TEAM.length > 0 && <ul className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-2">{TEAM.map((m) => <li key={m.name}><b>{m.name}</b><br /><span className="text-soft">{m.role}</span></li>)}</ul>}
          <p id="contact" className="mt-5 text-lg">Nous contacter : <a className="font-bold text-link underline underline-offset-4" href={CONTACT.site}>{CONTACT.label}</a>{CONTACT.email && <>, <a className="font-bold text-link underline underline-offset-4" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></>}</p></div>
        <Institutions />
      </div></section>
    </>
  )
}

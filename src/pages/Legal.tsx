import { Link } from 'react-router-dom'
import { PageHead, useTitle } from '../components/ui'

const Body = ({ items }: { items: [string, string][] }) => <div className="wrap max-w-3xl space-y-8 py-12">{items.map(([t, x]) => <section key={t}><h2 className="text-3xl">{t}</h2><p className="mt-2 text-lg">{x}</p></section>)}</div>

export function Privacy() {
  useTitle('Politique de confidentialité')
  return <><PageHead title="Politique de confidentialité" /><Body items={[
    ['Aucun compte, aucun suivi', 'Ce site ne demande aucune information personnelle, n’utilise ni cookie publicitaire ni outil de mesure d’audience.'],
    ['Ce qui reste sur votre appareil', 'Le navigateur garde votre choix de mode clair ou sombre et, en mode réel, les dernières mesures publiques. Vous pouvez les effacer depuis les réglages du navigateur.'],
    ['Services externes', 'En mode réel, votre navigateur demande les mesures à ThingSpeak, qui reçoit alors votre adresse IP. En mode démonstration, aucune requête n’est envoyée à ce service.']]} /></>
}
export function Legal() {
  useTitle('Mentions légales')
  return <><PageHead title="Mentions légales" /><Body items={[
    ['Éditeur', 'Projet réalisé par les étudiants du Master Logistique, ISIAM Agadir, Universiapolis. Responsable de publication et hébergeur : à compléter avant la mise en ligne.'],
    ['Nature des informations', 'Le site présente un prototype. Il ne certifie ni la fraîcheur ni la sécurité sanitaire d’un produit.'],
    ['Images', 'Les visuels du flyer et des vidéos sont illustratifs. Les logos appartiennent à leurs propriétaires.']]} /></>
}
export function NotFound() {
  useTitle('Page introuvable')
  return <><PageHead title="Cette page n’existe pas"><p>L’adresse est peut-être incomplète.</p></PageHead><div className="wrap flex flex-wrap gap-3 py-12"><Link className="btn btn-main" to="/">Revenir à l’accueil</Link><Link className="btn btn-line" to="/tracabilite">Chercher un lot</Link></div></>
}

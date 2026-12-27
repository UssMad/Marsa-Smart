import type { AlertType } from '../lib/alerts'
import type { Cooling, EventType, ThermalState } from '../lib/types'

export const EVENTS: Record<EventType, string> = {
  capture: 'Capture du poisson', landing: 'Débarquement', boxing: 'Mise en caisse', loading: 'Chargement', unloading: 'Déchargement',
  departure: 'Départ du transport', arrival: 'Arrivée du transport', ice: 'Changement de glace', plates: 'Changement de plaques',
  opening: 'Ouverture de la caisse', handover: 'Transfert de responsabilité', check: 'Contrôle thermique', note: 'Observation',
  incident: 'Incident', end: 'Fin de session',
}
export const ALERTS: Record<AlertType, string> = {
  watch: 'Seuil de vigilance dépassé', critical: 'Seuil critique dépassé', low: 'Température sous le minimum',
  prolonged: 'Excursion prolongée', offline: 'Mesures interrompues',
}
export const STATES: Record<ThermalState, string> = {
  ok: 'Dans la plage cible', watch: 'Vigilance', critical: 'Alerte', low: 'Sous 0 °C', stale: 'Mesure trop ancienne',
}
export const COOLING: Record<Cooling, string> = { plates: 'Plaques eutectiques', ice: 'Glace (caisse témoin)' }

export const DISCLAIMER =
  'MARSA SMART est un outil d’aide à la décision logistique. La température seule ne permet pas de garantir la fraîcheur ou la sécurité sanitaire du poisson.'

export const STEPS = [
  { name: 'Scanner', text: 'Le QR code collé sur la caisse ouvre sa page.' },
  { name: 'Identifier', text: 'La fiche donne l’espèce, l’origine et l’heure de pêche du lot.' },
  { name: 'Mesurer', text: 'Une sonde dans chaque caisse relève la température toutes les 20 secondes.' },
  { name: 'Comparer', text: 'Les deux courbes montrent quand les caisses se séparent.' },
  { name: 'Réagir', text: 'Une alerte signale le dépassement et propose quoi vérifier.' },
]

export const PILLARS = [
  { name: 'Surveillance thermique', text: 'Voir la température de chaque caisse pendant le trajet, et pas seulement à l’arrivée.' },
  { name: 'Traçabilité des lots', text: 'Retrouver l’origine d’un lot et son parcours à partir de son numéro ou de son QR code.' },
  { name: 'Aide à la décision', text: 'Savoir quoi vérifier d’abord : la glace, la sonde, l’ouverture ou le transport.' },
  { name: 'Réduction potentielle des pertes', text: 'Repérer une hausse plus tôt. Le gain réel reste à mesurer sur le terrain.' },
]

export const CHAIN = [
  { name: 'Pêcheur', risk: 'Poisson exposé à la chaleur avant le glaçage, glace qui fond à bord.',
    physical: 'Poisson mis en caisse isotherme avec glace ou plaques.', info: 'Espèce, zone et heure de pêche ; premières températures.', money: 'Reçoit le produit de la vente, après taxes et retenues. Verse la consigne des plaques.' },
  { name: 'Point de débarquement', risk: 'Attente au quai, caisses ouvertes ou en plein soleil.',
    physical: 'Caisses débarquées puis dirigées vers la halle.', info: 'Déclaration de captures, numéro de lot, QR code.', money: 'Récupère ou reverse la consigne au point de recongélation (proposition).' },
  { name: 'Halle / Criée', risk: 'Lots hors du froid pendant la vente.',
    physical: 'Lots pesés, reglacés et vendus à la criée.', info: 'Prix de criée, attestation de salubrité, relevés de température.', money: 'Encaisse le prix payé par le mareyeur.' },
  { name: 'Mareyeur', risk: 'Attente entre la vente et l’expédition, chargement lent.',
    physical: 'Tri, reglaçage et chargement dans le camion.', info: 'Bon de livraison, consignes de température, alertes.', money: 'Paie le prix d’adjudication et le transport.' },
  { name: 'Semi-grossiste / Poissonnerie', risk: 'Déchargement, puis étal insuffisamment glacé.',
    physical: 'Poisson livré puis présenté sur lit de glace.', info: 'Historique du lot consulté par QR code.', money: 'Paie le mareyeur.' },
  { name: 'Consommateur', risk: 'Dernier trajet sans protection isotherme.',
    physical: 'Achat, puis réfrigérateur.', info: 'Espèce, origine et date de capture sur l’étiquette.', money: 'Paie le prix de détail : départ du flux financier.' },
]

export const PARTS = [
  { name: 'Caisse isotherme', role: 'Ralentir l’entrée de la chaleur.', how: 'Ses parois isolantes séparent le poisson de l’air ambiant.', use: 'Même contenant du bateau à l’étal, avec moins de transvasements.', limit: 'Chaque ouverture laisse entrer de l’air chaud.' },
  { name: 'Plaques eutectiques', role: 'Fournir le froid sans glace fondante.', how: 'Le mélange gelé absorbe la chaleur en fondant, à une température presque fixe.', use: 'Elles se nettoient, se recongèlent et resservent.', limit: 'Il faut pouvoir les recongeler entre deux sorties.' },
  { name: 'Sondes DS18B20', role: 'Mesurer la température en un point précis.', how: 'La sonde étanche envoie une valeur numérique sur un seul fil de données.', use: 'Deux sondes suffisent à comparer deux caisses.', limit: 'Elle ne voit que son emplacement : la position compte. Précision annoncée par le fabricant : ± 0,5 °C.' },
  { name: 'ESP32', role: 'Lire les sondes et envoyer les mesures.', how: 'Le microcontrôleur se connecte au WiFi ou au partage de connexion d’un téléphone.', use: 'Un seul boîtier regroupe les relevés des deux caisses.', limit: 'Sans réseau ni batterie, plus aucune mesure n’arrive.' },
  { name: 'QR code', role: 'Relier la caisse à sa fiche.', how: 'Il ouvre l’adresse publique de la caisse ou du lot.', use: 'Aucune application à installer.', limit: 'La fiche vaut ce que valent les informations saisies.' },
  { name: 'Tableau de bord', role: 'Rendre les mesures lisibles.', how: 'Il calcule les indicateurs à partir des relevés horodatés.', use: 'Chacun voit la même courbe, à la même heure.', limit: 'Il aide à décider, il ne remplace pas un contrôle sanitaire.' },
]

export const RETURN_LOOP = [
  { name: 'Récupération', text: 'Les plaques utilisées reviennent au port.' },
  { name: 'Nettoyage', text: 'Elles sont lavées avant tout nouvel usage.' },
  { name: 'Recongélation', text: 'Un congélateur collectif les remet en froid.' },
  { name: 'Redistribution', text: 'Le pêcheur repart avec des plaques prêtes.' },
  { name: 'Gestion de la consigne', text: 'Chaque plaque prêtée est notée, avec la somme avancée.' },
  { name: 'Restitution de la consigne', text: 'La somme avancée est rendue au retour des plaques.' },
]

export const FAQ = [
  { q: 'Les températures affichées sont-elles réelles ?', a: 'Le bandeau en haut du site le dit toujours. En mode démonstration, toutes les mesures sont simulées. En mode réel, elles viennent des sondes via ThingSpeak, avec leur heure de relevé.' },
  { q: 'MARSA SMART garantit-il que le poisson est frais ?', a: 'Non. La température est un indice utile pour la logistique. Elle ne remplace ni l’examen du poisson ni les contrôles sanitaires.' },
  { q: 'La caisse à plaques est-elle meilleure que la glace ?', a: 'C’est ce que l’expérience cherche à mesurer. Le scénario de démonstration est inventé et ne prouve rien.' },
  { q: 'Pourquoi une plage de 0 à +2 °C ?', a: 'C’est la plage cible choisie pour l’expérience. Elle peut être modifiée et ne constitue pas une certification réglementaire.' },
  { q: 'Que se passe-t-il sans réseau ?', a: 'La dernière mesure connue reste affichée avec son heure, et la caisse passe hors ligne. Le temps sans mesure n’est jamais compté comme conforme.' },
  { q: 'Le point de recongélation au port existe-t-il ?', a: 'Pas encore. C’est une proposition d’organisation à valider avec les acteurs du port.' },
]

export interface KpiText { n: number; name: string; def: string }
export const KPI_TEXT: Record<string, KpiText> = Object.fromEntries(
  ([
    ['current', 'Température interne de la caisse', 'Dernière mesure valide de la sonde placée dans la caisse.'],
    ['fish', 'Température au niveau du poisson', 'Dernière mesure de la seconde sonde, si la caisse en a une.'],
    ['min', 'Température minimale enregistrée', 'Plus petite mesure valide de la période.'],
    ['max', 'Température maximale enregistrée', 'Plus grande mesure valide de la période.'],
    ['mean', 'Température moyenne', 'Moyenne pondérée par le temps. Les interruptions ne comptent pas.'],
    ['probeGap', 'Écart entre les deux sondes', 'Différence, sans signe, entre les deux sondes d’une même caisse au même moment.'],
    ['compliance', 'Taux de conformité thermique', 'Temps passé dans la plage cible, divisé par le temps réellement mesuré.'],
    ['monitored', 'Durée de surveillance', 'Temps entre la première et la dernière mesure. La part réellement couverte est indiquée dessous.'],
    ['out', 'Durée hors seuil', 'Temps mesuré hors de la plage cible.'],
    ['excursions', 'Nombre d’excursions thermiques', 'Épisodes continus hors plage. Plusieurs mesures de suite comptent pour un seul épisode.'],
    ['alerts', 'Nombre d’alertes thermiques', 'Alertes de température ouvertes pendant la période, après temporisation.'],
    ['state', 'État de conformité thermique', 'Conforme si aucune mesure de la période ne sort de la plage cible.'],
    ['online', 'État de connexion de la caisse', 'Hors ligne après 90 secondes sans mesure.'],
    ['crateGap', 'Écart entre les deux caisses', 'Caisse A moins caisse B au même moment. Négatif : la caisse A est plus froide.'],
    ['rate', 'Vitesse de réchauffement', 'Pente de la température sur la dernière heure de la période. Négative : la caisse refroidit.'],
    ['autonomy', 'Autonomie thermique observée', 'Temps avant la première sortie de plage, si la période commence dans la plage.'],
    ['first', 'Temps avant la première excursion', 'Entre la première mesure de la période et la première mesure hors plage.'],
    ['gain', 'Gain de conformité thermique', 'Taux de la caisse A moins taux de la caisse B.'],
    ['availability', 'Disponibilité des données', 'Mesures reçues, divisées par les mesures attendues (une toutes les 20 secondes).'],
    ['interruptions', 'Interruptions de connexion', 'Silences de plus de 90 secondes pendant la période.'],
    ['completeness', 'Complétude de la traçabilité', 'Champs obligatoires renseignés dans la fiche du lot.'],
    ['age', 'Ancienneté de la dernière mesure', 'Temps écoulé depuis la dernière mesure valide.'],
  ] as const).map(([k, name, def], i) => [k, { n: i + 1, name, def }]),
)

/** À compléter par l'équipe. Tant que la liste est vide, le site n'affiche aucun nom. */
export const TEAM: { name: string; role: string }[] = []
export const CONTACT = { site: 'https://isiam.ma', label: 'isiam.ma', email: '' }

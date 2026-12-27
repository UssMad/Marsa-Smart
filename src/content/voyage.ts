import type { PartId } from '../three/crate'

export const CRATE_PARTS: Record<PartId, { name: string; text: string; limit: string }> = {
  caisse: { name: 'Caisse isotherme', text: 'Ses parois isolantes ralentissent l’entrée de la chaleur, du bateau à l’étal.', limit: 'Chaque ouverture laisse entrer de l’air chaud.' },
  froid: { name: 'Plaques eutectiques', text: 'Le mélange gelé absorbe la chaleur en fondant, à une température presque fixe. Les plaques se nettoient et resservent.', limit: 'Il faut pouvoir les recongeler entre deux sorties.' },
  poisson: { name: 'Poisson', text: 'Il entre dans la caisse dès la capture. Sa fiche garde l’espèce, l’origine et l’heure de pêche.', limit: 'La température seule ne prouve pas sa fraîcheur.' },
  sonde: { name: 'Sonde DS18B20', text: 'Étanche, elle mesure la température en un point précis de la caisse.', limit: 'Elle ne voit que son emplacement : la position compte.' },
  boitier: { name: 'Boîtier ESP32', text: 'Il lit les sondes et envoie les mesures par WiFi, ou par le partage de connexion d’un téléphone.', limit: 'Sans réseau ni batterie, plus aucune mesure n’arrive.' },
  qr: { name: 'QR code', text: 'Un scan ouvre la page de la caisse. Aucune application à installer.', limit: 'La fiche vaut ce que valent les informations saisies.' },
}
export const ICE_PART = { name: 'Glace', text: 'La méthode habituelle, gardée comme témoin : le poisson repose sur un lit de glace.', limit: 'En fondant, elle se renouvelle et laisse de l’eau dans la caisse.' }

/** `heat` : hauteur illustrative de la courbe, de 0 (au froid) à 1. Ce n'est pas une mesure. */
export const VOYAGE = [
  { name: 'Pêcheur', pic: 'journey/01-pecheur', heat: 0.12, risk: 'Le poisson attend au soleil avant d’être mis au froid.', see: 'La première mesure date la mise en caisse.' },
  { name: 'Débarquement', pic: 'journey/02-debarquement', heat: 0.62, risk: 'Les caisses patientent sur le quai, parfois ouvertes.', see: 'La hausse apparaît sur la courbe, avec son heure.' },
  { name: 'Criée', pic: 'journey/03-criee', heat: 0.42, risk: 'Les lots sortent du froid pendant la pesée et la vente.', see: 'Le lot reste relié à ses relevés, même s’il change de mains.' },
  { name: 'Mareyeur', pic: 'journey/04-mareyeur', heat: 0.74, risk: 'Entre la vente et le départ, le chargement traîne.', see: 'Une alerte signale le dépassement et propose quoi vérifier.' },
  { name: 'Transport', pic: 'journey/05-transport', heat: 0.3, risk: 'Une porte ouverte ou une panne de froid passe inaperçue.', see: 'La courbe montre à quel moment du trajet le froid a baissé.' },
  { name: 'Poissonnerie', pic: 'journey/06-poissonnerie', heat: 0.55, risk: 'Le poisson quitte la caisse pour un étal trop peu glacé.', see: 'Le poissonnier compare les deux caisses à la livraison.' },
  { name: 'Consommateur', pic: 'journey/07-consommateur', heat: 0.48, risk: 'Le dernier trajet se fait souvent sans protection.', see: 'Le QR code donne l’espèce, l’origine et l’heure de pêche.' },
]

export const FLOW = [
  { name: 'DS18B20', by: 'fil', text: 'La sonde lit la température.', plain: 'Un petit tube en inox, glissé dans la caisse. C’est le thermomètre.', limit: 'Elle ne connaît que le point où elle est posée.' },
  { name: 'ESP32', by: 'antenne', text: 'Le boîtier regroupe les relevés.', plain: 'Un petit ordinateur sur le bord de la caisse. Il interroge les sondes toutes les 20 secondes.', limit: 'Il lui faut une batterie chargée.' },
  { name: 'WiFi', by: 'Internet', text: 'Il les envoie par le réseau.', plain: 'Le réseau du port, ou le partage de connexion d’un téléphone.', limit: 'Sans réseau, la mesure n’arrive pas.' },
  { name: 'ThingSpeak', by: 'navigateur', text: 'Le service en ligne les date et les garde.', plain: 'Un carnet en ligne : chaque relevé y est inscrit avec son heure.', limit: 'La version gratuite accepte un relevé toutes les 15 secondes au plus.' },
  { name: 'Dashboard', by: 'écran', text: 'MARSA SMART les transforme en courbes et en alertes.', plain: 'Le site vérifie chaque mesure, trace la courbe et signale les dépassements.', limit: 'Une mesure trop ancienne est signalée, jamais présentée comme récente.' },
  { name: 'Utilisateur', by: '', text: 'Il consulte la caisse et décide.', plain: 'Pêcheur, mareyeur ou poissonnier : un QR code suffit pour ouvrir la page.', limit: 'La décision reste humaine : la température seule ne prouve pas la fraîcheur.' },
]

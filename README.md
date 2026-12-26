# MARSA SMART

Plateforme de suivi du froid et de traçabilité pour la pêche artisanale. Projet réalisé par les étudiants du Master Logistique, ISIAM Agadir, Universiapolis, Salon Halieutis 2027.

## Lancer le site sur votre ordinateur

1. Installez Node.js (version LTS) depuis https://nodejs.org.
2. Ouvrez un terminal dans ce dossier, puis tapez `npm install` (une seule fois).
3. Tapez `npm run dev` et ouvrez l'adresse affichée.

| Commande | Effet |
|---|---|
| `npm test` | vérifie les calculs, les alertes et la lecture de ThingSpeak |
| `npm run build` | prépare le site complet dans `dist/` |
| `npm run build:standalone` | prépare un seul fichier, `dist-standalone/index.html` |

## Passer aux mesures réelles

Le boîtier, son branchement et le channel sont expliqués pas à pas dans [firmware/README.md](firmware/README.md).

1. Créez un channel sur https://thingspeak.com et rendez-le **public**.
2. Activez `field1` (caisse A) et `field2` (caisse B). Avec quatre sondes, ajoutez `field3` et `field4` (poisson A et B).
3. Copiez `.env.example` vers `.env`, puis remplissez `VITE_THINGSPEAK_CHANNEL_ID` et `VITE_SESSION_START`.
4. Relancez le site.

N'écrivez jamais une clé d'écriture ni une clé privée dans `.env` : tout ce qui commence par `VITE_` est lisible par les visiteurs. Si ThingSpeak tombe en panne, le site garde les dernières mesures réelles et l'indique ; il ne passe jamais seul en simulation.

## Mettre en ligne

Netlify ou Vercel : commande `npm run build`, dossier `dist`. Les redirections sont déjà prêtes.
Avant d'imprimer un QR code, définissez `VITE_PUBLIC_URL` avec l'adresse finale.
Le site demande aux moteurs de recherche de ne pas l'indexer. Pour le publier : retirez la ligne `robots` de `index.html` et modifiez `public/robots.txt`.
GitHub Pages : publiez `dist-standalone/index.html`. Cette version n'a ni vidéo, ni PDF, ni administration.

## Règles de calcul

- Une mesure vaut jusqu'à la suivante, sauf après plus de 90 s de silence : ce temps n'est pas compté.
- Une excursion commence à la première mesure hors plage et finit au premier retour. Une interruption ne la ferme pas.
- Les codes d'erreur du DS18B20 (-127 et 85) sont ignorés.
- Les réglages sont dans `src/lib/types.ts` (`DEFAULT_SETTINGS`), les textes et l'équipe dans `src/content/fr.ts`.

## Administration

Lots, sessions, sondes, alertes, rôles et réglages se gèrent dans `/admin`, une fois Supabase relié. Tout est expliqué dans [supabase/README.md](supabase/README.md). Aucun compte n'existe par défaut.
Avec Supabase, les réglages de l'administration remplacent `VITE_THINGSPEAK_CHANNEL_ID`, `VITE_PROBES`, `VITE_SESSION_START` et `VITE_PUBLIC_URL`.

### Essayer sans Supabase

Double-cliquez sur `ouvrir-admin.cmd` (ou `npm run local`). Le site et l'administration s'ouvrent avec une base locale, sur cet ordinateur seulement. Le mot de passe est tiré au hasard au premier lancement et affiché une seule fois. Les données sont dans `.local/` : ne supprimez pas ce dossier. Elles ne passent pas automatiquement vers Supabase.

## Maquette 3D

`public/maquette/` contient la maquette de l'équipe et ses bibliothèques (three.js, lucide, Poppins), servies par le site lui-même. Elle se charge seulement au clic, dans Notre solution.

## Catalogue et dépliant

La page `/catalogue` montre les deux imprimés à feuilleter. Images : `public/catalogue/`, PDF : `public/docs/`, textes et liens : `src/content/catalogue.ts`. Si vous modifiez le fichier Canva, il faut remplacer les trois.

## État du projet

Fait : site public, démonstration, QR codes, mode TV, maquette 3D, lecture de ThingSpeak, programme ESP32, espace Super Admin et règles d'accès.
Testé seulement en local : l'administration, sur une base PostgreSQL simulant Supabase ; ThingSpeak, avec des réponses simulées ; le programme ESP32, compilé mais jamais essayé sur une vraie carte.
À faire : alertes côté serveur, restauration d'une sauvegarde, anglais et arabe, PWA, mode kiosque, exports Excel et PDF.

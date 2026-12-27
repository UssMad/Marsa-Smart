# MARSA SMART — Motion & Visual Assets
## Intégration dans le site existant

Ces fichiers complètent les pages déjà développées. Ils ne remplacent pas les fonctionnalités actuelles (3D interactive, tracé des sept étapes, catalogue, KPI, ThingSpeak, espace équipe).

1. Copier le contenu de `public/images/marsa/` dans le répertoire correspondant du projet.
2. Copier `public/videos/marsa/` de la même manière.
3. Conserver `references/` hors de public. Il contient le flyer et les panneaux d'origine.
4. Lire les tableaux de placement ci-dessous. Ouvrir `apercu.html` après extraction pour prévisualiser les médias.
5. Adapter les URLs à la configuration Vite. Avec un déploiement en sous-dossier, préfixer les chemins relatifs à public par `import.meta.env.BASE_URL`.

## Vidéos — toutes sans audio
| Fichier (public/videos/marsa/) | Placement | Type de mouvement |
|---|---|---|
| hero-camera-desktop.mp4 | Accueil, pleine largeur, desktop/TV | Zoom et déplacement de caméra très lents sur le visuel illustratif du bateau. |
| hero-camera-mobile.mp4 | Accueil, portrait smartphone, si connexion et appareil adaptés | Même principe, cadrage vertical. |
| ocean-3d-loop.mp4 | Transition maritime immersive entre Hero et produit, ou fond alternatif du Hero | Surface marine animée en 3D par calcul des vagues, reflets et éclairage. |
| vague-digitale-loop.mp4 | Fond de la section prototype, du chemin d'une mesure ou du footer | Filaments animés sur une surface ondulante, avec lueur légère. |
| voyage-poisson.mp4 | Facultatif — introduction des sept étapes ou écran TV | Montage cinématique de sept illustrations avec transitions. Garder les vidéos explicatives existantes. |

Les quatre fonds en boucle durent 10 secondes. Les vidéos du bateau sont des mouvements de caméra sur une image et ne simulent pas la navigation du bateau. Le fond océan est une animation 3D calculée. Le voyage est un montage illustratif. Aucun de ces médias ne constitue une captation réelle du port ou du prototype.

Tous disposent d'un poster WebP dans `public/images/marsa/motion/`.

## Images — parcours du poisson
Les sept fichiers de `public/images/marsa/journey/` correspondent exactement aux sept étapes animées présentes sur l'accueil. Afficher à chaque étape l'image associée dans un cadre 16:9, avec une légende « Illustration » et le texte existant. Faire un fondu doux sur changement d'étape (250 à 450 ms), sans modifier la courbe illustrative.

| Fichier | Étape |
|---|---|
| 01-pecheur.webp | Pêcheur |
| 02-debarquement.webp | Débarquement |
| 03-criee.webp | Criée |
| 04-mareyeur.webp | Mareyeur |
| 05-transport.webp | Transport |
| 06-poissonnerie.webp | Poissonnerie |
| 07-consommateur.webp | Consommateur |

## Images générales
| Fichier (public/images/marsa/) | Placement |
|---|---|
| accueil-large.webp, accueil-mobile.webp | Posters statiques de l'accueil. Présentation avec titre sur la zone sombre. |
| caisse-plaques.webp, caisse-glace.webp | Deux fiches de comparaison à taille identique. Transparence préservée. |
| vue-eclatee.webp | Illustration technique en complément ou secours de la 3D existante. Ne pas supprimer la maquette fonctionnelle. |
| capteur.webp | Transition vers les températures / détail du produit. Boîtier illustratif du prototype. |
| peche.webp, port.webp | Contexte et informations institutionnelles. |
| point-echange.webp | Section point collectif de recongélation. Ajouter « Concept proposé, à valider ». |
| vague.webp | Poster statique de la section digitale. |
| logo-bleu.webp, logo-blanc.webp | En-tête/navigation, footer. Conserver les proportions et couleurs officielles. |

## Direction Motion pour Claude Code
- Hero : arrière-plan MP4 en `object-fit: cover` sur la majorité de l'écran, contraste de texte via dégradé sombre. Titre et CTA en vrais éléments HTML au-dessus. Sur grand écran, conserver le bateau à droite. Sur téléphone, image poster en priorité, source verticale si la vidéo est activée. Ne charger qu'une source à la fois.
- Reprendre les médias déjà présents dans le projet si ce sont des prises de vue réellement animées du bateau et si elles sont utilisables pour un fond sans texte. La version caméra livrée est une option légère.
- Afficher le poster immédiatement avant de charger la vidéo. Utiliser muted, loop, playsInline et une commande de pause/reprise accessible pour toute animation continue. Ne pas autocharger les vidéos secondaires.
- Respecter prefers-reduced-motion et, lorsque détecté, le mode économie de données. Dans ce cas garder les posters statiques.
- Eventuellement utiliser GSAP/ScrollTrigger déjà présent pour les transitions entre sections, avec nettoyage des animations au démontage des composants. Éviter d'ajouter plusieurs moteurs concurrents de scroll.
- Limiter l'animation du dashboard à une courte transition entre valeurs effectivement reçues (aucun changement décoratif des mesures).
- Eviter un second canvas 3D ou une vidéo derrière un canvas déjà gourmand.
- Mettre en pause les vidéos invisibles ou lorsque l'onglet est masqué. La décision manuelle de pause doit être conservée lors d'un changement de visibilité.
- Garder les données simulées et les seuils expérimentaux clairement identifiés.
- Contrôler le layout à 390 px, tablette, desktop et 1920 × 1080 (TV), le mode hors ligne et les liens QR après publication.

## Consigne
Les illustrations nouvelles et les images de produit générées sont des visualisations du projet, pas des images certifiées de l'installation réelle. Utiliser les photos réelles du prototype lorsqu'elles seront disponibles.

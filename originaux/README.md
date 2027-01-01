# Fichiers originaux

Les sources en pleine qualité. Le site ne les utilise pas directement : il a ses propres copies, plus légères.

| Original | Version du site |
| --- | --- |
| `catalogue-canva.pptx` (police : Inter) | `public/catalogue/page-*.webp`, `public/docs/catalogue-marsa-smart.pdf` |
| `depliant.pdf` | `public/catalogue/`, `public/docs/flyer-marsa-smart.pdf` |
| `maquette-3d.html` | `public/maquette/index.html` |
| `logos/` | `src/assets/marsa-smart-*.webp` |
| `videos/` | `public/media/film-*.mp4` |

Modifier un original ne change pas le site : il faut aussi refaire la version correspondante.

`sans-etiquette/` contient les photos de caisse sans boîtier blanc ni autocollant, et `videos/accueil-original.mp4` la vidéo d'accueil d'origine. `python scripts/qr_caisses.py` y pose l'autocollant QR code et refait les images du site, la vidéo d'accueil, le catalogue (PowerPoint, PDF, pages) et le dépliant. L'adresse du QR code vient de `VITE_PUBLIC_URL` (`.env.local`) ; sans elle, de `ADRESSE_PROVISOIRE`, en haut du script.

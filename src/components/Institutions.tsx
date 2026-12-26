import { img } from '../assets'

/** Logos institutionnels toujours sur fond blanc : leur texte est noir. */
export const Institutions = () => (
  <div className="inline-flex flex-wrap items-center gap-8 bg-white px-7 py-5">
    <img src={img.isiam} alt="ISIAM Agadir" width={203} height={300} loading="lazy" className="h-24 w-auto" />
    <img src={img.univ} alt="Universiapolis, Université Internationale d’Agadir" width={520} height={180} loading="lazy" className="h-16 w-auto" />
  </div>
)

const FILMS = [
  { src: '/media/film-reel.mp4', poster: img.filmReal, title: 'Le trajet en images', text: '40 secondes, sous-titres en français. Images d’illustration.' },
  { src: '/media/film-etapes.mp4', poster: img.filmSteps, title: 'Les sept étapes expliquées', text: '2 minutes, sous-titres en français. Animation.' },
]

export const Films = () => __STANDALONE__ ? null : (
  <div className="grid gap-x-8 gap-y-10 lg:grid-cols-2">
    {FILMS.map((f) => (
      <figure key={f.src}>
        <video controls playsInline preload="none" poster={f.poster} width={1280} height={720} aria-label={f.title} className="aspect-video w-full bg-abyss"><source src={f.src} type="video/mp4" /></video>
        <figcaption className="mt-3"><b className="block text-lg">{f.title}</b><span className="text-soft">{f.text}</span></figcaption>
      </figure>
    ))}
  </div>
)

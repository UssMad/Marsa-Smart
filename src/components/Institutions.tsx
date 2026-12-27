import { Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { img } from '../assets'
import { filming } from '../motion/still'

/** Logos institutionnels toujours sur fond blanc : leur texte est noir. */
export const Institutions = ({ small = false }: { small?: boolean }) => (
  <div className={`inline-flex flex-wrap items-center bg-white ${small ? 'gap-5 px-4 py-3' : 'gap-8 px-7 py-5'}`}>
    <img src={img.isiam} alt="ISIAM Agadir" width={203} height={300} loading="lazy" className={`w-auto ${small ? 'h-14' : 'h-24'}`} />
    <img src={img.univ} alt="Universiapolis, Université Internationale d’Agadir" width={520} height={180} loading="lazy" className={`w-auto ${small ? 'h-10' : 'h-16'}`} />
  </div>
)

interface Clip { src: string; poster: string; title: string; text: string }
const VOYAGE_CLIP: Clip = { src: '/videos/marsa/voyage-poisson.mp4', poster: '/images/marsa/motion/voyage-poisson-poster.webp', title: 'Le voyage du poisson', text: '21 secondes, sans son. Montage d’illustrations, pas une captation du port.' }
const FILMS: Clip[] = [
  { src: '/media/film-reel.mp4', poster: img.filmReal, title: 'Le trajet en images', text: '40 secondes, sous-titres en français. Images d’illustration.' },
  { src: '/media/film-etapes.mp4', poster: img.filmSteps, title: 'Les sept étapes expliquées', text: '2 minutes, sous-titres en français. Animation.' },
]

function Film({ src, poster, title, text }: Clip) {
  const video = useRef<HTMLVideoElement>(null)
  const [started, setStarted] = useState(false)
  useEffect(() => () => filming.set(false), [])
  // Un seul film à la fois, et les fonds animés s'arrêtent pendant la lecture.
  const onPlay = () => { setStarted(true); filming.set(true); document.querySelectorAll<HTMLVideoElement>('video[controls]').forEach((v) => { if (v !== video.current) v.pause() }) }
  const onStop = () => { if (![...document.querySelectorAll<HTMLVideoElement>('video[controls]')].some((v) => !v.paused)) filming.set(false) }
  return (
    <figure>
      <div className="group relative overflow-hidden bg-abyss">
        <video ref={video} controls={started} playsInline preload="none" poster={poster} width={1280} height={720} aria-label={title} onPlay={onPlay} onPause={onStop} onEnded={onStop} className="aspect-video w-full" ><source src={src} type="video/mp4" /></video>
        {!started && <button className="absolute inset-0 grid size-full place-items-center bg-abyss/25 transition-colors hover:bg-abyss/10" aria-label={`Lire : ${title}`} onClick={() => { setStarted(true); void video.current?.play() }}><span className="grid size-20 place-items-center rounded-full bg-cyan text-navy transition-transform duration-300 group-hover:scale-110"><Play size={32} fill="currentColor" className="translate-x-0.5" aria-hidden /></span></button>}
      </div>
      <figcaption className="mt-3"><b className="block text-lg">{title}</b><span className="opacity-80">{text}</span></figcaption>
    </figure>
  )
}

export const Films = () => __STANDALONE__ ? null : (
  <div className="grid gap-x-8 gap-y-10 lg:grid-cols-2">
    <div className="lg:col-span-2 xl:col-span-1 xl:row-span-2 [&_video]:xl:aspect-[4/3] [&_video]:object-cover"><Film {...VOYAGE_CLIP} /></div>
    {FILMS.map((f) => <Film key={f.src} {...f} />)}
  </div>
)

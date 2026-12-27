import { Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useAlive, useMedia, useReduced } from './hooks'
import { filming, still } from './still'

const BASE = import.meta.env.BASE_URL
const pic = (path: string) => `${BASE}images/marsa/${path}.webp`

/** Image fournie, avec sa version légère. La version en un seul fichier n'embarque pas ces images. */
export function Pic({ path, alt, w, h, sizes = '100vw', small = true, eager = false, className = '' }: { path: string; alt: string; w: number; h: number; sizes?: string; small?: boolean; eager?: boolean; className?: string }) {
  if (__STANDALONE__) return null
  return <img src={pic(path)} srcSet={small ? `${pic(`${path}-800`)} 800w, ${pic(path)} ${w}w` : undefined} sizes={small ? sizes : undefined} alt={alt} width={w} height={h} loading={eager ? 'eager' : 'lazy'} decoding="async" className={className} />
}

/** Réseau lent ou économie de données : l'image fixe suffit. */
const lightNetwork = () => {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  return !!c?.saveData || /(^|-)(2g|3g)$/.test(c?.effectiveType ?? '')
}

type Loop = 'MARSA-SMART-Hero-Waves' | 'hero-camera-desktop' | 'ocean-3d-loop' | 'vague-digitale-loop' | 'voyage-poisson'
/** Fond vivant : l'image d'abord, puis la vidéo muette quand elle occupe le centre de l'écran. */
export function Backdrop({ name, portrait, eager = false, className = '', media = '' }: { name: Loop; portrait?: 'hero-camera-mobile'; eager?: boolean; className?: string; media?: string }) {
  const box = useRef<HTMLDivElement>(null), video = useRef<HTMLVideoElement>(null)
  const tall = useMedia('(max-width: 1023px) and (orientation: portrait)')
  const file = tall && portrait ? portrait : name
  const alive = useAlive(box, eager ? '0px' : '-25% 0px -25% 0px')
  const reduced = useReduced(), paused = still.use(), film = filming.use()
  const [light] = useState(lightNetwork)
  const [wanted, setWanted] = useState(false), [shown, setShown] = useState('')
  const run = alive && !paused && !film && !reduced && !light && !__STANDALONE__
  useEffect(() => { if (run) setWanted(true) }, [run])
  useEffect(() => {
    const v = video.current
    if (!v) return
    if (run) void v.play().catch(() => {}); else v.pause()
  }, [run, wanted, file])
  if (__STANDALONE__) return null
  return (
    <div ref={box} aria-hidden className={`absolute inset-0 overflow-hidden ${className}`}>
      <img src={pic(`motion/${file}-poster`)} alt="" loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} className={`absolute inset-0 size-full object-cover ${media}`} />
      {wanted && !reduced && <video ref={video} key={file} muted loop playsInline preload="auto" tabIndex={-1} src={`${BASE}videos/marsa/${file}.mp4`} onPlaying={() => setShown(file)} className={`absolute inset-0 size-full object-cover transition-opacity duration-700 ${media} ${shown === file ? '' : 'opacity-0'}`} />}
    </div>
  )
}

/** Arrête tous les fonds et toutes les boucles du site. Le choix est gardé. */
export function MotionToggle({ className = '' }: { className?: string }) {
  const paused = still.use(), reduced = useReduced()
  if (reduced) return null
  const Icon = paused ? Play : Pause
  return <button className={`inline-flex min-h-11 items-center gap-2 text-sm font-semibold ${className}`} onClick={() => still.set(!paused)}><Icon size={16} aria-hidden />{paused ? 'Relancer les animations' : 'Arrêter les animations'}</button>
}

const WAVE = 'M0 60C200 20 400 20 600 60S1000 100 1200 60S1600 20 1800 60S2200 100 2400 60V121H0Z'
const CREST = 'M0 60C200 20 400 20 600 60S1000 100 1200 60S1600 20 1800 60S2200 100 2400 60'
/** La houle qui sépare deux sections. `fill` : couleur de la section qui suit. */
export function WaveEdge({ fill, className = '' }: { fill: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const alive = useAlive(ref)
  const layer = 'absolute inset-y-0 left-0 h-full w-[200%]'
  return (
    <div ref={ref} data-alive={alive} aria-hidden className={`pointer-events-none relative h-[clamp(3rem,2rem+4vw,7rem)] overflow-hidden ${className}`}>
      <svg viewBox="0 0 2400 120" preserveAspectRatio="none" className={`${layer} tide tide-1 fill-ocean opacity-45`}><path d={WAVE} transform="translate(0 -34)" /></svg>
      <svg viewBox="0 0 2400 120" preserveAspectRatio="none" className={`${layer} tide tide-2 fill-cyan opacity-35`}><path d={WAVE} transform="translate(0 -14)" /></svg>
      <svg viewBox="0 0 2400 120" preserveAspectRatio="none" className={`${layer} tide tide-3 ${fill}`}><path d={WAVE} transform="translate(0 14)" /><path d={CREST} transform="translate(0 14)" fill="none" className="stroke-cyan" strokeWidth="3" vectorEffect="non-scaling-stroke" /></svg>
    </div>
  )
}

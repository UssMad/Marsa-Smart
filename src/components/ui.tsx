import { AlertTriangle, CheckCircle2, CircleSlash, Maximize2, OctagonAlert, Snowflake, Wifi, WifiOff } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { STATES } from '../content/fr'
import type { ThermalState } from '../lib/types'
import { Pic, WaveEdge } from '../motion/media'
import { glide } from '../motion/Smooth'

const LOOK: Record<ThermalState, { icon: typeof Wifi; light: string; sea: string }> = {
  ok: { icon: CheckCircle2, light: 'text-ok', sea: 'text-[#8df0b0]' },
  watch: { icon: AlertTriangle, light: 'text-watch', sea: 'text-[#ffd27a]' },
  critical: { icon: OctagonAlert, light: 'text-crit', sea: 'text-[#ffc2bd]' },
  low: { icon: Snowflake, light: 'text-crit', sea: 'text-[#ffc2bd]' },
  stale: { icon: CircleSlash, light: 'text-soft', sea: 'text-white/85' },
}

export function StateTag({ state, sea = false }: { state: ThermalState; sea?: boolean }) {
  const { icon: Icon, light, sea: onSea } = LOOK[state]
  return <span key={state} className={`swap inline-flex items-center gap-1.5 font-bold ${sea ? onSea : light}`}><Icon size={18} aria-hidden />{STATES[state]}</span>
}

export function OnlineTag({ online }: { online: boolean }) {
  const Icon = online ? Wifi : WifiOff
  return <span className={`inline-flex items-center gap-1.5 font-semibold ${online ? '' : 'opacity-80'}`}><Icon size={17} aria-hidden />{online ? 'En ligne' : 'Hors ligne'}</span>
}

export function Section({ id, title, intro, children, className = '' }: { id?: string; title: string; intro?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={`py-14 md:py-20 ${className}`}>
      <div className="wrap">
        <h2 className="arrive">{title}</h2>
        {intro && <p className="mt-4 max-w-[65ch] text-lg text-soft">{intro}</p>}
        <div className="mt-9">{children}</div>
      </div>
    </section>
  )
}

export function PageHead({ title, children, image, cutout, compact = false }: { title: string; children?: ReactNode; image?: string; cutout?: string; compact?: boolean }) {
  return (
    <header className="page-head relative overflow-hidden bg-navy text-white">
      {image && <div className="head-photo absolute inset-y-0 right-0 w-full md:w-[68%]"><Pic path={image} alt="" w={1500} h={844} sizes="(min-width: 768px) 68vw, 100vw" eager className="size-full object-cover" /></div>}
      <div className={`wrap relative ${compact ? 'pt-8 pb-3 md:pt-10' : 'pt-12 pb-8 md:pt-[clamp(4rem,9vh,8rem)] md:pb-12'}`}>
        <h1 className="max-w-[18ch] text-[clamp(2.7rem,1.8rem+4vw,5.6rem)]">{title}</h1>
        {children && <div className="mt-4 max-w-[62ch] text-lg text-white/90">{children}</div>}
        {cutout && <Pic path={cutout} alt="" w={1536} h={1024} sizes="40vw" eager className="absolute right-0 bottom-0 hidden w-[44%] max-w-[44rem] lg:block" />}
      </div>
      <WaveEdge fill="fill-ground" />
    </header>
  )
}

export function useFullscreen<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const h = () => setOn(document.fullscreenElement === ref.current && !!ref.current)
    document.addEventListener('fullscreenchange', h)
    return () => document.removeEventListener('fullscreenchange', h)
  }, [])
  const toggle = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void ref.current?.requestFullscreen?.().catch(() => {})
  }, [])
  return { ref, on, toggle }
}
export const FullscreenButton = ({ on, toggle }: { on: boolean; toggle: () => void }) => (
  <button className="btn btn-line" onClick={toggle}><Maximize2 size={17} aria-hidden />{on ? 'Quitter le plein écran' : 'Plein écran'}</button>
)

export function useDark() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  useEffect(() => {
    const o = new MutationObserver(() => setDark(document.documentElement.classList.contains('dark')))
    o.observe(document.documentElement, { attributeFilter: ['class'] })
    return () => o.disconnect()
  }, [])
  return dark
}

export function useTitle(title: string) {
  useEffect(() => { document.title = `${title} | MARSA SMART` }, [title])
}

/** Fait défiler vers #ancre après un changement de page, sinon revient en haut. */
export function ScrollManager() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) { glide(0, true); return }
    const id = setTimeout(() => { const el = document.getElementById(decodeURIComponent(hash.slice(1))); if (el) glide(el) }, 60)
    return () => clearTimeout(id)
  }, [pathname, hash])
  return null
}

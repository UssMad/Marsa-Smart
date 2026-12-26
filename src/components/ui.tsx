import { AlertTriangle, CheckCircle2, CircleSlash, Maximize2, OctagonAlert, Snowflake, Wifi, WifiOff } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { STATES } from '../content/fr'
import type { ThermalState } from '../lib/types'

const LOOK: Record<ThermalState, { icon: typeof Wifi; light: string; sea: string }> = {
  ok: { icon: CheckCircle2, light: 'text-ok', sea: 'text-[#8df0b0]' },
  watch: { icon: AlertTriangle, light: 'text-watch', sea: 'text-[#ffd27a]' },
  critical: { icon: OctagonAlert, light: 'text-crit', sea: 'text-[#ffc2bd]' },
  low: { icon: Snowflake, light: 'text-crit', sea: 'text-[#ffc2bd]' },
  stale: { icon: CircleSlash, light: 'text-soft', sea: 'text-white/85' },
}

export function StateTag({ state, sea = false }: { state: ThermalState; sea?: boolean }) {
  const { icon: Icon, light, sea: onSea } = LOOK[state]
  return <span className={`inline-flex items-center gap-1.5 font-bold ${sea ? onSea : light}`}><Icon size={18} aria-hidden />{STATES[state]}</span>
}

export function OnlineTag({ online }: { online: boolean }) {
  const Icon = online ? Wifi : WifiOff
  return <span className="inline-flex items-center gap-1.5 font-semibold"><Icon size={17} aria-hidden />{online ? 'En ligne' : 'Hors ligne'}</span>
}

/** Le chevron du flyer : la pointe du M du logo, qui coupe l'image et montre la suite. */
export function Chevron({ fill, className = '' }: { fill: string; className?: string }) {
  return (
    <svg viewBox="0 0 1200 180" preserveAspectRatio="none" aria-hidden className={`block w-full ${className}`}>
      <polygon points="0,12 400,136 1200,0 1200,181 0,181" className="fill-cyan" />
      <polygon points="0,52 400,172 1200,34 1200,181 0,181" className={fill} />
    </svg>
  )
}

export function Section({ id, title, intro, children, className = '' }: { id?: string; title: string; intro?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={`py-14 md:py-20 ${className}`}>
      <div className="wrap">
        <h2>{title}</h2>
        {intro && <p className="mt-4 max-w-[65ch] text-lg text-soft">{intro}</p>}
        <div className="mt-9">{children}</div>
      </div>
    </section>
  )
}

export function PageHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="bg-navy text-white">
      <div className="wrap pt-12 pb-6 md:pt-16">
        <h1 className="max-w-[18ch] text-[clamp(2.7rem,1.8rem+4vw,5rem)]">{title}</h1>
        {children && <div className="mt-4 max-w-[62ch] text-lg text-white/85">{children}</div>}
      </div>
      <Chevron fill="fill-ground" className="h-12 md:h-20" />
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
    if (!hash) { window.scrollTo({ top: 0, behavior: 'instant' }); return }
    const id = setTimeout(() => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView(), 60)
    return () => clearTimeout(id)
  }, [pathname, hash])
  return null
}

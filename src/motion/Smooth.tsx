import type Lenis from 'lenis'
import { useEffect } from 'react'
import { useReduced } from './hooks'

let lenis: Lenis | null = null
/** Seul point d'entrée pour faire défiler la page, avec ou sans Lenis. */
export function glide(to: number | Element, instant = false) {
  if (lenis) { lenis.scrollTo(to as number | HTMLElement, instant ? { immediate: true, force: true } : { duration: 1 }); return }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const behavior = instant || reduced ? 'instant' : 'smooth'
  if (typeof to === 'number') window.scrollTo({ top: to, behavior }); else to.scrollIntoView({ behavior })
}
export const topbar = () => document.querySelector<HTMLElement>('[data-topbar]')?.offsetHeight ?? 0

/** Défilement adouci à la souris. Au doigt, le téléphone garde le sien. */
export function Smooth() {
  const reduced = useReduced()
  useEffect(() => {
    if (reduced || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    let off = false
    void import('lenis').then(({ default: L }) => { if (!off) lenis = new L({ autoRaf: true, lerp: 0.14, allowNestedScroll: true, anchors: true }) })
    return () => { off = true; lenis?.destroy(); lenis = null }
  }, [reduced])
  return null
}

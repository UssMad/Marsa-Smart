import { useEffect, useRef, useState, type RefObject } from 'react'

export function useMedia(q: string) {
  const [on, setOn] = useState(() => matchMedia(q).matches)
  useEffect(() => { const m = matchMedia(q), f = () => setOn(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [q])
  return on
}
export const useReduced = () => useMedia('(prefers-reduced-motion: reduce)')
export const useWide = () => useMedia('(min-width: 1024px) and (min-height: 600px)')

/** Vrai quand l'élément est à l'écran et l'onglet visible : sinon, toute animation s'arrête. */
export function useAlive(ref: RefObject<Element | null>, margin = '0px') {
  const [alive, setAlive] = useState(false)
  useEffect(() => {
    let seen = false
    const f = () => setAlive(seen && !document.hidden)
    const o = new IntersectionObserver(([e]) => { seen = e.isIntersecting; f() }, { rootMargin: margin })
    if (ref.current) o.observe(ref.current)
    document.addEventListener('visibilitychange', f)
    return () => { o.disconnect(); document.removeEventListener('visibilitychange', f) }
  }, [ref, margin])
  return alive
}

/** Vrai dès la première apparition, puis pour toujours. */
export function useSeen(ref: RefObject<Element | null>, margin = '0px 0px -20% 0px') {
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    if (seen || !ref.current) return
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) setSeen(true) }, { rootMargin: margin })
    o.observe(ref.current)
    return () => o.disconnect()
  }, [ref, seen, margin])
  return seen
}

/** Progression 0..1 du défilement à travers une section haute, lissée par ScrollTrigger. */
export function useScrub(ref: RefObject<HTMLElement | null>, on: boolean, update: (p: number) => void) {
  const fn = useRef(update)
  fn.current = update
  useEffect(() => {
    if (!on || !ref.current) return
    let kill = () => {}, off = false
    void Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{ gsap }, { ScrollTrigger }]) => {
      if (off || !ref.current) return
      gsap.registerPlugin(ScrollTrigger)
      const s = { p: 0 }
      const top = () => document.querySelector<HTMLElement>('[data-topbar]')?.offsetHeight ?? 0
      const t = gsap.to(s, { p: 1, ease: 'none', onUpdate: () => fn.current(s.p), scrollTrigger: { trigger: ref.current, start: () => `top ${top()}px`, end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true } })
      // Les images et les polices changent les hauteurs après le premier calcul.
      const ro = new ResizeObserver(() => ScrollTrigger.refresh())
      ro.observe(document.body)
      kill = () => { ro.disconnect(); t.scrollTrigger?.kill(); t.kill() }
    })
    return () => { off = true; kill() }
  }, [ref, on])
}

/** Appareil assez solide pour la 3D ? Sinon, une image fixe la remplace. */
export function canRender3D() {
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  if (__STANDALONE__ || n.connection?.saveData || (n.deviceMemory ?? 8) < 3 || (n.hardwareConcurrency ?? 8) < 3) return false
  try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false }
}

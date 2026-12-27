import { useRef, type PointerEvent, type ReactNode } from 'react'

/** Le bouton suit légèrement la souris. Au doigt, il reste en place. */
export function Magnetic({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null)
  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || !ref.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const r = ref.current.parentElement!.getBoundingClientRect()
    ref.current.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.12}px, ${(e.clientY - r.top - r.height / 2) * 0.22}px)`
  }
  return <span className="inline-block" onPointerMove={move} onPointerLeave={() => { if (ref.current) ref.current.style.transform = '' }}><span ref={ref} className="inline-block transition-transform duration-300 ease-out">{children}</span></span>
}

/** Une valeur mesurée ne « compte » jamais : la nouvelle remplace l'ancienne d'un seul mouvement. */
export const Swap = ({ value, children }: { value: string | number | null; children: ReactNode }) => <span key={String(value)} className="swap inline-block">{children}</span>

import { ArrowRight, ChevronLeft, ChevronRight, Download, Maximize2, Minimize2, ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { FOLDS, PAGES, type Leaf } from '../content/catalogue'
import './booklet.css'
import { useFullscreen } from './ui'

const src = (n: string | number) => `/catalogue/${typeof n === 'number' ? `page-${n}` : n}.webp`
const LEAVES = PAGES.length / 2

function useWide() {
  const [wide, setWide] = useState(() => matchMedia('(min-width: 768px)').matches)
  useEffect(() => {
    const m = matchMedia('(min-width: 768px)'), f = () => setWide(m.matches)
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  return wide
}

/** Glisser du doigt et flèches du clavier. */
function useTurn(go: (d: 1 | -1) => void, free: boolean) {
  const x = useRef<number | null>(null)
  const swiped = useRef(false)
  return {
    onPointerDown: (e: PointerEvent) => { x.current = e.clientX; swiped.current = false },
    onPointerUp: (e: PointerEvent) => { const d = x.current === null ? 0 : e.clientX - x.current; x.current = null; if (free && Math.abs(d) > 40) { swiped.current = true; go(d < 0 ? 1 : -1) } },
    // Un glissement à la souris finit aussi par un clic : il ne doit pas tourner deux pages.
    onClickCapture: (e: MouseEvent) => { if (swiped.current) { swiped.current = false; e.stopPropagation(); e.preventDefault() } },
    onPointerCancel: () => { x.current = null },
    onKeyDown: (e: KeyboardEvent) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1) },
  }
}

const ZOOMS = [1, 1.4, 1.9, 2.6]
/** Cadre de lecture : zoom, plein écran et fichier d'origine. Agrandi, le document se parcourt en le faisant défiler. */
function Reader({ zoom, setZoom, pdf, children }: { zoom: number; setZoom: (z: number) => void; pdf: string; children: ReactNode }) {
  const { ref, on, toggle } = useFullscreen<HTMLDivElement>()
  const i = ZOOMS.indexOf(zoom), tool = 'btn btn-line'
  return (
    <div ref={ref} data-full={on} className="reader">
      <div className="mb-5 flex flex-wrap items-center justify-center gap-2">
        <button className={tool} disabled={!i} onClick={() => setZoom(ZOOMS[i - 1])} aria-label="Réduire"><ZoomOut size={18} aria-hidden /></button>
        <p role="status" className="min-w-16 text-center font-bold tabular-nums">{Math.round(zoom * 100)} %</p>
        <button className={tool} disabled={i === ZOOMS.length - 1} onClick={() => setZoom(ZOOMS[i + 1])} aria-label="Agrandir"><ZoomIn size={18} aria-hidden /></button>
        <button className={tool} onClick={toggle}>{on ? <Minimize2 size={17} aria-hidden /> : <Maximize2 size={17} aria-hidden />}{on ? 'Quitter' : 'Plein écran'}</button>
        <a className={tool} href={pdf} download><Download size={17} aria-hidden />PDF</a>
      </div>
      <div className={zoom > 1 ? 'reader-pan' : ''} tabIndex={zoom > 1 ? 0 : undefined} style={{ '--zoom': zoom } as CSSProperties}>{children}</div>
    </div>
  )
}

const Words = ({ leaves }: { leaves: Pick<Leaf, 'title' | 'text'>[] }) => (
  <details className="mt-6 border-t border-line pt-4"><summary className="font-bold">Lire le texte en grand</summary>
    <div className="mt-4 grid gap-x-12 gap-y-6 md:grid-cols-2">{leaves.map((l) => <div key={l.title}><h3 className="text-2xl">{l.title}</h3>{l.text.map((t) => <p key={t} className="mt-2 max-w-[60ch] text-lg">{t}</p>)}</div>)}</div>
  </details>
)

export function Catalogue() {
  const wide = useWide()
  const [page, setPage] = useState(0)
  const turned = Math.ceil(page / 2)
  const shown = wide ? [turned * 2 - 1, turned * 2].filter((p) => p >= 0 && p < PAGES.length) : [page]
  const go = (d: 1 | -1) => setPage((p) => (wide ? Math.min(LEAVES * 2 - 1, Math.max(0, (Math.ceil(p / 2) + d) * 2)) : Math.min(PAGES.length - 1, Math.max(0, p + d))))
  const [zoom, setZoom] = useState(1)
  const turn = useTurn(go, zoom === 1)
  const first = turned === 0, last = page === PAGES.length - 1 || (wide && turned === LEAVES)
  const shift = wide ? (zoom > 1 ? 0 : first ? -25 : turned === LEAVES ? 25 : 0) : page % 2 ? 0 : -50
  const where = shown.length === 2 ? `Pages ${shown[0] + 1} et ${shown[1] + 1} sur ${PAGES.length}` : `Page ${shown[0] + 1} sur ${PAGES.length}`
  return (
    <div role="group" aria-label="Catalogue à feuilleter" {...turn}>
      <Reader zoom={zoom} setZoom={setZoom} pdf="/docs/catalogue-marsa-smart.pdf"><div className="book-frame mx-auto overflow-hidden md:overflow-visible">
        <div className="book w-[200%] md:w-full" data-side={first ? 'right' : turned === LEAVES ? 'left' : 'both'} style={{ transform: `translateX(${shift}%)` }}>
          {Array.from({ length: LEAVES }, (_, i) => (
            <div key={i} className="book-leaf" data-turned={i < turned} style={{ zIndex: i < turned ? i + 1 : LEAVES - i }} onClick={() => wide && go(i < turned ? -1 : 1)}>
              {[i * 2, i * 2 + 1].map((p, side) => <img key={p} src={src(p + 1)} alt={shown.includes(p) ? `Page ${p + 1} : ${PAGES[p].title}` : ''} aria-hidden={!shown.includes(p)} width={1000} height={1419} draggable={false} loading={p < 3 ? 'eager' : 'lazy'} className={side ? 'book-back' : ''} />)}
            </div>
          ))}
        </div>
      </div></Reader>
      <div className="mt-9 flex items-center justify-center gap-4">
        <button className="btn btn-line" disabled={first} onClick={() => go(-1)} aria-label="Page précédente"><ChevronLeft size={20} aria-hidden /></button>
        <p role="status" className="min-w-44 text-center font-bold">{where}</p>
        <button className="btn btn-line" disabled={last} onClick={() => go(1)} aria-label="Page suivante"><ChevronRight size={20} aria-hidden /></button>
      </div>
      <div className="mt-5 flex min-h-12 flex-wrap justify-center gap-3">
        {first ? <button className="btn btn-main" onClick={() => go(1)}>Ouvrir le catalogue</button>
          : shown.map((p) => PAGES[p].door).filter((d) => !!d).map((d) => <Link key={d.to} to={d.to} className="btn btn-main">{d.label}<ArrowRight size={18} aria-hidden /></Link>)}
      </div>
      <Words leaves={shown.map((p) => PAGES[p])} />
    </div>
  )
}

const Face = ({ name, back }: { name: string; back?: boolean }) => <img src={src(name)} alt="" draggable={false} loading="lazy" className={back ? 'fold-back' : ''} />

export function Leaflet() {
  const [step, setStep] = useState(0)
  const go = (d: 1 | -1) => setStep((s) => Math.min(FOLDS.length - 1, Math.max(0, s + d)))
  const [zoom, setZoom] = useState(1)
  const turn = useTurn(go, zoom === 1)
  const next = (step + 1) % FOLDS.length
  return (
    <div role="group" aria-label="Dépliant à ouvrir" {...turn}>
      <Reader zoom={zoom} setZoom={setZoom} pdf="/docs/flyer-marsa-smart.pdf"><div className="fold-stage" data-step={step} onClick={() => setStep(next)}>
        <div className="fold-sheet" role="img" aria-label={`Dépliant : ${FOLDS[step].title}`}>
          <div className="fold-mid"><Face name="interieur-2" /><Face name="dos" back /></div>
          <div className="fold-right"><Face name="interieur-3" /><Face name="rabat" back /></div>
          <div className="fold-left"><Face name="interieur-1" /><Face name="couverture" back /></div>
        </div>
      </div></Reader>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <button className="btn btn-line" disabled={!step} onClick={() => go(-1)} aria-label="Étape précédente"><ChevronLeft size={20} aria-hidden /></button>
        <button className="btn btn-main min-w-52" onClick={() => setStep(next)}>{FOLDS[next].action}</button>
      </div>
      <p role="status" className="sr-only">{FOLDS[step].title}</p>
      <Words leaves={[FOLDS[step]]} />
    </div>
  )
}

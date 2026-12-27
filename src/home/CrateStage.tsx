import QRCode from 'qrcode'
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import closed from '../assets/caisse-3d.webp'
import { RotateCcw } from 'lucide-react'
import { StateTag } from '../components/ui'
import { usePublicUrl } from '../components/QrCard'
import { CRATE_PARTS, ICE_PART } from '../content/voyage'
import { useCrates } from '../data/useCrate'
import { temp } from '../lib/format'
import { Swap } from '../motion/bits'
import { Pic } from '../motion/media'
import { glide, topbar } from '../motion/Smooth'
import { still } from '../motion/still'
import { canRender3D, useAlive, useReduced, useScrub, useWide } from '../motion/hooks'
import type { createCrate, PartId } from '../three/crate'

const IDS: PartId[] = ['caisse', 'froid', 'poisson', 'sonde', 'boitier', 'qr']
const FROM = 0.3
const step = (p: number) => (p < 0.1 ? -1 : Math.min(IDS.length - 1, Math.max(0, Math.floor(((p - FROM) / (1 - FROM)) * IDS.length))))

export default function CrateStage() {
  const section = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null)
  const dots = useRef<Partial<Record<PartId, HTMLButtonElement | null>>>({})
  const crate = useRef<ReturnType<typeof createCrate>>(null)
  const near = useAlive(section, '160% 0px'), alive = useAlive(stage)
  const reduced = useReduced(), wide = useWide(), paused = still.use()
  const [can] = useState(canRender3D)
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false)
  const [active, setActive] = useState(-1), [open, setOpen] = useState(0)
  const [cooling, setCooling] = useState<'plates' | 'ice'>('plates')
  const url = usePublicUrl(cooling === 'plates' ? '/caisse/CAISSE-A' : '/caisse/CAISSE-B')
  const { kpis } = useCrates()
  const id = cooling === 'plates' ? 'A' : 'B'
  const threeD = can && !failed
  const scroll = threeD && !reduced
  const qr = useRef<HTMLCanvasElement>(null)

  useScrub(section, scroll, (p) => { if (crate.current) crate.current.progress = p; setActive(step(p)); setOpen(p < 0.1 ? 0 : p < FROM ? 1 : 2) })

  // three.js n'est téléchargé qu'à l'approche de la section.
  const started = useRef(false)
  useEffect(() => {
    if (!near || !threeD || started.current) return
    started.current = true
    qr.current = document.createElement('canvas')
    void Promise.all([import('../three/crate'), QRCode.toCanvas(qr.current, url, { width: 512, margin: 2 })]).then(async ([m]) => {
      if (!canvas.current || !stage.current) return
      crate.current = m.createCrate(canvas.current, qr.current!, !wide)
      if (reduced) { crate.current.progress = 1; setActive(0); setOpen(2) }
      const mine = crate.current
      await mine.warm()
      if (crate.current === mine) setReady(true)
    }).catch(() => setFailed(true))
  }, [near, threeD, url, wide, reduced])
  useEffect(() => () => { crate.current?.dispose(); crate.current = null; started.current = false }, [])

  useEffect(() => { if (crate.current) crate.current.focus = active < 0 ? null : IDS[active] }, [active, ready])
  useEffect(() => {
    if (!crate.current || !qr.current) return
    crate.current.cooling = cooling
    void QRCode.toCanvas(qr.current, url, { width: 512, margin: 2 }).then(() => crate.current?.refreshQr())
  }, [cooling, url, ready])

  useEffect(() => {
    if (!ready || !alive || !stage.current) return
    const box = stage.current, fit = () => crate.current?.resize(box.clientWidth, box.clientHeight)
    const ro = new ResizeObserver(fit)
    fit(); ro.observe(box)
    let raf = 0, last = performance.now()
    const loop = (now: number) => {
      crate.current?.frame(Math.min(0.05, (now - last) / 1000), reduced || paused, (k, x, y) => { const d = dots.current[k]; if (d) d.style.transform = `translate(${x}px, ${y}px)` })
      last = now; raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [ready, alive, reduced, paused])

  const show = (i: number) => {
    if (!scroll) { setActive(i); return }
    travel(FROM + ((i + 0.5) / IDS.length) * (1 - FROM))
  }
  // Le défilement reste le seul maître : les boutons l'emmènent au bon endroit.
  const travel = (p: number) => {
    if (!section.current) return
    const top = topbar(), r = section.current.getBoundingClientRect()
    glide(scrollY + r.top - top + (r.height - innerHeight + top) * p)
  }
  const pose = (i: number) => {
    if (scroll) { travel([0, 0.2, FROM + 0.03][i]); return }
    if (crate.current) crate.current.progress = [0, 0.2, 1][i]
    setOpen(i); if (i < 2) setActive(-1); else setActive(0)
  }
  const grab = useRef<[number, number] | null>(null)
  const down = (e: PointerEvent) => { grab.current = [e.clientX, e.clientY]; crate.current?.grab(); (e.target as Element).setPointerCapture(e.pointerId) }
  const move = (e: PointerEvent) => { if (!grab.current) return; crate.current?.move(e.clientX - grab.current[0], e.pointerType === 'mouse' ? e.clientY - grab.current[1] : 0); grab.current = [e.clientX, e.clientY] }
  const up = () => { grab.current = null; crate.current?.release() }
  const keys = (e: KeyboardEvent) => { const d = e.key === 'ArrowLeft' ? -22 : e.key === 'ArrowRight' ? 22 : 0; if (d) { e.preventDefault(); crate.current?.move(d, 0) } }

  const part = (k: PartId) => (k === 'froid' && cooling === 'ice' ? ICE_PART : CRATE_PARTS[k])
  const now = active >= 0 ? part(IDS[active]) : null
  const body = (
    <div className="wrap relative flex h-full flex-col py-7 lg:grid lg:grid-cols-[clamp(19rem,24vw,27rem)_1fr] lg:items-center lg:gap-6 lg:py-4">
      <div className="relative z-10 lg:order-none">
        <h2>La caisse, pièce par pièce</h2>
        <div role="group" aria-label="Choisir la caisse" className="mt-4 inline-flex rounded-[5px] border border-white/35 p-1">
          {([['plates', 'A, plaques'], ['ice', 'B, glace']] as const).map(([k, l]) => <button key={k} aria-pressed={cooling === k} onClick={() => setCooling(k)} className={`min-h-11 rounded-[3px] px-4 font-bold transition-colors ${cooling === k ? 'bg-cyan text-navy' : 'text-white hover:bg-white/10'}`}>{l}</button>)}
        </div>
        <ol className="mt-6 hidden lg:block">
          {IDS.map((k, i) => (
            <li key={k} className="border-t border-white/20 last:border-b">
              <button aria-expanded={active === i} onClick={() => show(i)} className={`flex min-h-11 w-full items-center py-2 text-left text-lg font-bold transition-colors ${active === i ? 'text-[#22c7ea]' : 'text-white/85 hover:text-white'}`}>{part(k).name}</button>
              <div className={`grid transition-[grid-template-rows] duration-500 ease-out ${active === i ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}><div className="overflow-hidden"><p className="text-white/90">{part(k).text}</p><p className="pt-1.5 pb-3 text-white/75">Limite : {part(k).limit}</p></div></div>
            </li>
          ))}
        </ol>
      </div>
      <div ref={stage} className="relative min-h-0 flex-1 lg:h-full lg:w-full">
        {__STANDALONE__ ? <img src={closed} alt="Caisse bleue ouverte, avec les sardines, la sonde, le boîtier et le QR code" width={1100} height={860} loading="lazy" className="absolute inset-0 size-full object-contain" />
          : <Pic path={cooling === 'plates' ? 'caisse-plaques' : 'caisse-glace'} alt={ready ? '' : 'Caisse bleue garnie de sardines, avec le boîtier capteur sur le bord'} w={1536} h={1024} sizes="60vw" className={`absolute inset-0 size-full object-contain p-[8%] transition-opacity duration-500 ${ready ? 'opacity-0' : ''}`} />}
        {threeD && <>
          <canvas ref={canvas} tabIndex={0} role="img" aria-label="Modèle 3D de la caisse. Flèches gauche et droite pour tourner." onKeyDown={keys} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className={`stage-canvas absolute inset-0 size-full cursor-grab touch-pan-y active:cursor-grabbing ${ready ? '' : 'opacity-0'}`} />
          {ready && IDS.map((k, i) => (
            <button key={k} ref={(el) => { dots.current[k] = el }} onClick={() => show(i)} aria-label={`Voir : ${part(k).name}`} className={`group absolute top-0 left-0 -mt-[22px] -ml-[22px] grid size-11 place-items-center transition-opacity duration-300 ${active < 0 ? 'pointer-events-none opacity-0' : ''}`}>
              <span className={`size-3.5 rounded-full border-2 border-white transition-all duration-300 ${active === i ? 'scale-150 bg-cyan' : 'bg-navy/70 group-hover:scale-125'}`} />
              <span className={`pointer-events-none absolute left-9 rounded-[4px] bg-navy px-2 py-0.5 text-sm font-bold whitespace-nowrap transition-opacity ${active === i ? '' : 'opacity-0 group-hover:opacity-100'}`}>{part(k).name}{k === 'sonde' && <> · <Swap value={kpis[id].current}>{temp(kpis[id].current)}</Swap></>}</span>
            </button>
          ))}
        </>}
      </div>
      <div className="relative z-10 lg:absolute lg:right-0 lg:bottom-5 lg:text-right">
        {threeD && ready && <div className="mb-3 flex flex-wrap items-center gap-2 lg:justify-end"><div role="group" aria-label="État de la caisse" className="inline-flex rounded-[5px] border border-white/35 bg-abyss/70 p-1">{['Fermée', 'Ouverte', 'Éclatée'].map((l, i) => <button key={l} aria-pressed={open === i} onClick={() => pose(i)} className={`min-h-10 rounded-[3px] px-3 text-sm font-bold transition-colors ${open === i ? 'bg-white text-navy' : 'hover:bg-white/10'}`}>{l}</button>)}</div><button onClick={() => crate.current?.recenter()} className="btn btn-sea bg-abyss/70"><RotateCcw size={16} aria-hidden /><span className="sr-only sm:not-sr-only">Recentrer</span></button></div>}
        <div className="min-h-[11.5rem] lg:hidden" aria-live="polite">{now ? <><p className="text-xl font-bold text-[#22c7ea]">{now.name}</p><p className="mt-1">{now.text}</p><p className="mt-1 text-white/75">Limite : {now.limit}</p></> : <p className="text-lg">Faites défiler pour ouvrir la caisse{threeD && ', glissez pour la tourner'}.</p>}</div>
        <p className="flex flex-wrap items-center gap-x-4 font-semibold lg:justify-end">Sonde de la caisse {id} : <Swap value={kpis[id].current}>{temp(kpis[id].current)}</Swap><StateTag state={kpis[id].state} sea /></p>
        <p className="mt-1 text-sm text-white/75">Visualisation illustrative du prototype. Les proportions et les ondes ne sont pas réelles.</p>
      </div>
    </div>
  )
  return (
    <section ref={section} aria-label="La caisse, pièce par pièce" className="bg-abyss text-white" style={scroll ? { height: '340svh' } : undefined}>
      <div className={`relative overflow-hidden ${scroll ? 'sticky top-[var(--topbar)] h-[calc(100svh-var(--topbar))]' : 'h-[max(46rem,85svh)]'}`}>
        <Pic path="vague" alt="" w={1672} h={941} small={false} className="absolute inset-0 size-full object-cover opacity-70" />
        <div aria-hidden className="stage-sea absolute inset-0" />
        {body}
      </div>
    </section>
  )
}

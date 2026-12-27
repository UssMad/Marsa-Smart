import { FlaskConical, LockKeyhole, Menu, Moon, Radio, Sun, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { img } from '../assets'
import { CONTACT } from '../content/fr'
import { switchMode, useData } from '../data/store'
import { clock } from '../lib/format'
import { Backdrop, MotionToggle, WaveEdge } from '../motion/media'
import { Smooth } from '../motion/Smooth'
import { Institutions } from './Institutions'
import { QrCode, usePublicUrl } from './QrCard'
import { ScrollManager, useDark } from './ui'

const NAV: (readonly [string, string])[] = [
  ['/', 'Accueil'], ['/solution', 'Notre solution'], ['/temperatures', 'Températures en direct'], ['/tracabilite', 'Traçabilité'],
  ...(__STANDALONE__ ? [] : [['/catalogue', 'Catalogue'] as const]), ['/infos', 'Informations'],
]

/** La version en un seul fichier n'a pas d'administration. */
const STAFF = !__STANDALONE__

export function SourceStrip() {
  const d = useData()
  if (d.mode === 'demo')
    return (
      <div className="bg-[#ffd27a] text-navy">
        <div className="wrap flex flex-wrap items-center justify-center gap-x-4 gap-y-0.5 py-1.5 text-center text-[0.8rem] font-bold sm:text-sm">
          <span className="inline-flex items-center gap-2"><FlaskConical size={16} aria-hidden />Données de démonstration — Mesures simulées</span>
          {d.liveReady && <button className="underline underline-offset-4" onClick={() => switchMode('live')}>Revenir aux mesures réelles</button>}
        </div>
      </div>
    )
  const { error, last } = d.sync
  return (
    <div className={error ? 'bg-[#ffc2bd] text-navy' : 'bg-abyss text-white'}>
      <div className="wrap flex flex-wrap items-center justify-center gap-x-4 py-1.5 text-center text-sm font-bold">
        <span className="inline-flex items-center gap-2"><Radio size={16} aria-hidden />
          {error ? `ThingSpeak ne répond pas. Dernière synchronisation : ${clock(last)}. Nouvel essai automatique.` : 'Mesures réelles, source ThingSpeak'}
        </span>
        <button className="underline underline-offset-4" onClick={() => switchMode('demo')}>Voir la démonstration</button>
      </div>
    </div>
  )
}

function ThemeButton() {
  const dark = useDark()
  // Le nouveau thème s'étend depuis le bouton, quand le navigateur sait le faire.
  const swap = (e: MouseEvent) => {
    const set = () => { document.documentElement.classList.toggle('dark', !dark); try { localStorage.setItem('marsa-theme', dark ? 'light' : 'dark') } catch { /* sans stockage */ } }
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) { set(); return }
    const r = e.currentTarget.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2
    void document.startViewTransition(set).ready.then(() => document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${Math.hypot(Math.max(x, innerWidth - x), innerHeight)}px at ${x}px ${y}px)`] }, { duration: 450, easing: 'cubic-bezier(0.45, 0.05, 0.2, 1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {})
  }
  return (
    <button className="grid size-11 place-items-center rounded-[5px] hover:bg-tint" aria-label={dark ? 'Passer en mode clair' : 'Passer en mode sombre'}
      onClick={swap}>
      {dark ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />}
    </button>
  )
}

/** Le trait glisse d'une page à l'autre au lieu de sauter. */
function MainNav({ link }: { link: (s: { isActive: boolean }) => string }) {
  const { pathname } = useLocation()
  const nav = useRef<HTMLElement>(null), mark = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const place = () => {
      const a = nav.current?.querySelector<HTMLElement>('[aria-current="page"]'), m = mark.current
      if (!m) return
      m.style.opacity = a ? '1' : '0'
      if (a) m.style.transform = `translateX(${a.offsetLeft}px) scaleX(${a.offsetWidth / 100})`
    }
    place()
    const o = new ResizeObserver(place)
    if (nav.current) o.observe(nav.current)
    return () => o.disconnect()
  }, [pathname])
  return <nav ref={nav} aria-label="Navigation principale" className="relative hidden gap-4 whitespace-nowrap lg:flex xl:gap-8">{NAV.map(([to, t]) => <NavLink key={to} to={to} end={to === '/'} className={link}>{t}</NavLink>)}<span ref={mark} aria-hidden className="nav-mark absolute -bottom-1 left-0 h-[3px] w-[100px] bg-cyan opacity-0" /></nav>
}

export function Layout() {
  const [open, setOpen] = useState(false)
  const dark = useDark()
  const { pathname, hash } = useLocation()
  const bar = useRef<HTMLDivElement>(null), burger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!bar.current) return
    const o = new ResizeObserver(([e]) => document.documentElement.style.setProperty('--topbar', `${e.borderBoxSize[0].blockSize}px`))
    o.observe(bar.current)
    return () => o.disconnect()
  }, [])
  useEffect(() => setOpen(false), [pathname, hash])
  const link = ({ isActive }: { isActive: boolean }) => `block py-2 font-bold transition-colors lg:py-1 ${isActive ? 'text-ink' : 'text-soft hover:text-ink'}`
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-cyan focus:p-3 focus:font-bold focus:text-navy">Aller au contenu</a>
      <Smooth />
      <ScrollManager />
      <div ref={bar} data-topbar className="sticky top-0 z-40" onKeyDown={(e) => { if (e.key === 'Escape' && open) { setOpen(false); burger.current?.focus() } }}>
        <SourceStrip />
        <header className="relative border-b border-line bg-panel">
          <div className="wrap flex items-center justify-between gap-6 py-2.5">
            <Link to="/" className="shrink-0"><img src={dark ? img.white : img.blue} alt="MARSA SMART, accueil" width={760} height={289} className="h-11 w-auto md:h-12 2xl:h-14" /></Link>
            <MainNav link={link} />
            <div className="flex items-center gap-1">
              <ThemeButton />
              {STAFF && <Link to="/admin" className="btn btn-line ml-2 hidden whitespace-nowrap lg:inline-flex"><LockKeyhole size={17} aria-hidden /><span className="sr-only xl:not-sr-only">Espace équipe</span></Link>}
              <button ref={burger} className="grid size-11 place-items-center rounded-[5px] hover:bg-tint lg:hidden" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'} onClick={() => setOpen(!open)}>{open ? <X aria-hidden /> : <Menu aria-hidden />}</button>
            </div>
          </div>
          <div inert={!open} className={`absolute inset-x-0 top-full grid bg-panel transition-[grid-template-rows,visibility] duration-300 ease-out lg:hidden ${open ? 'visible grid-rows-[1fr] shadow-xl' : 'invisible grid-rows-[0fr]'}`}>
            <nav id="menu" aria-label="Menu" className="overflow-hidden"><div className="wrap max-h-[calc(100svh-var(--topbar))] divide-y divide-line overflow-y-auto border-t border-line pb-5 text-xl">{NAV.map(([to, t]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex min-h-13 items-center font-bold ${isActive ? 'border-l-4 border-l-cyan pl-3 text-ink' : 'text-soft'}`}>{t}</NavLink>)}{STAFF && <div className="pt-4"><Link to="/admin" className="btn btn-line"><LockKeyhole size={17} aria-hidden />Espace équipe</Link></div>}</div></nav>
          </div>
        </header>
      </div>
      <main id="contenu" className="flex-1"><div key={pathname} className="page-in"><Outlet /></div></main>
      <Footer />
    </div>
  )
}

function Footer() {
  const local = /^http:/.test(usePublicUrl('/'))
  const item = 'inline-flex min-h-9 items-center font-semibold underline-offset-4 hover:underline'
  return (
    <footer className="relative overflow-hidden bg-abyss text-white">
      <Backdrop name="vague-digitale-loop" media="object-[70%_100%]" />
      <div aria-hidden className="absolute inset-0 bg-linear-to-r from-abyss via-abyss/85 to-abyss/45" />
      <WaveEdge fill="fill-ground" className="rotate-180" />
      <div className="wrap relative pt-10 pb-8 md:pt-16">
        <div className="grid gap-x-12 gap-y-12 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1.2fr_auto]">
          <div>
            <img src={img.white} alt="MARSA SMART" width={760} height={289} loading="lazy" className="h-20 w-auto lg:h-24" />
            <p className="mt-6 max-w-[16ch] font-display text-[clamp(1.9rem,1.4rem+1.4vw,2.9rem)] leading-[1.05] font-semibold">De la barque au marché, la maîtrise du froid.</p>
          </div>
          <nav aria-label="Pied de page"><ul>{[...NAV, ['/presentation', 'Mode présentation (TV)'] as const].map(([to, t]) => <li key={to}><Link to={to} className={item}>{t}</Link></li>)}{STAFF && <li><Link to="/admin" className={item}>Espace équipe</Link></li>}</ul></nav>
          <div className="space-y-4">
            <p className="max-w-[34ch]">Réalisé par les étudiants du Master Logistique, ISIAM Agadir, pour le Salon Halieutis 2027.</p>
            <Institutions small />
            <p><a className="font-semibold underline underline-offset-4" href={CONTACT.site}>{CONTACT.label}</a></p>
          </div>
          <div><QrCode path="/" className="size-32" /><p className="mt-2 max-w-32 text-sm font-semibold">{local ? 'Adresse locale : ce code ne marche pas encore ailleurs.' : 'Ouvrir le site sur un téléphone'}</p></div>
        </div>
        <div className="mt-12 flex flex-wrap items-center gap-x-7 gap-y-1 border-t border-white/20 pt-4 text-sm"><Link className={item} to="/confidentialite">Politique de confidentialité</Link><Link className={item} to="/mentions-legales">Mentions légales</Link><MotionToggle className="md:ml-auto" /></div>
      </div>
    </footer>
  )
}

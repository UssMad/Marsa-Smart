import { FlaskConical, LockKeyhole, Menu, Moon, Radio, Sun, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { img } from '../assets'
import { CONTACT } from '../content/fr'
import { switchMode, useData } from '../data/store'
import { clock } from '../lib/format'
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
  return (
    <button className="grid size-11 place-items-center rounded-[5px] hover:bg-tint" aria-label={dark ? 'Passer en mode clair' : 'Passer en mode sombre'}
      onClick={() => { document.documentElement.classList.toggle('dark', !dark); try { localStorage.setItem('marsa-theme', dark ? 'light' : 'dark') } catch { /* sans stockage */ } }}>
      {dark ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />}
    </button>
  )
}

export function Layout() {
  const [open, setOpen] = useState(false)
  const dark = useDark()
  const { pathname, hash } = useLocation()
  useEffect(() => setOpen(false), [pathname, hash])
  const link = ({ isActive }: { isActive: boolean }) =>
    `block border-b-[3px] py-2 font-bold lg:py-1 ${isActive ? 'border-cyan text-ink' : 'border-transparent text-soft hover:text-ink'}`
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-cyan focus:p-3 focus:font-bold focus:text-navy">Aller au contenu</a>
      <ScrollManager />
      <div className="sticky top-0 z-40">
        <SourceStrip />
        <header className="border-b border-line bg-panel">
          <div className="wrap flex items-center justify-between gap-6 py-2.5">
            <Link to="/" className="shrink-0"><img src={dark ? img.white : img.blue} alt="MARSA SMART, accueil" width={760} height={289} className="h-11 w-auto md:h-12" /></Link>
            <nav aria-label="Navigation principale" className="hidden gap-4 whitespace-nowrap lg:flex xl:gap-7">{NAV.map(([to, t]) => <NavLink key={to} to={to} end={to === '/'} className={link}>{t}</NavLink>)}</nav>
            <div className="flex items-center gap-1">
              <ThemeButton />
              {STAFF && <Link to="/admin" className="btn btn-line ml-2 hidden whitespace-nowrap lg:inline-flex"><LockKeyhole size={17} aria-hidden /><span className="sr-only xl:not-sr-only">Espace équipe</span></Link>}
              <button className="grid size-11 place-items-center rounded-[5px] hover:bg-tint lg:hidden" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'} onClick={() => setOpen(!open)}>{open ? <X aria-hidden /> : <Menu aria-hidden />}</button>
            </div>
          </div>
          {open && <nav id="menu" aria-label="Navigation principale" className="wrap flex flex-col items-start gap-1 pb-5 text-lg lg:hidden">{NAV.map(([to, t]) => <NavLink key={to} to={to} end={to === '/'} className={link}>{t}</NavLink>)}{STAFF && <Link to="/admin" className="btn btn-line mt-3"><LockKeyhole size={17} aria-hidden />Espace équipe</Link>}</nav>}
        </header>
      </div>
      <main id="contenu" className="flex-1"><Outlet /></main>
      <footer className="bg-navy text-white">
        <div className="wrap grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <img src={img.white} alt="MARSA SMART" width={760} height={289} loading="lazy" className="h-16 w-auto" />
            <p className="mt-5 max-w-[34ch] font-display text-2xl leading-tight font-semibold">De la barque au marché, la maîtrise du froid.</p>
          </div>
          <nav aria-label="Pied de page"><ul className="space-y-2.5">{[...NAV, ['/presentation', 'Mode présentation (TV)'] as const].map(([to, t]) => <li key={to}><Link to={to} className="font-semibold hover:underline">{t}</Link></li>)}{STAFF && <li><Link to="/admin" className="font-semibold hover:underline">Espace équipe</Link></li>}</ul></nav>
          <div className="space-y-2.5">
            <p>Réalisé par les étudiants du Master Logistique<br />ISIAM Agadir, Universiapolis</p>
            <p><a className="font-semibold underline underline-offset-4" href={CONTACT.site}>{CONTACT.label}</a></p>
            <p className="flex flex-col gap-2.5 pt-3"><Link className="hover:underline" to="/confidentialite">Politique de confidentialité</Link><Link className="hover:underline" to="/mentions-legales">Mentions légales</Link></p>
          </div>
        </div>
      </footer>
    </div>
  )
}

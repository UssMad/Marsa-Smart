import type { Session } from '@supabase/supabase-js'
import { Bell, Box, CalendarClock, Database, FlaskConical, Gauge, History, LogOut, Menu, Package, QrCode, Settings, Thermometer, Users as UsersIcon, X } from 'lucide-react'
import { createContext, Fragment, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { img } from '../assets'
import { useTitle } from '../components/ui'
import { Pic } from '../motion/media'
import { supabaseReady } from '../data/backend'
import { explain, LOCAL, RECOVERY, ROLES, sb, type Profile } from './client'
import { AlertsPage, Audit, Backup, Overview, QrPage, SettingsPage, Users } from './more'
import { Crates, Events, Lots, Sensors, Sessions } from './pages'
import { Done, Problem } from './ui'

const Ctx = createContext<{ profile: Profile; canWrite: boolean; isSuper: boolean }>(null!)
export const useAdmin = () => useContext(Ctx)
const IDLE_MS = 60 * 60_000

const NAV = [
  ['dashboard', 'Vue d’ensemble', Gauge, false], ['sessions', 'Sessions', FlaskConical, false], ['lots', 'Lots', Package, false], ['evenements', 'Événements', CalendarClock, false], ['alertes', 'Alertes', Bell, false],
  ['caisses', 'Caisses', Box, false], ['capteurs', 'Capteurs', Thermometer, false], ['qrcodes', 'QR codes', QrCode, false], ['utilisateurs', 'Utilisateurs', UsersIcon, true], ['parametres', 'Paramètres', Settings, true], ['audit', 'Journal d’audit', History, true], ['sauvegardes', 'Sauvegarde', Database, true],
] as const

const GROUP: Record<string, string> = { sessions: 'Suivi', caisses: 'Matériel', utilisateurs: 'Système' }

function Gate({ title, children }: { title: string; children: ReactNode }) {
  useTitle(title)
  return <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-abyss px-5 py-12"><Pic path="motion/ocean-3d-loop-poster" alt="" w={960} h={540} small={false} className="absolute inset-0 size-full object-cover opacity-60" /><div className="relative w-full rounded-[6px] shadow-2xl max-w-md bg-panel p-7 sm:p-9"><Link to="/"><img src={img.blue} alt="MARSA SMART, retour au site" width={760} height={289} className="h-14 w-auto dark:hidden" /><img src={img.white} alt="" width={760} height={289} className="hidden h-14 w-auto dark:block" /></Link><h1 className="mt-7 text-4xl">{title}</h1><div className="mt-4 space-y-4">{children}</div></div></main>
}

function Login() {
  const [email, setEmail] = useState(''), [password, setPassword] = useState('')
  const [fail, setFail] = useState(''), [done, setDone] = useState(''), [busy, setBusy] = useState(false), [forgot, setForgot] = useState(false)
  const go = useNavigate()
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setFail('')
    if (forgot) {
      await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/admin/nouveau-mot-de-passe` })
      setDone('Si ce compte existe, un email vient de partir avec un lien.')
    } else {
      const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password })
      if (error) setFail(error.status === 429 ? 'Trop d’essais. Attendez quelques minutes.' : error.status === 400 ? 'Email ou mot de passe incorrect.' : explain(error))
      else { void sb.rpc('log_action', { kind: 'login' }).then(() => {}); go('/admin/dashboard', { replace: true }) }
    }
    setBusy(false)
  }
  return (
    <Gate title={forgot ? 'Mot de passe oublié' : 'Administration'}><form onSubmit={submit} className="space-y-4"><Problem>{fail}</Problem><Done>{done}</Done>
      <label className="block"><b>Email</b><input className="field mt-1" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      {!forgot && <label className="block"><b>Mot de passe</b><input className="field mt-1" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>}
      <button className="btn btn-main w-full" disabled={busy}>{forgot ? 'Recevoir un lien' : busy ? 'Connexion' : 'Se connecter'}</button></form>
      {LOCAL ? <p className="text-sm text-soft">Base locale. Mot de passe oublié : relancez le programme avec <b>npm run local -- --nouveau-mot-de-passe</b></p> : <button className="font-semibold text-link underline underline-offset-4" onClick={() => { setForgot(!forgot); setFail(''); setDone('') }}>{forgot ? 'Revenir à la connexion' : 'Mot de passe oublié ?'}</button>}</Gate>
  )
}

function NewPassword({ email }: { email: string }) {
  const [old, setOld] = useState(''), [p, setP] = useState(''), [fail, setFail] = useState(''), [busy, setBusy] = useState(false)
  const go = useNavigate()
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setFail('')
    const stop = (m: string) => { setFail(m); setBusy(false) }
    if (!RECOVERY) {
      const { error } = await sb.auth.signInWithPassword({ email, password: old })
      if (error) return stop(error.status === 429 ? 'Trop d’essais. Attendez quelques minutes.' : error.status === 400 ? 'Le mot de passe actuel est incorrect.' : explain(error))
    }
    const { error } = await sb.auth.updateUser({ password: p, ...(!RECOVERY && { current_password: old }) })
    if (error) return stop(`Mot de passe refusé : ${error.message}`)
    const others = await sb.auth.signOut({ scope: 'others' })
    if (others.error) return stop('Mot de passe changé, mais les autres appareils sont peut-être encore connectés. Déconnectez-vous puis reconnectez-vous.')
    go('/admin/dashboard', { replace: true })
  }
  return <Gate title="Nouveau mot de passe"><form onSubmit={submit} className="space-y-4"><Problem>{fail}</Problem>{!RECOVERY && <label className="block"><b>Mot de passe actuel</b><input className="field mt-1" type="password" autoComplete="current-password" required value={old} onChange={(e) => setOld(e.target.value)} /></label>}<label className="block"><b>Nouveau mot de passe</b><input className="field mt-1" type="password" autoComplete="new-password" minLength={12} required value={p} onChange={(e) => setP(e.target.value)} /><span className="text-sm text-soft">12 caractères au minimum. Les autres appareils seront déconnectés.</span></label><button className="btn btn-main w-full" disabled={busy}>Enregistrer le mot de passe</button></form></Gate>
}

function Shell({ profile }: { profile: Profile }) {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const isSuper = profile.role === 'super_admin'
  useTitle('Administration')
  useEffect(() => setOpen(false), [pathname])
  const timer = useRef(0)
  useEffect(() => {
    const reset = () => { clearTimeout(timer.current); timer.current = window.setTimeout(() => void sb.auth.signOut(), IDLE_MS) }
    reset()
    const ev = ['pointerdown', 'keydown'] as const
    ev.forEach((e) => addEventListener(e, reset))
    return () => { clearTimeout(timer.current); ev.forEach((e) => removeEventListener(e, reset)) }
  }, [])
  const only = (el: ReactNode) => (isSuper ? el : <Navigate to="/admin/dashboard" replace />)
  return (
    <Ctx.Provider value={{ profile, isSuper, canWrite: isSuper || profile.role === 'operator' }}>
      <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
        <aside className="bg-abyss text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto">
          <div className="flex items-center justify-between px-5 py-4"><Link to="/admin/dashboard"><img src={img.white} alt="MARSA SMART, administration" width={760} height={289} className="h-11 w-auto" /></Link><button className="grid size-11 place-items-center lg:hidden" aria-expanded={open} aria-controls="admin-nav" aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'} onClick={() => setOpen(!open)}>{open ? <X aria-hidden /> : <Menu aria-hidden />}</button></div>
          <div id="admin-nav" className={`${open ? 'block' : 'hidden'} px-3 pb-5 lg:flex lg:flex-1 lg:flex-col`}>
            <nav aria-label="Administration" className="space-y-0.5">{NAV.filter((n) => isSuper || !n[3]).map(([to, t, Icon]) => <Fragment key={to}>{GROUP[to] && <p className="px-3 pt-4 pb-1 text-sm text-white/75">{GROUP[to]}</p>}<NavLink to={`/admin/${to}`} className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-[5px] px-3 font-semibold transition-colors ${isActive ? 'bg-cyan text-navy' : 'text-white/85 hover:bg-white/10'}`}><Icon size={18} aria-hidden />{t}</NavLink></Fragment>)}</nav>
            <div className="mt-6 px-3 text-sm lg:mt-auto lg:pt-6"><p className="break-all">{profile.email}</p><p className="text-white/75">{ROLES[profile.role]}</p>{LOCAL && <p className="mt-2 font-semibold text-[#ffd27a]">Base locale, visible sur cet ordinateur seulement</p>}<Link className="mt-3 block font-semibold underline underline-offset-4" to="/admin/nouveau-mot-de-passe">Changer le mot de passe</Link><button className="mt-3 inline-flex min-h-11 items-center gap-2 font-bold" onClick={() => void sb.auth.signOut()}><LogOut size={17} aria-hidden />Se déconnecter</button><Link className="block font-semibold underline underline-offset-4" to="/">Voir le site public</Link></div>
          </div>
        </aside>
        <main className="min-w-0 px-5 py-8 md:px-[clamp(2rem,3vw,4rem)]"><Routes>
          <Route path="dashboard" element={<Overview />} /><Route path="sessions" element={<Sessions />} /><Route path="lots" element={<Lots />} /><Route path="tracabilite" element={<Navigate to="/admin/evenements" replace />} /><Route path="evenements" element={<Events />} />
          <Route path="alertes" element={<AlertsPage />} /><Route path="caisses" element={<Crates />} /><Route path="capteurs" element={<Sensors />} /><Route path="qrcodes" element={<QrPage />} />
          <Route path="utilisateurs" element={only(<Users />)} /><Route path="parametres" element={only(<SettingsPage />)} /><Route path="audit" element={only(<Audit />)} /><Route path="sauvegardes" element={only(<Backup />)} />
          <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
        </Routes></main>
      </div>
    </Ctx.Provider>
  )
}

export default function AdminApp() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined)
  const [fail, setFail] = useState('')
  const { pathname } = useLocation()
  const uid = session?.user.id
  useEffect(() => {
    if (!supabaseReady) return
    void sb.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    setProfile(undefined); setFail('')
    if (uid) void sb.from('profiles').select('*').eq('id', uid).maybeSingle().then(({ data, error }) => { if (error) setFail(explain(error)); else setProfile(data as Profile | null) })
  }, [uid])

  if (!supabaseReady) return <Gate title="Administration non reliée"><p>L’espace d’administration est prêt, mais aucune base Supabase n’est encore configurée.</p><p>Suivez le guide <b>supabase/README.md</b> du projet, puis relancez le site.</p><Link className="btn btn-main" to="/">Revenir au site</Link></Gate>
  if (session === undefined) return <Gate title="Administration"><p role="status">Chargement</p></Gate>
  if (!session) return pathname === '/admin/login' ? <Login /> : <Navigate to="/admin/login" replace />
  if (pathname === '/admin/nouveau-mot-de-passe') return <NewPassword email={session.user.email ?? ''} />
  const out = <button className="btn btn-line" onClick={() => void sb.auth.signOut()}>Se déconnecter</button>
  if (fail) return <Gate title="Connexion impossible"><Problem>{fail}</Problem>{out}</Gate>
  if (profile === undefined) return <Gate title="Administration"><p role="status">Vérification de vos droits</p></Gate>
  if (!profile || !profile.active || profile.role === 'visitor') return <Gate title="Pas encore d’accès"><p>Le compte {session.user.email} existe, mais aucun rôle ne lui est attribué. Demandez-le au Super Admin.</p>{out}</Gate>
  return <Shell profile={profile} />
}

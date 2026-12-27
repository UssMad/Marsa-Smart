import { Download } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { QrCard } from '../components/QrCard'
import { StateTag } from '../components/ui'
import { ALERTS } from '../content/fr'
import { save } from '../lib/export'
import { duration, full, pct, temp } from '../lib/format'
import type { Alert } from '../lib/alerts'
import { explain, LOCAL, readAll, ROLES, sb, type Role, type Row } from './client'
import { boot } from '../data/store'
import { useAdmin } from './AdminApp'
import { useRunning } from './live'
import { Done, Head, Loading, Problem, Table, Tag, useRows } from './ui'

export function Overview() {
  const { profile, isSuper } = useAdmin()
  const { view, settings, error, feedError } = useRunning()
  const crates = useRows('crates', 'code').rows, lots = useRows('lots', 'code').rows, saved = useRows('alerts', 'started_at').rows
  const sessions = useRows('sessions', 'created_at').rows
  const running = sessions?.find((s) => s.status === 'running')
  const live = (rows: Row[] | null) => rows?.filter((r) => !r.archived).length ?? '--'
  const open = view?.alerts.filter((a) => a.end === null).length ?? 0
  const steps = settings && [
    [!!settings.channel_id, 'Renseigner le channel ThingSpeak', '/admin/parametres'],
    [!!view, 'Démarrer une session', '/admin/sessions'],
    [!!view && !!sessions?.some((s) => s.id === view.session.id && s.published), 'Publier la session en cours', '/admin/sessions'],
    [!!running && !!crates?.length && [running.crate_a, running.crate_b].every((id) => crates.find((c) => c.id === id)?.published), 'Publier ses deux caisses, sinon leurs courbes restent vides', '/admin/caisses'],
    [settings.mode === 'live', 'Passer le site en mesures réelles', '/admin/parametres'],
  ] as const
  return (
    <>
      <Head title={`Bonjour${profile.full_name ? `, ${profile.full_name}` : ''}`} text={settings ? (settings.mode === 'live' ? 'Le site public affiche les mesures réelles des sessions publiées.' : 'Le site public affiche la démonstration simulée.') : undefined} />
      <Problem>{error || feedError}</Problem>
      {steps && steps.some(([ok]) => !ok) && <section className="mb-10"><h2 className="text-2xl">À faire avant d’afficher de vraies mesures</h2><ul className="mt-3 divide-y divide-line border-y border-line">{steps.map(([ok, t, to]) => <li key={t} className="flex items-center justify-between gap-4 py-3"><span className="font-semibold">{t}</span>{ok ? <Tag tone="ok">Fait</Tag> : (isSuper || !to.includes('param')) ? <Link className="btn btn-line" to={to}>Ouvrir</Link> : <Tag tone="mute">Réservé au Super Admin</Tag>}</li>)}</ul></section>}
      <section><h2 className="text-2xl">Session en cours</h2>
        {!settings && !error ? <Loading /> : view ? <>
          <p className="mt-1 text-soft">{view.session.name}, commencée le {full(view.session.start)}</p>
          <div className="paper-edge mt-4 grid rounded-[6px] bg-panel md:grid-cols-2 md:divide-x md:divide-line">{(['A', 'B'] as const).map((c) => { const k = view.kpis[c]; return (
            <div key={c} className="p-5"><div className="flex items-baseline justify-between"><h3 className="text-lg">Caisse {c}</h3><StateTag state={k.state} /></div><p className="num mt-3 text-6xl">{temp(k.current)}</p>
              <dl className="mt-4 grid grid-cols-2 gap-3 [&_dd]:font-bold [&_dt]:text-sm [&_dt]:text-soft"><div><dt>Conformité</dt><dd>{pct(k.compliance)}</dd></div><div><dt>Données reçues</dt><dd>{pct(k.availability)}</dd></div><div><dt>Dernière mesure</dt><dd>{k.ageS === null ? 'Aucune' : `il y a ${duration(k.ageS * 1000)}`}</dd></div><div><dt>Connexion</dt><dd>{k.online ? 'En ligne' : 'Hors ligne'}</dd></div></dl></div>) })}</div>
        </> : <p className="mt-3 text-soft">Aucune session en cours, ou channel ThingSpeak non renseigné.</p>}
      </section>
      <dl className="mt-10 flex flex-wrap gap-x-12 gap-y-4 border-t border-line pt-6 [&_dd]:text-2xl [&_dd]:font-bold [&_dt]:text-soft">
        <div><dt>Caisses</dt><dd>{live(crates)}</dd></div><div><dt>Lots</dt><dd>{live(lots)}</dd></div><div><dt>Alertes ouvertes</dt><dd>{open}</dd></div><div><dt>Alertes suivies</dt><dd>{saved?.length ?? '--'}</dd></div>
      </dl>
    </>
  )
}

const A_STATUS = { active: 'Active', seen: 'Consultée', in_progress: 'En cours de traitement', resolved: 'Résolue' }
export function AlertsPage() {
  const { canWrite } = useAdmin()
  const { view, error, settings } = useRunning()
  const { rows, reload, error: e2 } = useRows('alerts', 'started_at', false)
  const [filter, setFilter] = useState('open')
  const [edit, setEdit] = useState<{ alert: Alert | null; row: Partial<Row> } | null>(null)
  const [fail, setFail] = useState('')
  if ((!rows || !settings) && !error && !e2) return <Loading />
  const key = (a: Alert) => `${view!.session.id}:${a.id}`
  const fresh = (view?.alerts ?? []).filter((a) => !rows?.some((r) => r.key === key(a)))
  const list = [...fresh.map((a) => ({ alert: a as Alert | null, row: { key: key(a), slot: a.crate, type: a.type, started_at: new Date(a.start).toISOString(), ended_at: a.end && new Date(a.end).toISOString(), extreme_c: a.value, status: 'active' } as Partial<Row> })),
    ...(rows ?? []).map((r) => { const a = view?.alerts.find((x) => key(x) === r.key) ?? null; return { alert: a, row: a ? { ...r, ended_at: a.end && new Date(a.end).toISOString(), extreme_c: a.value } : r } })]
    .filter((x) => filter === 'all' || (filter === 'open' ? x.row.status !== 'resolved' : x.row.status === 'resolved')).sort((a, b) => Date.parse(b.row.started_at) - Date.parse(a.row.started_at))
  const store = async (ev: FormEvent) => {
    ev.preventDefault()
    const r = edit!.row
    const values = { status: r.status, comment: r.comment || null, corrective_action: r.corrective_action || null, ended_at: r.ended_at || null, extreme_c: r.extreme_c ?? null }
    const { error } = await (r.id ? sb.from('alerts').update(values).eq('id', r.id) : sb.from('alerts').insert({ ...values, key: r.key, session_id: view!.session.id, slot: r.slot, type: r.type, started_at: r.started_at })).select('id').single()
    if (error) return setFail(explain(error))
    setEdit(null); setFail(''); await reload()
  }
  if (edit) { const r = edit.row; const put = (k: string, v: string) => setEdit({ ...edit, row: { ...r, [k]: v } }); return (
    <form onSubmit={store} className="max-w-2xl space-y-5"><Head title={`${ALERTS[r.type as Alert['type']]}, caisse ${r.slot}`} text={`Commencée le ${full(Date.parse(r.started_at))}`} /><Problem>{fail}</Problem>
      <label className="block"><b>État</b><select className="field mt-1" value={r.status === 'active' ? 'seen' : r.status} onChange={(e) => put('status', e.target.value)}>{Object.entries(A_STATUS).filter(([k]) => k !== 'active').map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
      <label className="block"><b>Commentaire</b><textarea className="field mt-1" rows={3} value={r.comment ?? ''} onChange={(e) => put('comment', e.target.value)} /></label>
      <label className="block"><b>Action corrective</b><textarea className="field mt-1" rows={3} value={r.corrective_action ?? ''} onChange={(e) => put('corrective_action', e.target.value)} /></label>
      <div className="flex gap-3"><button className="btn btn-main">Enregistrer</button><button type="button" className="btn btn-line" onClick={() => setEdit(null)}>Annuler</button></div></form>) }
  return (
    <>
      <Head title="Alertes" text="Calculées à partir des mesures de la session en cours. Personne n’est prévenu si cette page et le site sont fermés."><select aria-label="Filtrer" className="field w-auto" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="open">À traiter</option><option value="done">Résolues</option><option value="all">Toutes</option></select></Head>
      <Problem>{error || e2}</Problem>
      <Table head={['Alerte', 'Début', 'Durée', 'Extrême', 'Suivi', '']} empty="Aucune alerte dans cette liste.">{list.map(({ alert, row: r }) => <tr key={r.key}><td><b>{ALERTS[r.type as Alert['type']]}</b>, caisse {r.slot}{r.corrective_action && <span className="block text-soft">Action : {r.corrective_action}</span>}</td><td>{full(Date.parse(r.started_at))}</td><td>{r.ended_at ? duration(Date.parse(r.ended_at) - Date.parse(r.started_at)) : <Tag tone="bad">En cours</Tag>}</td><td>{r.extreme_c == null ? '' : temp(+r.extreme_c)}</td><td><Tag tone={r.status === 'resolved' ? 'ok' : r.status === 'active' ? 'bad' : 'warn'}>{A_STATUS[r.status as keyof typeof A_STATUS]}</Tag></td><td className="text-right">{canWrite && <button className="btn btn-line" onClick={() => setEdit({ alert, row: { ...r, status: r.status === 'active' ? 'seen' : r.status } })}>Traiter</button>}</td></tr>)}</Table>
    </>
  )
}

export function Users() {
  const { profile } = useAdmin()
  const { rows, error, reload } = useRows('profiles', 'created_at')
  const [fail, setFail] = useState(''), [done, setDone] = useState('')
  const change = async (r: Row, patch: Partial<Row>) => {
    if (r.id === profile.id && !confirm('Vous modifiez votre propre accès. Continuer ?')) return
    const { error } = await sb.from('profiles').update(patch).eq('id', r.id).select('id').single()
    setFail(error ? explain(error) : ''); setDone(error ? '' : `Accès de ${r.email} mis à jour.`); await reload()
  }
  return (
    <>
      <Head title="Utilisateurs" text={LOCAL ? 'La base locale n’a qu’un seul compte. Pour ajouter l’équipe, reliez le site à Supabase.' : 'Pour ajouter quelqu’un : Supabase, Authentication, Users, Add user. La personne apparaît ici sans accès, puis vous choisissez son rôle.'} />
      <Problem>{fail || error}</Problem><Done>{done}</Done>
      {!rows ? !error && <Loading /> : <Table head={['Compte', 'Rôle', 'Accès']} empty="Aucun compte.">{rows.map((r) => <tr key={r.id}><td><b>{r.email}</b>{r.id === profile.id && ' (vous)'}</td><td><select aria-label={`Rôle de ${r.email}`} className="field w-auto" value={r.role} onChange={(e) => change(r, { role: e.target.value as Role })}>{Object.entries(ROLES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></td><td><button className="btn btn-line" onClick={() => change(r, { active: !r.active })}>{r.active ? 'Désactiver' : 'Réactiver'}<span className="sr-only"> {r.email}</span></button></td></tr>)}</Table>}
      <dl className="mt-8 max-w-3xl space-y-2 text-soft [&_dt]:inline [&_dt]:font-bold [&_dt]:text-ink [&_dd]:inline"><div><dt>Super Admin : </dt><dd>tout, dont les seuils, les accès et le journal.</dd></div><div><dt>Opérateur : </dt><dd>caisses, sondes, sessions, lots, événements et alertes.</dd></div><div><dt>Analyste : </dt><dd>consultation seule.</dd></div></dl>
    </>
  )
}

const SETTINGS = [['channel_id', 'Numéro du channel ThingSpeak', 'text', 'Des chiffres seulement. Jamais une clé.'], ['public_url', 'Adresse publique du site', 'url', 'Commence par https://. Utilisée par tous les QR codes.'],
  ['temp_min', 'Minimum de la plage cible (°C)', 'number'], ['temp_max', 'Maximum de la plage cible (°C)', 'number'], ['temp_critical', 'Seuil critique (°C)', 'number'], ['hysteresis', 'Hystérésis (°C)', 'number', 'Baisse nécessaire sous le seuil pour clore une alerte.'],
  ['alert_delay_s', 'Délai avant alerte (s)', 'number'], ['prolonged_min', 'Excursion prolongée après (min)', 'number'], ['interval_s', 'Intervalle attendu entre mesures (s)', 'number', 'Doit correspondre au réglage de l’ESP32.'], ['offline_after_s', 'Hors ligne après (s)', 'number', 'Au moins deux intervalles.']] as const
export function SettingsPage() {
  const { rows, error, reload } = useRows('settings', 'id')
  const [v, setV] = useState<Row | null>(null)
  const [fail, setFail] = useState(''), [done, setDone] = useState('')
  useEffect(() => { if (rows) setV(rows[0]) }, [rows])
  if (!v) return error ? <Problem>{error}</Problem> : <Loading />
  const put = (k: string, x: string) => { setDone(''); setV({ ...v, [k]: x }) }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const { error } = await sb.from('settings').update({ mode: v.mode, ...Object.fromEntries(SETTINGS.map(([k]) => [k, v[k] === '' ? null : v[k]])) }).eq('id', 1).select('id').single()
    setFail(error ? explain(error) : ''); if (!error) { setDone('Réglages enregistrés. Le site public les applique au prochain chargement.'); await reload() }
  }
  return (
    <form onSubmit={submit} className="max-w-4xl"><Head title="Paramètres" text="Ces réglages sont lisibles par tous les visiteurs. N’y mettez jamais de mot de passe ni de clé." /><Problem>{fail}</Problem><Done>{done}</Done>
      <fieldset className="mb-7"><legend className="mb-2 font-bold">Ce que montre le site public</legend>{([['demo', 'La démonstration simulée'], ['live', 'Les mesures réelles des sessions publiées']] as const).map(([k, t]) => <label key={k} className="flex items-center gap-3 py-1.5"><input type="radio" name="mode" className="size-5 accent-[#0369a1]" checked={v.mode === k} onChange={() => put('mode', k)} />{t}</label>)}
        {v.mode === 'live' && !v.channel_id && <p className="font-semibold text-watch">Sans numéro de channel, le site restera en démonstration.</p>}</fieldset>
      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">{SETTINGS.map(([k, l, type, hint]) => <label key={k} className="block"><b>{l}</b><input className="field mt-1" type={type} step="any" required={type === 'number'} value={v[k] ?? ''} onChange={(e) => put(k, e.target.value)} />{hint && <span className="text-sm text-soft">{hint}</span>}</label>)}</div>
      <button className="btn btn-main mt-8">Enregistrer les réglages</button></form>
  )
}

const ACTIONS: Record<string, string> = { create: 'Création', update: 'Modification', archive: 'Archivage', publish: 'Publication', login: 'Connexion', export: 'Export', backup: 'Sauvegarde' }
const RES: Record<string, string> = { profiles: 'Compte', crates: 'Caisse', sensors: 'Sonde', sessions: 'Session', lots: 'Lot', events: 'Événement', alerts: 'Alerte', settings: 'Réglages', admin: 'Administration' }
export function Audit() {
  const { rows, error } = useRows('audit_logs', 'id', false)
  return (
    <><Head title="Journal d’audit" text="Écrit par la base à chaque changement. Personne ne peut le modifier depuis le site. Les 1000 dernières lignes sont affichées." /><Problem>{error}</Problem>
      {!rows ? !error && <Loading /> : <Table head={['Date', 'Auteur', 'Action', 'Détail']} empty="Aucune action enregistrée.">{rows.map((r) => <tr key={r.id}><td className="whitespace-nowrap">{full(Date.parse(r.at))}</td><td>{r.actor_email ?? 'Système'}</td><td>{ACTIONS[r.action] ?? r.action}, {(RES[r.resource] ?? r.resource).toLowerCase()}</td><td className="max-w-md text-sm break-words">{r.old_value ? Object.keys(r.old_value).map((k) => <span key={k} className="block"><b>{k}</b> : {String(r.old_value[k] ?? 'vide')} devient {String(r.new_value?.[k] ?? 'vide')}</span>) : (r.new_value?.code ?? r.new_value?.name ?? r.new_value?.email ?? '')}</td></tr>)}</Table>}</>
  )
}

export function QrPage() {
  const { rows: lots } = useRows('lots', 'created_at', false)
  useEffect(() => { void boot() }, [])
  const pub = lots?.filter((l) => l.published && !l.archived && l.session_id) ?? []
  return (
    <><Head title="QR codes" text="Renseignez d’abord l’adresse publique dans les paramètres. Un QR code n’ouvre jamais l’administration." />
      <div className="grid gap-10 xl:grid-cols-2"><QrCard path="/" title="Le projet" file="qr-marsa-smart" /><QrCard path="/solution#dashboard" title="Le dashboard" file="qr-dashboard" /><QrCard path="/caisse/CAISSE-A" title="Caisse A" file="qr-caisse-a" /><QrCard path="/caisse/CAISSE-B" title="Caisse B" file="qr-caisse-b" /><QrCard path="/catalogue" title="Le catalogue et le dépliant" file="qr-catalogue" />
        {pub.map((l) => <QrCard key={l.id} path={`/tracabilite/${l.code}`} title={`Lot ${l.code}`} file={`qr-${l.code}`} />)}</div></>
  )
}

const TABLES = ['crates', 'sensors', 'sessions', 'lots', 'events', 'alerts', 'settings']
export function Backup() {
  const [fail, setFail] = useState(''), [done, setDone] = useState('')
  const run = async () => {
    try {
      const data: Record<string, Row[]> = {}
      for (const t of TABLES) data[t] = await readAll(t, t === 'settings' ? 'id' : 'created_at')
      const { error } = await sb.rpc('log_action', { kind: 'backup' })
      if (error) throw error
      save(new Blob([JSON.stringify({ app: 'marsa-smart', version: 1, date: new Date().toISOString(), data }, null, 2)], { type: 'application/json' }), `marsa-smart-${new Date().toISOString().slice(0, 10)}.json`)
      const big = TABLES.filter((t) => data[t].length === 1000)
      setFail(big.length ? `Sauvegarde incomplète : plus de 1000 lignes dans ${big.join(', ')}.` : ''); setDone(big.length ? '' : 'Sauvegarde téléchargée. Rangez-la en lieu sûr : elle contient les données privées.')
    } catch (e) { setFail(explain(e as Error)) }
  }
  return <><Head title="Sauvegarde" text="Un fichier avec les caisses, sondes, sessions, lots, événements, alertes et réglages. Les mesures restent dans ThingSpeak : exportez-les en CSV depuis le dashboard. La restauration depuis ce fichier n’est pas encore disponible." /><Problem>{fail}</Problem><Done>{done}</Done><button className="btn btn-main" onClick={run}><Download size={18} aria-hidden />Télécharger la sauvegarde</button></>
}

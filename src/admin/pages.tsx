import { Play, Square } from 'lucide-react'
import { Link } from 'react-router-dom'
import { COOLING, EVENTS } from '../content/fr'
import { full } from '../lib/format'
import type { Cooling, EventType } from '../lib/types'
import { explain, sb, type Row } from './client'
import { useAdmin } from './AdminApp'
import { Resource } from './Resource'
import { Loading, Tag, useRows } from './ui'

const d = (v: string | null) => (v ? full(Date.parse(v)) : <Tag tone="mute">Non renseigné</Tag>)
const Published = ({ on }: { on: boolean }) => (on ? <Tag tone="ok">Public</Tag> : <Tag tone="mute">Privé</Tag>)
const opts = (rows: Row[], label: (r: Row) => string) => rows.filter((r) => !r.archived).map((r) => ({ value: r.id, label: label(r) }))
const PUBLISH = { key: 'published', label: 'Publier sur le site', kind: 'check' as const }
const newCode = () => `LOT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`

export const Crates = () => (
  <Resource table="crates" order="code" title="Caisses" noun="une caisse" feminine archive="archived" name={(r) => r.code}
    text="La caisse A d’une session utilise des plaques, la caisse B de la glace."
    fields={[{ key: 'code', label: 'Identifiant', required: true, upper: true, pattern: '[A-Z0-9][A-Z0-9\\-]{1,30}', hint: 'Majuscules, chiffres et tirets. Exemple : CAISSE-C' },
      { key: 'cooling', label: 'Refroidissement', kind: 'select', required: true, options: Object.entries(COOLING).map(([value, label]) => ({ value, label })) },
      { key: 'notes', label: 'Notes internes', kind: 'area' }, { ...PUBLISH, hint: 'Nécessaire pour que le site puisse lire ses sondes.' }]}
    blank={() => ({ published: false })} head={['Identifiant', 'Refroidissement', 'Visibilité', 'Notes']}
    cells={(r) => [<b>{r.code}</b>, COOLING[r.cooling as Cooling], <Published on={r.published} />, r.notes]} />
)

export function Sensors() {
  const { rows: crates } = useRows('crates', 'code')
  if (!crates) return <Loading />
  return <Resource table="sensors" order="field" title="Capteurs" noun="une sonde" feminine archive="active" name={(r) => r.name}
    text="Chaque sonde écrit dans un champ (field) du channel ThingSpeak. La correction s’ajoute à la valeur brute, qui reste conservée dans les exports."
    fields={[{ key: 'name', label: 'Nom', required: true }, { key: 'crate_id', label: 'Caisse', kind: 'select', required: true, options: opts(crates, (c) => c.code) },
      { key: 'position', label: 'Position', kind: 'select', required: true, options: [{ value: 'internal', label: 'Intérieur de la caisse' }, { value: 'fish', label: 'Niveau du poisson' }] },
      { key: 'field', label: 'Champ ThingSpeak', kind: 'select', required: true, options: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ value: String(n), label: `field${n}` })) },
      { key: 'offset_c', label: 'Correction (°C)', kind: 'number', step: '0.01', required: true, hint: 'Exemple : la sonde lit 0,4 °C dans la glace fondante, mettez -0.4.' },
      { key: 'onewire_address', label: 'Adresse 1-Wire', upper: true, pattern: '[0-9A-F]{16}', hint: '16 caractères, affichés par l’ESP32 au démarrage, sans 0x ni virgules.' }]}
    blank={() => ({ offset_c: 0 })} head={['Sonde', 'Caisse', 'Position', 'Champ', 'Correction', 'État']}
    cells={(r) => [<b>{r.name}</b>, crates.find((c) => c.id === r.crate_id)?.code, r.position === 'fish' ? 'Poisson' : 'Intérieur', `field${r.field}`, `${String(r.offset_c).replace('.', ',')} °C`, r.active ? <Tag tone="ok">Active</Tag> : <Tag tone="mute">Désactivée</Tag>]} />
}

const STATUS = { draft: <Tag tone="mute">En préparation</Tag>, running: <Tag tone="ok">En cours</Tag>, ended: <Tag tone="mute">Terminée</Tag> }
export function Sessions() {
  const { canWrite } = useAdmin()
  const { rows: crates } = useRows('crates', 'code')
  if (!crates) return <Loading />
  const code = (id: string) => crates.find((c) => c.id === id)?.code
  const move = async (r: Row, reload: () => Promise<void>, fail: (m: string) => void) => {
    const now = new Date().toISOString()
    if (r.status === 'running' && !confirm(`Terminer « ${r.name} » ? Les mesures sont conservées, mais la session ne pourra pas reprendre.`)) return
    const { error } = await sb.from('sessions').update(r.status === 'draft' ? { status: 'running', started_at: r.started_at ?? now } : { status: 'ended', ended_at: now }).eq('id', r.id).select('id').single()
    if (error) fail(explain(error)); else { fail(''); await reload() }
  }
  return <Resource table="sessions" order="created_at" ascending={false} title="Sessions" noun="une session" feminine archive="archived" name={(r) => r.name}
    text="Une session compare deux caisses. Une seule peut être en cours. Les mesures restent dans ThingSpeak, même après la fin."
    fields={[{ key: 'name', label: 'Nom', required: true },
      { key: 'started_at', label: 'Début', kind: 'date', hint: 'Laissez vide : le bouton Démarrer mettra l’heure exacte.' },
      { key: 'crate_a', label: 'Caisse A, plaques', kind: 'select', required: true, options: opts(crates.filter((c) => c.cooling === 'plates'), (c) => c.code) },
      { key: 'crate_b', label: 'Caisse B, glace', kind: 'select', required: true, options: opts(crates.filter((c) => c.cooling === 'ice'), (c) => c.code) },
      { key: 'initial_temp', label: 'Température initiale' }, { key: 'ambient_temp', label: 'Température ambiante' }, { key: 'fish_quantity', label: 'Quantité de poisson' }, { key: 'ice_quantity', label: 'Quantité de glace' },
      { key: 'plates_count', label: 'Nombre de plaques', kind: 'number', step: '1' }, { key: 'plates_mass', label: 'Masse des plaques' }, { key: 'exposure', label: 'Exposition' }, { key: 'probe_position', label: 'Position des sondes' },
      { key: 'notes', label: 'Observations internes', kind: 'area' }, { ...PUBLISH, hint: 'Le site affichera les courbes et les conditions de l’expérience.' }]}
    blank={() => ({ published: false, crate_a: crates.find((c) => c.code === 'CAISSE-A')?.id, crate_b: crates.find((c) => c.code === 'CAISSE-B')?.id })}
    head={['Session', 'Caisses', 'État', 'Début', 'Visibilité']}
    cells={(r) => [<b>{r.name}</b>, `${code(r.crate_a)} et ${code(r.crate_b)}`, STATUS[r.status as keyof typeof STATUS], d(r.started_at), <Published on={r.published} />]}
    extra={(r, reload, fail) => canWrite && !r.archived && r.status !== 'ended' && <button className="btn btn-main" onClick={() => move(r, reload, fail)}>{r.status === 'draft' ? <Play size={16} aria-hidden /> : <Square size={16} aria-hidden />}{r.status === 'draft' ? 'Démarrer' : 'Terminer'}</button>} />
}

export function Lots() {
  const { rows: crates } = useRows('crates', 'code')
  const { rows: sessions } = useRows('sessions', 'created_at', false)
  if (!crates || !sessions) return <Loading />
  return <Resource table="lots" order="created_at" ascending={false} title="Lots" noun="un lot" archive="archived" name={(r) => r.code}
    text="Un lot publié devient une fiche publique avec son QR code. Le poids, la destination et les notes restent privés."
    fields={[{ key: 'code', label: 'Numéro de lot', required: true, pattern: '[A-Za-z0-9][A-Za-z0-9\\-]{2,40}', hint: 'Généré automatiquement, modifiable. Ne le changez plus après impression du QR code.' },
      { key: 'species', label: 'Espèce' }, { key: 'origin', label: 'Origine géographique' }, { key: 'zone', label: 'Zone de pêche' }, { key: 'port', label: 'Port de débarquement' },
      { key: 'session_id', label: 'Session', kind: 'select', options: opts(sessions, (s) => s.name), hint: 'Sans session, la fiche n’apparaît pas sur le site.' },
      { key: 'caught_at', label: 'Pêche', kind: 'date' }, { key: 'boxed_at', label: 'Mise en caisse', kind: 'date' },
      { key: 'crate_id', label: 'Caisse', kind: 'select', options: opts(crates, (c) => c.code) }, { key: 'weight_kg', label: 'Poids (kg)', kind: 'number', step: '0.01' },
      { key: 'destination', label: 'Destination' }, { key: 'notes', label: 'Notes internes', kind: 'area' }, { ...PUBLISH, hint: 'Rend visibles l’espèce, l’origine, la zone, le port, les dates et la caisse.' }]}
    blank={() => ({ code: newCode(), published: false, session_id: sessions.find((s) => s.status === 'running')?.id })}
    head={['Lot', 'Espèce', 'Caisse', 'Pêche', 'Visibilité']}
    cells={(r) => [<b>{r.code}</b>, r.species ?? <Tag tone="mute">Non renseigné</Tag>, crates.find((c) => c.id === r.crate_id)?.code ?? <Tag tone="mute">Aucune</Tag>, d(r.caught_at), <Published on={r.published} />]}
    extra={(r) => r.published && !r.archived && r.session_id && <Link className="btn btn-line" to={`/tracabilite/${r.code}`} target="_blank">Fiche et QR<span className="sr-only"> {r.code}</span></Link>} />
}

export function Events() {
  const { rows: crates } = useRows('crates', 'code')
  const { rows: sessions } = useRows('sessions', 'created_at', false)
  if (!crates || !sessions) return <Loading />
  return <Resource table="events" order="happened_at" ascending={false} title="Événements" noun="un événement" name={(r) => EVENTS[r.type as EventType]}
    text="Notez chaque ouverture, chargement ou ajout de glace au moment où il a lieu. Il apparaîtra sur les courbes."
    fields={[{ key: 'type', label: 'Type', kind: 'select', required: true, options: Object.entries(EVENTS).map(([value, label]) => ({ value, label })) },
      { key: 'happened_at', label: 'Date et heure', kind: 'date', required: true }, { key: 'session_id', label: 'Session', kind: 'select', required: true, options: opts(sessions, (s) => s.name) },
      { key: 'crate_id', label: 'Caisse', kind: 'select', options: opts(crates, (c) => c.code), hint: 'Aucune : l’événement concerne les deux caisses.' },
      { key: 'comment', label: 'Commentaire', kind: 'area', hint: 'Visible par tous si l’événement est publié. N’y mettez pas de nom.' }, PUBLISH]}
    blank={() => ({ happened_at: new Date().toISOString(), published: false, session_id: sessions.find((s) => s.status === 'running')?.id })}
    head={['Événement', 'Date et heure', 'Session', 'Caisse', 'Visibilité']}
    cells={(r) => [<><b>{EVENTS[r.type as EventType]}</b>{r.comment && <span className="block text-soft">{r.comment}</span>}</>, d(r.happened_at), sessions.find((s) => s.id === r.session_id)?.name, crates.find((c) => c.id === r.crate_id)?.code ?? 'Les deux', <Published on={r.published} />]} />
}

import type { CrateId, EventType, LogEvent, Lot, Session, Settings } from '../lib/types'
import type { FieldMap } from './thingspeak'

export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL ?? '').trim().replace(/\/$/, '')
export const SUPABASE_KEY = (import.meta.env.VITE_SUPABASE_KEY ?? '').trim()
export const supabaseReady = !__STANDALONE__ && !!SUPABASE_URL && !!SUPABASE_KEY

export interface LiveConf { channel: string; probes: 2 | 4; map: FieldMap; sessions: Session[]; lots: Lot[]; events: LogEvent[] }
export interface Site { settings: Settings; publicUrl: string | null; live: LiveConf | null }

export interface SettingsRow { mode: 'demo' | 'live'; channel_id: string | null; public_url: string | null; temp_min: number; temp_max: number; temp_critical: number; interval_s: number; offline_after_s: number; alert_delay_s: number; hysteresis: number; prolonged_min: number }
export interface SessionRow { id: string; name: string; status: 'draft' | 'running' | 'ended'; crate_a: string; crate_b: string; started_at: string | null; ended_at: string | null; initial_temp: string | null; ambient_temp: string | null; fish_quantity: string | null; ice_quantity: string | null; plates_count: number | null; plates_mass: string | null; exposure: string | null; probe_position: string | null }
export interface SensorRow { crate_id: string; position: 'internal' | 'fish'; field: number; offset_c: number; active: boolean }
export interface LotRow { id: string; code: string; species: string | null; origin: string | null; zone: string | null; port: string | null; caught_at: string | null; boxed_at: string | null; crate_id: string | null; session_id: string | null }
export interface EventRow { id: string; session_id: string; crate_id: string | null; type: EventType; happened_at: string; comment: string | null }

const ms = (v: string | null) => (v ? Date.parse(v) : null)

export const toSettings = (r: SettingsRow): Settings => ({
  min: +r.temp_min, max: +r.temp_max, critical: +r.temp_critical, expectedIntervalS: r.interval_s, offlineAfterS: r.offline_after_s,
  alertDelayS: r.alert_delay_s, hysteresis: +r.hysteresis, prolongedMin: r.prolonged_min,
})

export function toSession(r: SessionRow): Session {
  const o = (v: string | null) => v ?? undefined
  const plates = [r.plates_count !== null && `${r.plates_count} plaques`, r.plates_mass].filter(Boolean).join(', ')
  return {
    id: r.id, name: r.name, start: Date.parse(r.started_at!), end: ms(r.ended_at), simulated: false,
    conditions: { initial: o(r.initial_temp), ambient: o(r.ambient_temp), fish: o(r.fish_quantity), ice: o(r.ice_quantity), plates: plates || undefined, exposure: o(r.exposure), probes: o(r.probe_position) },
  }
}

/** La sonde d'une caisse devient « A » ou « B » selon la place de cette caisse dans la session. */
export function fieldMap(session: Pick<SessionRow, 'crate_a' | 'crate_b'>, sensors: SensorRow[]): FieldMap {
  const map: FieldMap = {}
  for (const s of sensors) {
    const crate: CrateId | null = s.crate_id === session.crate_a ? 'A' : s.crate_id === session.crate_b ? 'B' : null
    if (crate && s.active) map[`field${s.field}`] = { crate, probe: s.position, offset: +s.offset_c || undefined }
  }
  return map
}

export function buildLive(settings: SettingsRow, sessions: SessionRow[], sensors: SensorRow[], lots: LotRow[], events: EventRow[]): LiveConf | null {
  if (settings.mode !== 'live' || !settings.channel_id) return null
  const started = sessions.filter((s) => s.started_at && Date.parse(s.started_at) < Date.now())
    .sort((a, b) => Number(b.status === 'running') - Number(a.status === 'running') || Date.parse(b.started_at!) - Date.parse(a.started_at!))
  const current = started[0]
  if (!current) return null
  // Une seule correspondance champs/sondes : on ne mélange pas des sessions faites avec d'autres caisses.
  const same = started.filter((s) => s.crate_a === current.crate_a && s.crate_b === current.crate_b).slice(0, 5)
  const slot = (id: string | null): CrateId | null => (id === current.crate_a ? 'A' : id === current.crate_b ? 'B' : null)
  const map = fieldMap(current, sensors)
  return {
    channel: settings.channel_id, map, sessions: same.map(toSession),
    probes: Object.values(map).some((m) => m.probe === 'fish') ? 4 : 2,
    lots: lots.flatMap((l) => {
      const crate = slot(l.crate_id)
      return crate && same.some((s) => s.id === l.session_id) ? [{ id: l.code, crate, sessionId: l.session_id!, species: l.species, origin: l.origin, zone: l.zone, port: l.port, caughtAt: ms(l.caught_at), boxedAt: ms(l.boxed_at), simulated: false }] : []
    }),
    events: events.flatMap((e) => {
      const crate = slot(e.crate_id)
      return e.crate_id && !crate ? [] : [{ id: e.id, t: Date.parse(e.happened_at), type: e.type, crates: crate ? [crate] : (['A', 'B'] as CrateId[]), sessionId: e.session_id, comment: e.comment ?? undefined }]
    }).sort((a, b) => a.t - b.t),
  }
}

const CACHE = 'marsa-site'
export function cachedSite(): Site | null { try { return JSON.parse(localStorage.getItem(CACHE) ?? 'null') } catch { return null } }

/** Lecture publique : toujours en visiteur anonyme, même si un administrateur est connecté. */
export async function loadSite(signal?: AbortSignal): Promise<Site> {
  const get = async <T,>(path: string): Promise<T[]> => {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers: { apikey: SUPABASE_KEY }, signal: signal ?? AbortSignal.timeout(10_000) })
    if (!res.ok) throw new Error(`Base de données HTTP ${res.status}`)
    return res.json()
  }
  const [settings, sessions, sensors, lots, events] = await Promise.all([
    get<SettingsRow>('settings?select=*'),
    get<SessionRow>('sessions?select=id,name,status,crate_a,crate_b,started_at,ended_at,initial_temp,ambient_temp,fish_quantity,ice_quantity,plates_count,plates_mass,exposure,probe_position'),
    get<SensorRow>('sensors?select=crate_id,position,field,offset_c,active'),
    get<LotRow>('lots?select=id,code,species,origin,zone,port,caught_at,boxed_at,crate_id,session_id'),
    get<EventRow>('events?select=id,session_id,crate_id,type,happened_at,comment'),
  ])
  if (!settings[0]) throw new Error('Réglages introuvables')
  const site: Site = { settings: toSettings(settings[0]), publicUrl: settings[0].public_url?.replace(/\/$/, '') ?? null, live: buildLive(settings[0], sessions, sensors, lots, events) }
  try { localStorage.setItem(CACHE, JSON.stringify(site)) } catch { /* quota plein */ }
  return site
}

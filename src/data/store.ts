import { useSyncExternalStore } from 'react'
import { DEFAULT_SETTINGS, type Crate, type CrateId, type LogEvent, type Lot, type Reading, type Session, type Settings } from '../lib/types'
import { cachedSite, loadSite, supabaseReady, type LiveConf, type Site } from './backend'
import { createDemo, HISTORY_H, type DemoWorld } from './demo'
import { FIELD_MAPS, fetchHistory, fetchLatest, parseFeeds } from './thingspeak'

export const CRATES: Record<CrateId, Crate> = {
  A: { id: 'A', code: 'CAISSE-A', cooling: 'plates' },
  B: { id: 'B', code: 'CAISSE-B', cooling: 'ice' },
}
const ENV_CHANNEL: string = (import.meta.env.VITE_THINGSPEAK_CHANNEL_ID ?? '').trim()
const ENV_PROBES: 2 | 4 = import.meta.env.VITE_PROBES === '4' ? 4 : 2
const REFRESH_S = 20

export interface State {
  mode: 'demo' | 'live'
  /** Une session réelle est configurée et peut être affichée. */
  liveReady: boolean
  publicUrl: string | null
  settings: Settings
  probes: 2 | 4
  /** Horloge des données : heure réelle en direct, heure simulée en démonstration. */
  now: number
  readings: Record<string, Reading[]>
  events: LogEvent[]
  sessions: Session[]
  lots: Lot[]
  running: boolean
  speed: number
  demoOffline: boolean
  sync: { last: number | null; error: string | null; busy: boolean; next: number }
}

let world: DemoWorld
let state: State
const listeners = new Set<() => void>()
const set = (patch: Partial<State>) => { state = { ...state, ...patch }; listeners.forEach((l) => l()) }

const demoSlice = () => ({
  readings: { 'SIM-02': world.sim.readings, 'SIM-01': world.archive.readings },
  events: [...world.sim.events, ...world.archive.events],
  sessions: world.sessions, lots: world.lots,
  demoOffline: world.sim.offlineUntil > state.now,
})

function startDemo(probes: 2 | 4) {
  const now = Date.now()
  world = createDemo(now, probes)
  state = { ...state, mode: 'demo', probes, now, running: true, speed: 1, sync: { last: now, error: null, busy: false, next: REFRESH_S } }
  set(demoSlice())
}

let conf: LiveConf | null = null
let abort: AbortController | null = null
let polls = 0
const cacheKey = () => `marsa-live-${conf?.channel}`

function envConf(): LiveConf | null {
  if (!ENV_CHANNEL) return null
  const start = Date.parse(import.meta.env.VITE_SESSION_START ?? '')
  const now = Date.now()
  return {
    channel: ENV_CHANNEL, probes: ENV_PROBES, map: FIELD_MAPS[ENV_PROBES], lots: [], events: [],
    sessions: [{ id: 'DIRECT', name: 'Session réelle', start: Number.isFinite(start) && start < now ? start : now - 24 * 3_600_000, end: null, simulated: false, conditions: {} }],
  }
}

function startLive(c: LiveConf) {
  conf = c
  let cached: Record<string, Reading[]> = {}
  let last: number | null = null
  try {
    const saved = JSON.parse(localStorage.getItem(cacheKey()) ?? 'null')
    if (saved) { cached = saved.readings; last = saved.last }
  } catch { /* stockage indisponible : on repart sans cache */ }
  set({
    mode: 'live', now: Date.now(), running: true, speed: 1, demoOffline: false,
    probes: c.probes, events: c.events, lots: c.lots, sessions: c.sessions,
    readings: Object.fromEntries(c.sessions.map((s) => [s.id, cached[s.id] ?? []])),
    sync: { last, error: null, busy: false, next: REFRESH_S },
  })
  void refresh(true)
}

export async function refresh(history = false) {
  if (state.mode === 'demo') { set({ sync: { ...state.sync, last: state.now, next: REFRESH_S } }); return }
  if (state.sync.busy || !conf) return
  abort = new AbortController()
  const { signal } = abort
  const mine = conf
  const timeout = setTimeout(() => abort?.abort(), 20_000)
  set({ sync: { ...state.sync, busy: true } })
  try {
    // Chaque minute, on relit aussi ce que l'équipe a publié (lots, événements, seuils).
    if (supabaseReady && ++polls % 3 === 0) {
      const site = await loadSite(signal)
      if (signal.aborted) return
      set({ settings: site.settings, publicUrl: site.publicUrl })
      if (!site.live) { set({ liveReady: false }); startDemo(ENV_PROBES); return }
      const same = JSON.stringify([site.live.channel, site.live.map, site.live.sessions.map((s) => [s.id, s.start, s.end])]) === JSON.stringify([mine.channel, mine.map, mine.sessions.map((s) => [s.id, s.start, s.end])])
      if (!same) { set({ sync: { ...state.sync, busy: false } }); startLive(site.live); return }
      set({ lots: site.live.lots, events: site.live.events, sessions: site.live.sessions })
    }
    const readings = { ...state.readings }
    for (const s of mine.sessions) {
      const known = readings[s.id] ?? []
      if (s.end !== null && !(history && !known.some((r) => r.t > s.end! - 600_000))) continue
      const lastT = known[known.length - 1]?.t ?? s.start
      // 100 lignes couvrent environ 33 minutes : après une coupure plus longue, on relit l'historique.
      const feeds = history || Date.now() - lastT > 25 * 60_000
        ? await fetchHistory(mine.channel, s.start, s.end ?? Date.now(), signal)
        : await fetchLatest(mine.channel, signal)
      const key = (r: Reading) => `${r.crate}${r.probe}${r.t}`
      const have = new Set(known.map(key))
      const fresh = parseFeeds(feeds, mine.map).readings.filter((r) => r.t >= s.start && (s.end === null || r.t <= s.end) && !have.has(key(r)))
      if (fresh.length) readings[s.id] = known.concat(fresh).sort((a, b) => a.t - b.t)
    }
    if (signal.aborted || state.mode !== 'live' || conf !== mine) return
    const last = Date.now()
    set({ readings, sync: { last, error: null, busy: false, next: REFRESH_S } })
    try { localStorage.setItem(cacheKey(), JSON.stringify({ last, readings: Object.fromEntries(Object.entries(readings).map(([k, r]) => [k, r.slice(-4000)])) })) } catch { /* quota plein */ }
  } catch (e) {
    if (state.mode === 'live' && conf === mine) set({ sync: { ...state.sync, busy: false, next: REFRESH_S, error: e instanceof Error ? e.message : 'Erreur réseau' } })
  } finally { clearTimeout(timeout) }
}

function tick() {
  if (state.mode === 'live') {
    const next = state.sync.next - 1
    set({ now: Date.now(), sync: { ...state.sync, next: Math.max(0, next) } })
    if (next <= 0 && !state.sync.busy) void refresh()
    return
  }
  if (!state.running) return
  const now = state.now + state.speed * 1000
  const before = world.sim.readings.length
  world.sim.advance(now)
  state = { ...state, now }
  const next = state.sync.next <= 1 ? REFRESH_S : state.sync.next - 1
  const grew = world.sim.readings.length !== before
  // 24 h simulées suffisent à la démonstration ; au-delà, on s'arrête plutôt que de remplir la mémoire.
  const full = now - world.sim.start > 24 * 3_600_000
  set({ ...(grew ? demoSlice() : { demoOffline: world.sim.offlineUntil > now }), running: !full, sync: { ...state.sync, last: grew ? now : state.sync.last, next } })
}

export const demo = {
  setRunning: (running: boolean) => set({ running }),
  setSpeed: (speed: number) => set({ speed, running: true }),
  reset: () => startDemo(state.probes),
  setProbes: (p: 2 | 4) => startDemo(p),
  excursion: () => { world.sim.bump('A', 3.2); world.sim.log('opening', ['A'], state.now, 'Ouverture prolongée, simulée.'); set(demoSlice()) },
  offline: () => { world.sim.offlineUntil = state.now + 5 * 60_000; set(demoSlice()) },
  online: () => { world.sim.offlineUntil = 0; set(demoSlice()) },
  plates: () => { world.sim.addCold('A', 1); world.sim.log('plates', ['A'], state.now, 'Changement de plaques, simulé.'); set(demoSlice()) },
}
export const switchMode = (m: 'demo' | 'live') => { abort?.abort(); if (m === 'live' && conf) startLive(conf); else startDemo(ENV_PROBES) }
export { HISTORY_H }

state = {
  mode: 'demo', liveReady: false, publicUrl: null, settings: DEFAULT_SETTINGS, probes: ENV_PROBES, now: Date.now(), readings: {}, events: [], sessions: [], lots: [],
  running: true, speed: 1, demoOffline: false, sync: { last: null, error: null, busy: false, next: REFRESH_S },
}
conf = envConf()
if (conf) state.liveReady = true
switchMode(conf ? 'live' : 'demo')
if (supabaseReady) void boot()

/** Relit la configuration publiée : au démarrage, puis après un changement dans l’administration. */
export async function boot() {
  let site: Site
  try { site = await loadSite() } catch {
    // Base injoignable : on reprend la dernière configuration connue, sans basculer en silence vers la simulation.
    const saved = cachedSite()
    if (!saved) return
    site = saved
  }
  set({ settings: site.settings, publicUrl: site.publicUrl, liveReady: !!site.live })
  if (site.live) startLive(site.live)
}
setInterval(tick, 1000)

export const useData = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, () => state)

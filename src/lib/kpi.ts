import type { Lot, Point, Probe, Reading, Settings, ThermalState } from './types'

/** Codes d'erreur du DS18B20 : -127 (sonde absente) et 85 (valeur de démarrage). */
export function isValidTemp(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v !== -127 && v !== 85 && v >= -40 && v <= 60
}

/** Mesures valides d'une sonde, triées, sans doublon d'horodatage. */
export function series(readings: Reading[], probe: Probe, from = -Infinity, to = Infinity): Point[] {
  const byTime = new Map<number, number>()
  for (const r of readings) {
    if (r.probe !== probe || r.t < from || r.t > to || !Number.isFinite(r.t) || !isValidTemp(r.value)) continue
    if (!byTime.has(r.t)) byTime.set(r.t, r.value)
  }
  return [...byTime].map(([t, v]) => ({ t, v })).sort((a, b) => a.t - b.t)
}

export const inRange = (v: number, s: Settings) => v >= s.min && v <= s.max

export function thermalState(v: number | null, ageS: number | null, s: Settings): ThermalState {
  if (v === null || ageS === null || ageS > s.offlineAfterS) return 'stale'
  if (v < s.min) return 'low'
  if (v <= s.max) return 'ok'
  return v <= s.critical ? 'watch' : 'critical'
}

export interface Excursion { start: number; end: number | null; peak: number; outMs: number }

/**
 * Un épisode va de la première mesure hors plage à la première mesure revenue dans la plage.
 * Une interruption ne ferme pas l'épisode : aucun retour dans la plage n'a été observé.
 * outMs ne compte que le temps réellement couvert par des mesures.
 */
export function excursions(p: Point[], s: Settings): Excursion[] {
  const out: Excursion[] = []
  let cur: Excursion | null = null
  const maxGap = s.offlineAfterS * 1000
  for (let i = 0; i < p.length; i++) {
    const { t, v } = p[i]
    if (inRange(v, s)) {
      if (cur) { cur.end = t; cur = null }
      continue
    }
    if (!cur) { cur = { start: t, end: null, peak: v, outMs: 0 }; out.push(cur) }
    const dist = (x: number) => (x > s.max ? x - s.max : s.min - x)
    if (dist(v) > dist(cur.peak)) cur.peak = v
    const dt = i + 1 < p.length ? p[i + 1].t - t : 0
    if (dt <= maxGap) cur.outMs += dt
  }
  return out
}

/** Vitesse en °C/h, par régression linéaire sur la dernière heure. Exige 10 minutes de mesures. */
export function warmingRate(p: Point[], windowMs = 3_600_000): number | null {
  if (!p.length) return null
  const last = p[p.length - 1].t
  const w = p.filter((x) => x.t >= last - windowMs)
  if (w.length < 3 || last - w[0].t < 600_000) return null
  const h = w.map((x) => (x.t - last) / 3_600_000)
  const mt = h.reduce((a, b) => a + b, 0) / h.length
  const mv = w.reduce((a, b) => a + b.v, 0) / w.length
  let num = 0, den = 0
  w.forEach((x, i) => { num += (h[i] - mt) * (x.v - mv); den += (h[i] - mt) ** 2 })
  return den ? num / den : null
}

/** Écart entre deux séries, à la dernière paire de mesures distantes d'au plus un délai hors ligne. */
export function latestGap(a: Point[], b: Point[], s: Settings): number | null {
  let i = a.length - 1, j = b.length - 1
  while (i >= 0 && j >= 0) {
    const d = a[i].t - b[j].t
    if (Math.abs(d) <= s.expectedIntervalS * 1000) return a[i].v - b[j].v
    if (d > 0) i--
    else j--
  }
  return null
}

export interface CrateKpis {
  current: number | null
  fish: number | null
  min: number | null
  max: number | null
  mean: number | null
  probeGap: number | null
  compliance: number | null
  monitoredMs: number | null
  coveredMs: number
  outMs: number | null
  excursions: Excursion[] | null
  state: ThermalState
  online: boolean
  lastT: number | null
  ageS: number | null
  rate: number | null
  /** value : durée avant la première sortie ; atLeast : aucune sortie observée. */
  autonomy: { ms: number; atLeast: boolean } | null
  firstExcursionMs: number | null
  availability: number | null
  interruptions: number | null
  trend: number | null
}

export interface KpiInput { readings: Reading[]; from: number; to: number; now: number; settings: Settings; ended?: boolean }

export function computeKpis({ readings, from, to, now, settings: s, ended = false }: KpiInput): CrateKpis {
  const p = series(readings, 'internal', from, to)
  const f = series(readings, 'fish', from, to)
  const maxGap = s.offlineAfterS * 1000
  const first = p[0], last = p[p.length - 1]
  const ageS = last ? Math.max(0, (now - last.t) / 1000) : null
  const online = !ended && ageS !== null && ageS <= s.offlineAfterS

  let covered = 0, okMs = 0, area = 0, gaps = 0
  for (let i = 0; i + 1 < p.length; i++) {
    const dt = p[i + 1].t - p[i].t
    if (dt > maxGap) { gaps++; continue }
    covered += dt
    area += ((p[i].v + p[i + 1].v) / 2) * dt
    if (inRange(p[i].v, s)) okMs += dt
  }
  if (p.length && !ended && !online) gaps++

  const ex = p.length ? excursions(p, s) : null
  const vals = p.map((x) => x.v)
  const startsInRange = !!first && inRange(first.v, s)
  const firstOut = ex?.[0]?.start
  const expected = Math.floor((to - from) / (s.expectedIntervalS * 1000)) + 1
  const tenMinAgo = last ? p.findLast((x) => x.t <= last.t - 600_000) : undefined

  return {
    current: last?.v ?? null,
    fish: f[f.length - 1]?.v ?? null,
    min: p.length ? Math.min(...vals) : null,
    max: p.length ? Math.max(...vals) : null,
    mean: covered ? area / covered : p.length ? vals.reduce((a, b) => a + b, 0) / p.length : null,
    probeGap: ((g) => (g === null ? null : Math.abs(g)))(latestGap(p, f, s)),
    compliance: covered ? (okMs / covered) * 100 : null,
    monitoredMs: p.length > 1 ? last.t - first.t : null,
    coveredMs: covered,
    outMs: covered ? covered - okMs : null,
    excursions: ex,
    state: ended && last ? thermalState(last.v, 0, s) : thermalState(last?.v ?? null, ageS, s),
    online,
    lastT: last?.t ?? null,
    ageS,
    rate: warmingRate(p),
    autonomy: !startsInRange || p.length < 2 ? null
      : firstOut !== undefined ? { ms: firstOut - first.t, atLeast: false }
      : { ms: last.t - first.t, atLeast: true },
    firstExcursionMs: firstOut !== undefined ? firstOut - first.t : null,
    availability: p.length && to > from ? Math.min(100, (p.length / expected) * 100) : null,
    interruptions: p.length ? gaps : null,
    trend: last && tenMinAgo && last.t - tenMinAgo.t < 900_000 ? last.v - tenMinAgo.v : null,
  }
}

export const LOT_FIELDS = ['species', 'origin', 'zone', 'port', 'caughtAt', 'boxedAt', 'id', 'crate'] as const

/** Le temps écoulé est calculé, il n'entre donc pas dans les champs à renseigner. */
export function completeness(lot: Lot | undefined): number | null {
  if (!lot) return null
  return (LOT_FIELDS.filter((k) => lot[k] !== null && lot[k] !== '').length / LOT_FIELDS.length) * 100
}

export interface HourBucket { t: number; compliance: number | null; outMin: number | null; availability: number; rate: number | null }

/** Agrégats par tranche d'une heure pour les graphiques d'analyse. */
export function hourly(readings: Reading[], from: number, to: number, s: Settings): HourBucket[] {
  const out: HourBucket[] = []
  const all = series(readings, 'internal', from, to)
  for (let t = from; t < to; t += 3_600_000) {
    const end = Math.min(t + 3_600_000, to)
    if (end - t < 120_000) break
    const p = all.filter((x) => x.t >= t && x.t < end)
    let cov = 0, ok = 0
    for (let i = 0; i + 1 < p.length; i++) {
      const dt = p[i + 1].t - p[i].t
      if (dt > s.offlineAfterS * 1000) continue
      cov += dt
      if (inRange(p[i].v, s)) ok += dt
    }
    out.push({
      t, compliance: cov ? (ok / cov) * 100 : null, outMin: cov ? (cov - ok) / 60_000 : null,
      availability: Math.min(100, (p.length / ((end - t) / (s.expectedIntervalS * 1000))) * 100),
      rate: warmingRate(p),
    })
  }
  return out
}

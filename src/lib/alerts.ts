import { series } from './kpi'
import type { CrateId, Reading, Settings } from './types'

export type AlertType = 'watch' | 'critical' | 'low' | 'prolonged' | 'offline'
export interface Alert { id: string; type: AlertType; crate: CrateId; start: number; end: number | null; value: number | null; priority: 1 | 2 | 3 }

const PRIORITY: Record<AlertType, 1 | 2 | 3> = { critical: 1, prolonged: 1, low: 2, offline: 2, watch: 3 }

/** Alertes en cours à montrer : la vigilance est masquée quand le seuil critique est déjà dépassé. */
export const headline = (alerts: Alert[]) =>
  alerts.filter((a) => a.end === null && !(a.type === 'watch' && alerts.some((b) => b.crate === a.crate && b.type === 'critical' && b.end === null)))

/**
 * Recalcule toutes les alertes depuis l'historique : même entrée, mêmes alertes, donc pas de doublon.
 * Temporisation : le dépassement doit durer alertDelayS. Hystérésis : la valeur doit repasser
 * le seuil d'au moins `hysteresis` pour clore l'alerte.
 */
export function detectAlerts(readings: Reading[], crate: CrateId, s: Settings, now: number, ended = false): Alert[] {
  const p = series(readings, 'internal')
  const alerts: Alert[] = []
  const push = (type: AlertType, start: number, value: number | null): Alert => {
    const a: Alert = { id: `${crate}-${type}-${start}`, type, crate, start, end: null, value, priority: PRIORITY[type] }
    alerts.push(a)
    return a
  }

  const rules: { type: AlertType; on: (v: number) => boolean; off: (v: number) => boolean; delay: number }[] = [
    { type: 'watch', on: (v) => v > s.max, off: (v) => v <= s.max - s.hysteresis, delay: s.alertDelayS },
    { type: 'critical', on: (v) => v > s.critical, off: (v) => v <= s.critical - s.hysteresis, delay: s.alertDelayS },
    { type: 'low', on: (v) => v < s.min, off: (v) => v >= s.min + s.hysteresis, delay: s.alertDelayS },
    { type: 'prolonged', on: (v) => v > s.max || v < s.min, off: (v) => v <= s.max - s.hysteresis && v >= s.min, delay: s.prolongedMin * 60 },
  ]
  for (const r of rules) {
    let since: number | null = null
    let open: Alert | null = null
    for (const { t, v } of p) {
      if (open) {
        if (r.type === 'low' ? v < open.value! : v > open.value!) open.value = v
        if (r.off(v)) { open.end = t; open = null; since = null }
      } else if (r.on(v)) {
        since ??= t
        if (t - since >= r.delay * 1000) open = push(r.type, t, v)
      } else since = null
    }
  }

  const gap = s.offlineAfterS * 1000
  for (let i = 0; i + 1 < p.length; i++) {
    if (p[i + 1].t - p[i].t > gap) push('offline', p[i].t + gap, null).end = p[i + 1].t
  }
  const last = p[p.length - 1]
  if (last && !ended && now - last.t > gap) push('offline', last.t + gap, null)

  return alerts.sort((a, b) => b.start - a.start)
}

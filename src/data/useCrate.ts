import { useMemo } from 'react'
import { detectAlerts } from '../lib/alerts'
import { computeKpis, latestGap, series } from '../lib/kpi'
import type { CrateId } from '../lib/types'
import { useData } from './store'

/** Indicateurs des deux caisses pour une session et une période. */
export function useCrates(sessionId?: string, range?: { from: number; to: number }) {
  const d = useData()
  const session = d.sessions.find((s) => s.id === sessionId) ?? d.sessions[0]
  const all = d.readings[session.id] ?? []
  const ended = session.end !== null
  const to = range?.to ?? session.end ?? d.now
  const from = range?.from ?? session.start
  const split = useMemo(() => ({ A: all.filter((r) => r.crate === 'A'), B: all.filter((r) => r.crate === 'B') }), [all])
  const view = useMemo(() => {
    const one = (c: CrateId) => computeKpis({ readings: split[c], from, to, now: d.now, settings: d.settings, ended })
    const kpis = { A: one('A'), B: one('B') }
    return { kpis, gap: latestGap(series(split.A, 'internal', from, to), series(split.B, 'internal', from, to), d.settings) }
  }, [split, from, to, d.now, d.settings, ended])
  const alerts = useMemo(
    () => (['A', 'B'] as const).flatMap((c) => detectAlerts(split[c], c, d.settings, session.end ?? d.now, ended)).sort((a, b) => b.start - a.start),
    [split, d.settings, d.now, ended, session.end],
  )
  return { session, ended, from, to, split, ...view, alerts }
}

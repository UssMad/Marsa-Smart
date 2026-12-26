import { useEffect, useMemo, useState } from 'react'
import { buildLive, toSettings, type EventRow, type LotRow, type SensorRow, type SessionRow, type SettingsRow } from '../data/backend'
import { fetchHistory, parseFeeds } from '../data/thingspeak'
import { detectAlerts } from '../lib/alerts'
import { computeKpis } from '../lib/kpi'
import { DEFAULT_SETTINGS, type CrateId, type Reading } from '../lib/types'
import { explain, readAll } from './client'

/** Session en cours, publiée ou non, calculée avec les droits de l'administrateur. */
export function useRunning() {
  const [data, setData] = useState<{ conf: NonNullable<ReturnType<typeof buildLive>> | null; settings: SettingsRow; readings: Reading[]; at: number; feedError: string } | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let stop = false
    const load = async () => {
      try {
        const [st, se, sn] = await Promise.all([readAll('settings', 'id'), readAll('sessions', 'created_at'), readAll('sensors', 'field')])
        const settings = st[0] as unknown as SettingsRow
        const running = (se as unknown as SessionRow[]).filter((s) => s.status === 'running')
        const conf = buildLive({ ...settings, mode: 'live' }, running, sn as unknown as SensorRow[], [] as LotRow[], [] as EventRow[])
        let readings: Reading[] = [], feedError = ''
        if (conf) try { readings = parseFeeds(await fetchHistory(conf.channel, conf.sessions[0].start, Date.now(), AbortSignal.timeout(20_000)), conf.map).readings } catch { feedError = 'ThingSpeak ne répond pas. Vérifiez que le channel est public et que son numéro est correct.' }
        if (!stop) { setData({ conf, settings, readings, at: Date.now(), feedError }); setError('') }
      } catch (e) { if (!stop) setError(explain(e as Error)) }
    }
    void load()
    const id = setInterval(load, 60_000)
    return () => { stop = true; clearInterval(id) }
  }, [])
  const view = useMemo(() => {
    const session = data?.conf?.sessions[0]
    if (!data || !session) return null
    const settings = data.settings ? toSettings(data.settings) : DEFAULT_SETTINGS
    const of = (c: CrateId) => data.readings.filter((r) => r.crate === c)
    const kpi = (c: CrateId) => computeKpis({ readings: of(c), from: session.start, to: data.at, now: data.at, settings })
    return { session, kpis: { A: kpi('A'), B: kpi('B') }, alerts: (['A', 'B'] as const).flatMap((c) => detectAlerts(of(c), c, settings, data.at)).sort((a, b) => b.start - a.start) }
  }, [data])
  return { ...data, error, view }
}

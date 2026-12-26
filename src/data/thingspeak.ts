import { isValidTemp } from '../lib/kpi'
import type { CrateId, Probe, Reading } from '../lib/types'

export type FieldMap = Record<string, { crate: CrateId; probe: Probe; offset?: number }>

export const FIELD_MAPS: Record<2 | 4, FieldMap> = {
  2: { field1: { crate: 'A', probe: 'internal' }, field2: { crate: 'B', probe: 'internal' } },
  4: {
    field1: { crate: 'A', probe: 'internal' }, field2: { crate: 'B', probe: 'internal' },
    field3: { crate: 'A', probe: 'fish' }, field4: { crate: 'B', probe: 'fish' },
  },
}

interface Feed { created_at?: string; entry_id?: number; [field: string]: unknown }

/** Valide, dédoublonne et trie les lignes reçues. Une valeur vide ou en erreur est ignorée, jamais mise à zéro. */
export function parseFeeds(feeds: Feed[], map: FieldMap, now = Date.now()): { readings: Reading[]; rejected: number } {
  const seen = new Set<string>()
  const readings: Reading[] = []
  let rejected = 0
  for (const f of feeds) {
    const t = Date.parse(f.created_at ?? '')
    for (const [field, { crate, probe, offset }] of Object.entries(map)) {
      const raw = f[field]
      if (raw === null || raw === undefined || raw === '') continue
      const value = Number(raw)
      if (!Number.isFinite(t) || t > now + 300_000 || !isValidTemp(value)) { rejected++; continue }
      const key = `${crate}${probe}${t}`
      if (seen.has(key)) continue
      seen.add(key)
      readings.push(offset ? { t, value: value + offset, raw: value, crate, probe, source: 'thingspeak' } : { t, value, crate, probe, source: 'thingspeak' })
    }
  }
  return { readings: readings.sort((a, b) => a.t - b.t), rejected }
}

const BASE = 'https://api.thingspeak.com/channels'
const iso = (t: number) => new Date(t).toISOString().slice(0, 19) + 'Z'

async function get(channel: string, query: string, signal?: AbortSignal): Promise<Feed[]> {
  const res = await fetch(`${BASE}/${encodeURIComponent(channel)}/feeds.json?${query}`, { signal })
  if (!res.ok) throw new Error(`ThingSpeak HTTP ${res.status}`)
  const body = await res.json()
  if (!Array.isArray(body?.feeds)) throw new Error('ThingSpeak: réponse inattendue')
  return body.feeds
}

export const fetchLatest = (channel: string, signal?: AbortSignal) => get(channel, 'results=100', signal)

/** ThingSpeak plafonne à 8000 lignes par requête : on remonte le temps jusqu'au début de la session. */
export async function fetchHistory(channel: string, start: number, end: number, signal?: AbortSignal): Promise<Feed[]> {
  const all: Feed[] = []
  let until = end
  for (let page = 0; page < 12; page++) {
    const feeds = await get(channel, `start=${iso(start)}&end=${iso(until)}&results=8000`, signal)
    all.unshift(...feeds)
    const oldest = Date.parse(feeds[0]?.created_at ?? '')
    if (feeds.length < 8000 || !Number.isFinite(oldest) || oldest <= start) break
    until = oldest - 1000
  }
  return all
}

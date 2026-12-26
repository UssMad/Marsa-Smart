import { buildLive, type SensorRow, type SessionRow } from '../src/data/backend'
import { describe, expect, it } from 'vitest'
import { completeness, computeKpis, excursions, hourly, latestGap, series, thermalState } from '../src/lib/kpi'
import { detectAlerts } from '../src/lib/alerts'
import { FIELD_MAPS, parseFeeds } from '../src/data/thingspeak'
import { createDemo } from '../src/data/demo'
import { DEFAULT_SETTINGS as S, type Reading } from '../src/lib/types'

const T0 = Date.UTC(2027, 1, 1, 8)
const mk = (pts: [sec: number, v: number][], probe: Reading['probe'] = 'internal'): Reading[] =>
  pts.map(([s, value]) => ({ t: T0 + s * 1000, value, probe, crate: 'A', source: 'thingspeak' }))
const every20 = (vals: number[]) => mk(vals.map((v, i) => [i * 20, v]))
const run = (r: Reading[], endS: number, nowS = endS) =>
  computeKpis({ readings: r, from: T0, to: T0 + endS * 1000, now: T0 + nowS * 1000, settings: S })

describe('KPI', () => {
  it('session entièrement conforme', () => {
    const k = run(every20([1, 1, 1, 1]), 60)
    expect(k).toMatchObject({ compliance: 100, outMs: 0, min: 1, max: 1, mean: 1, monitoredMs: 60_000, state: 'ok', online: true, availability: 100, interruptions: 0, firstExcursionMs: null })
    expect(k.excursions).toHaveLength(0)
    expect(k.autonomy).toEqual({ ms: 60_000, atLeast: true })
  })
  it('une excursion continue compte une seule fois', () => {
    const k = run(every20([1, 3, 5, 3, 1, 1]), 100)
    expect(k.excursions).toHaveLength(1)
    expect(k.excursions![0]).toMatchObject({ peak: 5, outMs: 60_000 })
    expect(k.outMs).toBe(60_000)
    expect(k.compliance).toBeCloseTo(40)
    expect(k.autonomy).toEqual({ ms: 20_000, atLeast: false })
    expect(k.firstExcursionMs).toBe(20_000)
  })
  it('plusieurs excursions, dont une sous le minimum', () => {
    expect(excursions(series(every20([1, 3, 1, -1, 1]), 'internal'), S)).toHaveLength(2)
  })
  it("une interruption n'est ni conforme ni comptée comme couverte", () => {
    const k = run(mk([[0, 1], [20, 1], [620, 1], [640, 1]]), 640)
    expect(k.monitoredMs).toBe(640_000)
    expect(k.coveredMs).toBe(40_000)
    expect(k.interruptions).toBe(1)
    expect(k.compliance).toBe(100)
    expect(k.availability).toBeCloseTo((4 / 33) * 100)
  })
  it('session sans mesure : tout est indisponible, rien à zéro', () => {
    const k = run([], 600)
    for (const key of ['current', 'min', 'max', 'mean', 'compliance', 'outMs', 'excursions', 'monitoredMs', 'availability', 'interruptions', 'autonomy', 'ageS'] as const)
      expect(k[key], key).toBeNull()
    expect(k.state).toBe('stale')
    expect(k.online).toBe(false)
  })
  it('une seule mesure : valeur connue, taux impossible', () => {
    const k = run(every20([1.5]), 10)
    expect(k).toMatchObject({ current: 1.5, mean: 1.5, compliance: null, monitoredMs: null, autonomy: null })
  })
  it('moyenne pondérée par le temps', () => {
    // 10 s à une moyenne de 1, puis 80 s à une moyenne de 3
    expect(run(mk([[0, 1], [10, 1], [10.001, 3], [90, 3]]), 90).mean).toBeCloseTo((10 * 1 + 80 * 3) / 90, 2)
  })
  it('codes erreur, doublons et désordre', () => {
    expect(series(mk([[40, 2], [0, 1], [20, -127], [30, 85], [0, 9], [50, NaN]]), 'internal').map((p) => p.v)).toEqual([1, 2])
  })
  it('écart entre sondes absent avec une seule sonde', () => {
    expect(run(every20([1, 1]), 20).probeGap).toBeNull()
    expect(run([...every20([1, 1]), ...mk([[0, 1.5], [20, 1.75]], 'fish')], 20).probeGap).toBe(0.75)
  })
  it("l'écart entre caisses garde son signe et refuse des instants éloignés", () => {
    expect(latestGap([{ t: 0, v: 1 }], [{ t: 5000, v: 4 }], S)).toBe(-3)
    expect(latestGap([{ t: 0, v: 1 }], [{ t: 500_000, v: 4 }], S)).toBeNull()
  })
  it('vitesse de réchauffement', () => {
    const r = mk(Array.from({ length: 91 }, (_, i) => [i * 20, 1 + (i * 20) / 3600]))
    expect(run(r, 1800).rate).toBeCloseTo(1, 5)
    expect(run(every20([1, 2]), 20).rate).toBeNull()
  })
  it('seuils', () => {
    expect([-0.1, 0, 2, 2.1, 4, 4.1].map((v) => thermalState(v, 1, S))).toEqual(['low', 'ok', 'ok', 'watch', 'watch', 'critical'])
    expect(thermalState(1, 91, S)).toBe('stale')
  })
  it('hors ligne : dernière valeur gardée mais signalée', () => {
    const k = run(every20([1, 1]), 600, 600)
    expect(k).toMatchObject({ current: 1, online: false, state: 'stale', interruptions: 1 })
  })
  it('tranches horaires', () => {
    const h = hourly(every20(Array(361).fill(1)), T0, T0 + 7_200_000, S)
    expect(h.map((x) => x.compliance)).toEqual([100, 100])
  })
  it('complétude', () => {
    const { lots } = createDemo(T0, 2)
    expect(completeness(lots[0])).toBe(100)
    expect(completeness(lots[2])).toBe(87.5)
    expect(completeness(undefined)).toBeNull()
  })
})

describe('alertes', () => {
  it('temporisation : un pic isolé ne déclenche rien', () => {
    expect(detectAlerts(every20([1, 3, 1, 1]), 'A', S, T0 + 60_000)).toHaveLength(0)
  })
  it("hystérésis : osciller autour du seuil ne crée qu'une alerte", () => {
    const a = detectAlerts(every20([1, 2.2, 2.2, 2.2, 2.2, 1.9, 2.2, 1.9, 2.2, 1.6]), 'A', S, T0 + 180_000)
    expect(a.filter((x) => x.type === 'watch')).toHaveLength(1)
    expect(a[0].end).toBe(T0 + 180_000)
  })
  it('perte de connexion en cours', () => {
    expect(detectAlerts(every20([1, 1]), 'A', S, T0 + 600_000)[0]).toMatchObject({ type: 'offline', end: null })
  })
})

describe('ThingSpeak', () => {
  const at = (s: number) => new Date(T0 + s * 1000).toISOString()
  it('vide, erreur, doublon, date invalide, date future', () => {
    const { readings, rejected } = parseFeeds([
      { created_at: at(20), field1: '1.5', field2: null }, { created_at: at(0), field1: '1.0', field2: '-127' },
      { created_at: at(20), field1: '1.5' }, { created_at: 'nope', field1: '2' }, { created_at: at(9999), field1: '2' }, { created_at: at(40), field1: '' },
    ], FIELD_MAPS[2], T0 + 60_000)
    expect(readings.map((r) => r.value)).toEqual([1, 1.5])
    expect(rejected).toBe(3)
  })
  it('deux ou quatre sondes', () => {
    const f = [{ created_at: at(0), field1: '1', field2: '2', field3: '1.2', field4: '2.2' }]
    expect(parseFeeds(f, FIELD_MAPS[2], T0).readings).toHaveLength(2)
    expect(parseFeeds(f, FIELD_MAPS[4], T0).readings.filter((r) => r.probe === 'fish')).toHaveLength(2)
  })
})

describe('scénario de démonstration', () => {
  const d = createDemo(T0, 4)
  const k = (c: 'A' | 'B') => computeKpis({ readings: d.sim.readings.filter((r) => r.crate === c), from: d.sim.start, to: T0, now: T0, settings: S })
  it('A reste dans la plage, B en sort plusieurs fois', () => {
    expect(k('A').compliance).toBe(100)
    expect(k('B').excursions!.length).toBeGreaterThanOrEqual(1)
    expect(k('B').current!).toBeGreaterThan(4)
    expect(k('A').interruptions).toBe(1)
    console.log('B', k('B').excursions!.map((e) => [((e.start - d.sim.start) / 3.6e6).toFixed(2), e.peak]), k('B').current, 'A', k('A').max, k('A').current)
  })
  it('tout est marqué simulé', () => expect(d.sim.readings.every((r) => r.source === 'demo')).toBe(true))
})

describe('configuration publiée', () => {
  const settings = { mode: 'live', channel_id: '123', public_url: null, temp_min: 0, temp_max: 2, temp_critical: 4, interval_s: 20, offline_after_s: 90, alert_delay_s: 60, hysteresis: 0.3, prolonged_min: 30 } as const
  const ses = (o: object) => ({ id: 's1', name: 'S', status: 'running', crate_a: 'a', crate_b: 'b', started_at: '2026-01-01T00:00:00Z', ended_at: null, initial_temp: null, ambient_temp: null, fish_quantity: null, ice_quantity: null, plates_count: null, plates_mass: null, exposure: null, probe_position: null, ...o }) as SessionRow
  const sens = [{ crate_id: 'b', position: 'internal', field: 3, offset_c: -0.4, active: true }, { crate_id: 'a', position: 'internal', field: 1, offset_c: 0, active: true }, { crate_id: 'z', position: 'internal', field: 5, offset_c: 0, active: true }] as SensorRow[]
  it('associe chaque champ à la bonne caisse et garde la valeur brute', () => {
    const live = buildLive(settings, [ses({})], sens, [], [])!
    expect(Object.keys(live.map).sort()).toEqual(['field1', 'field3'])
    const r = parseFeeds([{ created_at: '2026-01-01T01:00:00Z', field1: '1.00', field3: '2.00', field5: '9' }] as never, live.map).readings
    expect(r.find((x) => x.crate === 'B')).toMatchObject({ value: 1.6, raw: 2 })
    expect(r.find((x) => x.crate === 'A')!.raw).toBeUndefined()
  })
  it('n’affiche rien de réel sans channel, sans session ou en mode démo', () => {
    expect(buildLive({ ...settings, channel_id: null }, [ses({})], sens, [], [])).toBeNull()
    expect(buildLive(settings, [], sens, [], [])).toBeNull()
    expect(buildLive({ ...settings, mode: 'demo' }, [ses({})], sens, [], [])).toBeNull()
  })
  it('montre d’abord la session en cours et ignore celles d’autres caisses', () => {
    const live = buildLive(settings, [ses({ id: 'old', status: 'ended', started_at: '2026-02-01T00:00:00Z', ended_at: '2026-02-02T00:00:00Z' }), ses({ id: 'autre', status: 'ended', crate_a: 'z', ended_at: '2026-01-02T00:00:00Z' }), ses({ id: 'now' })], sens, [], [])!
    expect(live.sessions.map((s) => s.id)).toEqual(['now', 'old'])
  })
})

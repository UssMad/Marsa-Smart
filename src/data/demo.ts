import type { CrateId, EventType, LogEvent, Lot, Reading, Session } from '../lib/types'

const H = 3_600_000
const STEP = 20_000

/** Bruit reproductible : le même scénario redonne les mêmes mesures. */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

interface CrateSim { temp: number; fish: number; cold: number; lifeH: number; span: number; noise: number }

/**
 * Modèle volontairement simple : une réserve de froid (1 → 0) s'épuise, la température
 * tend vers un équilibre qui monte à mesure que la réserve baisse. Scénario inventé, pas un résultat.
 */
export class DemoSim {
  readings: Reading[] = []
  events: LogEvent[] = []
  t: number
  offlineUntil = 0
  private rand = rng(2027)
  private crates: Record<CrateId, CrateSim> = {
    A: { temp: 0.7, fish: 0.9, cold: 1, lifeH: 16, span: 7, noise: 0 },
    B: { temp: 0.8, fish: 1, cold: 1, lifeH: 6.5, span: 10, noise: 0 },
  }

  constructor(readonly start: number, private sessionId: string, private probes: 2 | 4) { this.t = start }

  log(type: EventType, crates: CrateId[], t = this.t, comment?: string) {
    this.events.push({ id: `${this.sessionId}-${this.events.length + 1}`, t, type, crates, sessionId: this.sessionId, comment })
    this.events.sort((a, b) => a.t - b.t)
  }

  addCold(crate: CrateId, amount: number) { this.crates[crate].cold = Math.min(1, this.crates[crate].cold + amount) }
  bump(crate: CrateId, deg: number) { this.crates[crate].temp += deg; this.crates[crate].fish += deg * 0.4 }

  advance(to: number, script: (offset: number, sim: DemoSim) => void = () => {}) {
    const fresh: Reading[] = []
    while (this.t + STEP <= to) {
      this.t += STEP
      script(this.t - this.start, this)
      for (const crate of ['A', 'B'] as const) {
        const c = this.crates[crate]
        c.cold = Math.max(0, c.cold - STEP / (c.lifeH * H))
        const target = 0.7 + (1 - c.cold) ** 2 * c.span
        c.temp += (target - c.temp) * (STEP / (20 * 60_000))
        c.fish += (c.temp + 0.25 - c.fish) * (STEP / (35 * 60_000))
        c.noise = c.noise * 0.9 + (this.rand() - 0.5) * 0.06
        if (this.t < this.offlineUntil) continue
        const r = (v: number) => Math.round((v + c.noise) * 16) / 16 // pas de 0,0625 °C, celui du DS18B20
        fresh.push({ t: this.t, value: r(c.temp), crate, probe: 'internal', source: 'demo' })
        if (this.probes === 4) fresh.push({ t: this.t, value: r(c.fish), crate, probe: 'fish', source: 'demo' })
      }
    }
    if (fresh.length) this.readings = this.readings.concat(fresh)
  }
}

const at = (offset: number, hours: number) => Math.abs(offset - Math.round((hours * H) / STEP) * STEP) < 1

function mainScript(offset: number, sim: DemoSim) {
  if (at(offset, 1.25)) sim.log('loading', ['A', 'B'])
  if (at(offset, 1.4)) { sim.log('departure', ['A', 'B']) }
  if (at(offset, 2)) { sim.offlineUntil = sim.t + 7 * 60_000 }
  if (at(offset, 3.3)) { sim.log('ice', ['B'], undefined, 'Appoint de glace dans la caisse témoin.'); sim.addCold('B', 0.2) }
  if (at(offset, 4)) { sim.log('opening', ['A', 'B']); sim.bump('A', 0.35); sim.bump('B', 0.6) }
  if (at(offset, 5)) sim.log('arrival', ['A', 'B'])
  if (at(offset, 5.2)) sim.log('unloading', ['A', 'B'])
}

function archiveScript(offset: number, sim: DemoSim) {
  if (at(offset, 0.8)) sim.log('departure', ['A', 'B'])
  if (at(offset, 3)) sim.log('arrival', ['A', 'B'])
  if (at(offset, 3.5)) sim.log('check', ['A', 'B'])
}

export const HISTORY_H = 6

export interface DemoWorld { sim: DemoSim; archive: DemoSim; sessions: Session[]; lots: Lot[] }

export function createDemo(now: number, probes: 2 | 4): DemoWorld {
  const start = Math.floor(now / STEP) * STEP - HISTORY_H * H
  const sim = new DemoSim(start, 'SIM-02', probes)
  sim.log('capture', ['A', 'B'], start - 2.5 * H)
  sim.log('landing', ['A', 'B'], start - 0.5 * H)
  sim.log('boxing', ['A', 'B'], start)
  sim.advance(now, mainScript)

  const oldStart = start - 30 * H
  const archive = new DemoSim(oldStart, 'SIM-01', probes)
  archive.log('capture', ['A', 'B'], oldStart - 3 * H)
  archive.log('landing', ['A', 'B'], oldStart - 0.7 * H)
  archive.log('boxing', ['A', 'B'], oldStart)
  archive.advance(oldStart + 4 * H, archiveScript)
  archive.log('end', ['A', 'B'], oldStart + 4 * H)

  const conditions = { initial: '0,7 °C (A) et 0,8 °C (B)', ambient: 'Non simulée', probes: 'Au centre de chaque caisse', exposure: 'Identique pour les deux caisses' }
  const sessions: Session[] = [
    { id: 'SIM-02', name: 'Session simulée 2 (en cours)', start, end: null, simulated: true, conditions },
    { id: 'SIM-01', name: 'Session simulée 1 (terminée)', start: oldStart, end: oldStart + 4 * H, simulated: true, conditions },
  ]
  const lot = (id: string, crate: CrateId, sessionId: string, s: number, zone: string | null): Lot => ({
    id, crate, sessionId, species: 'Sardine (Sardina pilchardus)', origin: 'Maroc, Atlantique', zone,
    port: 'Agadir', caughtAt: s - (sessionId === 'SIM-02' ? 2.5 : 3) * H, boxedAt: s, simulated: true,
  })
  return {
    sim, archive, sessions,
    lots: [
      lot('DEMO-2027-003', 'A', 'SIM-02', start, 'Baie d’Agadir'),
      lot('DEMO-2027-004', 'B', 'SIM-02', start, 'Baie d’Agadir'),
      lot('DEMO-2027-001', 'A', 'SIM-01', oldStart, null),
      lot('DEMO-2027-002', 'B', 'SIM-01', oldStart, null),
    ],
  }
}

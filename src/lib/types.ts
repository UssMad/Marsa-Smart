export type CrateId = 'A' | 'B'
export type Probe = 'internal' | 'fish'
export type Source = 'demo' | 'thingspeak'

export interface Reading { t: number; value: number; probe: Probe; crate: CrateId; source: Source; /** Valeur brute de la sonde, si une correction a été appliquée. */ raw?: number }
export interface Point { t: number; v: number }

export interface Settings {
  min: number
  max: number
  critical: number
  expectedIntervalS: number
  /** Au-delà de ce silence, la caisse est hors ligne et l'intervalle n'est plus compté. */
  offlineAfterS: number
  alertDelayS: number
  hysteresis: number
  prolongedMin: number
}

export const DEFAULT_SETTINGS: Settings = {
  min: 0, max: 2, critical: 4,
  expectedIntervalS: 20, offlineAfterS: 90, alertDelayS: 60, hysteresis: 0.3, prolongedMin: 30,
}

export type Cooling = 'plates' | 'ice'
export interface Crate { id: CrateId; code: string; cooling: Cooling }

export interface Lot {
  id: string
  crate: CrateId
  sessionId: string
  species: string | null
  origin: string | null
  zone: string | null
  port: string | null
  caughtAt: number | null
  boxedAt: number | null
  simulated: boolean
}

export type EventType =
  | 'capture' | 'landing' | 'boxing' | 'loading' | 'unloading' | 'departure' | 'arrival'
  | 'ice' | 'plates' | 'opening' | 'handover' | 'check' | 'note' | 'incident' | 'end'

export interface LogEvent { id: string; t: number; type: EventType; crates: CrateId[]; sessionId: string; comment?: string }

export interface Session {
  id: string
  name: string
  start: number
  end: number | null
  simulated: boolean
  conditions: { ambient?: string; initial?: string; probes?: string; exposure?: string; fish?: string; ice?: string; plates?: string }
}

export type ThermalState = 'ok' | 'watch' | 'critical' | 'low' | 'stale'

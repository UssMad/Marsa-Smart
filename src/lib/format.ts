import type { CrateId } from './types'

const nf = (d: number, sign = false) => new Intl.NumberFormat('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d, signDisplay: sign ? 'exceptZero' : 'auto' })
const TZ = 'Africa/Casablanca'
const time = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: TZ })
const timeS = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: TZ })
const date = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: TZ })

export const NA = 'Non disponible'
export const temp = (v: number | null, sign = false) => (v === null ? NA : `${nf(1, sign).format(v)} °C`)
export const bare = (v: number | null, sign = false) => (v === null ? '--' : nf(1, sign).format(v))
export const pct = (v: number | null) => (v === null ? NA : `${nf(v >= 99.95 || v === 0 ? 0 : 1).format(v)} %`)
export const plain = (v: number, d = 0, sign = false) => nf(d, sign).format(v)
export const clock = (t: number | null) => (t === null ? NA : time.format(t))
export const clockS = (t: number | null) => (t === null ? NA : timeS.format(t))
export const full = (t: number | null) => (t === null ? 'Non renseigné' : date.format(t))
export const crateName = (c: CrateId) => `Caisse ${c}`

export function duration(ms: number | null): string {
  if (ms === null) return NA
  const s = Math.round(ms / 1000)
  if (s < 60) return `${s} s`
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  if (h >= 48) return `${Math.floor(h / 24)} j ${h % 24} h`
  return `${h} h ${String(m % 60).padStart(2, '0')}`
}

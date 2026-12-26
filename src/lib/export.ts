import type { Reading } from './types'

export function save(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

export const toCsv = (rows: Reading[]) =>
  '\uFEFF' + ['horodatage_utc;caisse;sonde;temperature_c;brute_c;source', ...[...rows].sort((a, b) => a.t - b.t).map((r) =>
    [new Date(r.t).toISOString(), r.crate, r.probe === 'internal' ? 'interne' : 'poisson', String(r.value).replace('.', ','), String(r.raw ?? r.value).replace('.', ','), r.source === 'demo' ? 'SIMULATION' : 'ThingSpeak'].join(';'))].join('\r\n')

export const downloadCsv = (name: string, rows: Reading[]) => save(new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' }), `${name}.csv`)

export function downloadChart(box: HTMLElement, name: string, bg: string) {
  const svg = box.querySelector('svg')
  if (!svg) return
  const { width, height } = svg.getBoundingClientRect()
  const copy = svg.cloneNode(true) as SVGSVGElement
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  copy.style.fontFamily = 'sans-serif'
  const image = new Image()
  image.onload = () => {
    const cv = document.createElement('canvas')
    cv.width = width * 2
    cv.height = height * 2 + 60
    const x = cv.getContext('2d')!
    x.fillStyle = bg
    x.fillRect(0, 0, cv.width, cv.height)
    x.drawImage(image, 0, 0, width * 2, height * 2)
    x.fillStyle = bg === '#ffffff' ? '#082f49' : '#ffffff'
    x.font = 'bold 24px sans-serif'
    x.fillText(name.includes('SIM') ? 'MARSA SMART, mesures simulées. A : trait plein, B : tirets.' : 'MARSA SMART. A : trait plein, B : tirets.', 24, cv.height - 22)
    cv.toBlob((b) => b && save(b, `${name}.png`))
  }
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy))
}

export const downloadText = (text: string, type: string, name: string) => save(new Blob([text], { type }), name)
export function downloadDataUrl(url: string, name: string) { const a = document.createElement('a'); a.href = url; a.download = name; a.click() }

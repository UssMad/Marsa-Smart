import { Download } from 'lucide-react'
import QRCode from 'qrcode'
import { useEffect, useState } from 'react'
import { useData } from '../data/store'
import { downloadDataUrl, downloadText } from '../lib/export'

const CONFIGURED = (import.meta.env.VITE_PUBLIC_URL ?? '').replace(/\/$/, '')
const makeUrl = (path: string, saved: string | null) => {
  const base = saved || CONFIGURED || (location.origin === 'null' || location.protocol === 'file:' ? location.href.split('#')[0] : location.origin)
  return __STANDALONE__ ? `${base}#${path}` : base + path
}
export const usePublicUrl = (path: string) => makeUrl(path, useData().publicUrl)
const LOCAL_SITE = !CONFIGURED && /^(localhost|127\.|192\.168\.|10\.|$)/.test(location.hostname)
const opts = { margin: 2, errorCorrectionLevel: 'M', color: { dark: '#082f49', light: '#ffffff' } } as const

export function QrCode({ path, className = '' }: { path: string; className?: string }) {
  const url = usePublicUrl(path)
  const [svg, setSvg] = useState('')
  useEffect(() => { void QRCode.toString(url, { ...opts, type: 'svg' }).then(setSvg) }, [url])
  return <div role="img" aria-label={`QR code vers ${url}`} className={`bg-white [&>svg]:block [&>svg]:size-full ${className}`} dangerouslySetInnerHTML={{ __html: svg }} />
}

export function QrCard({ path, title, file }: { path: string; title: string; file: string }) {
  const url = usePublicUrl(path)
  const temporary = LOCAL_SITE && /^http:/.test(url)
  const png = async () => downloadDataUrl(await QRCode.toDataURL(url, { ...opts, width: 1200 }), `${file}.png`)
  const svg = async () => downloadText(await QRCode.toString(url, { ...opts, type: 'svg' }), 'image/svg+xml', `${file}.svg`)
  return (
    <div className="qr flex flex-wrap items-center gap-5">
      <QrCode path={path} className="size-36 shrink-0" />
      <div className="min-w-0 flex-1 basis-52">
        <h3>{title}</h3>
        <p className="mt-1 text-sm break-all text-soft">{url}</p>
        {temporary && <p className="mt-1 text-sm font-semibold text-watch">Adresse locale : à ne pas imprimer avant la mise en ligne.</p>}
        <div className="mt-3 flex gap-2">
          <button className="btn btn-line" onClick={png}><Download size={16} aria-hidden />PNG</button>
          <button className="btn btn-line" onClick={svg}><Download size={16} aria-hidden />SVG</button>
        </div>
      </div>
    </div>
  )
}

import { Pause, Play, RotateCcw } from 'lucide-react'
import { demo, useData } from '../data/store'
import { clockS } from '../lib/format'

export function DemoControls() {
  const d = useData()
  if (d.mode !== 'demo') return null
  return (
    <details className="border-2 border-dashed border-[#e0a93b] px-5 py-4" open>
      <summary className="font-bold">Piloter la démonstration <span className="font-normal text-soft">(heure simulée {clockS(d.now)})</span></summary>
      <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-4">
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-main" onClick={() => demo.setRunning(!d.running)}>{d.running ? <Pause size={17} aria-hidden /> : <Play size={17} aria-hidden />}{d.running ? 'Mettre en pause' : 'Reprendre'}</button>
          <button className="btn btn-line" onClick={demo.reset}><RotateCcw size={17} aria-hidden />Recommencer</button>
        </div>
        <fieldset><legend className="mb-1 text-sm font-semibold">Vitesse</legend>
          <div className="flex gap-1">{[1, 30, 120].map((s) => <button key={s} aria-pressed={d.speed === s} className={`btn ${d.speed === s ? 'btn-main' : 'btn-line'}`} onClick={() => demo.setSpeed(s)}>×{s}</button>)}</div>
        </fieldset>
        <fieldset><legend className="mb-1 text-sm font-semibold">Sondes (relance le scénario)</legend>
          <div className="flex gap-1">{([2, 4] as const).map((p) => <button key={p} aria-pressed={d.probes === p} className={`btn ${d.probes === p ? 'btn-main' : 'btn-line'}`} onClick={() => d.probes !== p && demo.setProbes(p)}>{p} sondes</button>)}</div>
        </fieldset>
        <fieldset><legend className="mb-1 text-sm font-semibold">Provoquer un événement</legend>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-line" onClick={demo.excursion}>Ouvrir la caisse A</button>
            <button className="btn btn-line" onClick={d.demoOffline ? demo.online : demo.offline}>{d.demoOffline ? 'Rétablir la connexion' : 'Couper la connexion'}</button>
            <button className="btn btn-line" onClick={demo.plates}>Changer les plaques</button>
          </div>
        </fieldset>
      </div>
    </details>
  )
}

import { Box, ExternalLink } from 'lucide-react'
import { useState } from 'react'
import { img } from '../assets'

const SRC = '/maquette/index.html'

/** Maquette 3D chargée à la demande : elle pèse lourd et capture le doigt sur mobile. */
export function Maquette() {
  const [open, setOpen] = useState(false)
  if (__STANDALONE__) return null
  return (
    <div className="mb-14">
      {open
        ? <iframe src={SRC} title="Maquette 3D interactive de la chaîne, de la barque à l’assiette" allowFullScreen className="h-[36rem] w-full border-0 bg-[#eef0f2] lg:h-[44rem]" />
        : <button onClick={() => setOpen(true)} className="group relative block w-full text-left">
            <img src={img.maquette} alt="" width={1400} height={862} loading="lazy" className="max-h-[36rem] w-full object-cover" />
            <span className="btn btn-main absolute bottom-4 left-4 group-hover:bg-[#4fd0ea] md:bottom-6 md:left-6"><Box size={18} aria-hidden />Explorer la maquette 3D</span>
          </button>}
      <p className="mt-3 flex flex-wrap justify-between gap-x-6 gap-y-1"><span>Tournez la maquette, cliquez sur un acteur, ou lancez la démo pour suivre le poisson.</span><a href={SRC} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold underline underline-offset-4">Ouvrir en grand<ExternalLink size={16} aria-hidden /></a></p>
    </div>
  )
}

import { FileText } from 'lucide-react'
import { Catalogue, Leaflet } from '../components/Booklet'
import { QrCard } from '../components/QrCard'
import { PageHead, Section, useTitle } from '../components/ui'

const Pdf = ({ href, children }: { href: string; children: string }) => <a className="btn btn-line" href={href} target="_blank" rel="noreferrer"><FileText size={18} aria-hidden />{children}</a>

export default function CataloguePage() {
  useTitle('À feuilleter')
  return (
    <>
      <PageHead compact title="Prenez-le en main" image="journey/02-debarquement"><p>Le catalogue et le dépliant du stand, à feuilleter ici. Au fil des pages, des boutons mènent à la partie du site dont elles parlent.</p></PageHead>
      <Section id="catalogue" title="Le catalogue" className="overflow-x-clip pt-6! md:pt-8!"><Catalogue /></Section>
      <Section id="depliant" title="Le dépliant" intro="Trois volets, comme sur papier. Touchez-le pour l’ouvrir." className="overflow-x-clip bg-tint"><Leaflet /></Section>
      <Section id="emporter" title="Emportez-les">
        <div className="grid items-start gap-10 lg:grid-cols-2">
          <QrCard path="/catalogue" title="À feuilleter sur votre téléphone" file="qr-catalogue" />
          <div><h3 className="text-2xl">À imprimer ou à envoyer</h3><div className="mt-4 flex flex-wrap gap-3"><Pdf href="/docs/catalogue-marsa-smart.pdf">Catalogue (PDF, 0,8 Mo)</Pdf><Pdf href="/docs/flyer-marsa-smart.pdf">Dépliant (PDF, 0,8 Mo)</Pdf></div></div>
        </div>
      </Section>
    </>
  )
}

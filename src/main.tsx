import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-ext-600.css'
import '@fontsource/barlow-condensed/latin-ext-700.css'
import './index.css'
import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Home } from './pages/Home'
import { Infos } from './pages/Infos'
import { Legal, NotFound, Privacy } from './pages/Legal'

const trace = () => import('./pages/Trace')
const Trace = lazy(() => trace().then((m) => ({ default: m.Trace })))
const LotPage = lazy(() => trace().then((m) => ({ default: m.LotPage })))
const CratePage = lazy(() => trace().then((m) => ({ default: m.CratePage })))
const Solution = lazy(() => import('./pages/Solution'))
const Temperatures = lazy(() => import('./pages/Temperatures'))
const Admin = __STANDALONE__ ? null : lazy(() => import('./admin/AdminApp'))
const Catalogue = __STANDALONE__ ? null : lazy(() => import('./pages/Catalogue'))
const Presentation = lazy(() => import('./pages/Presentation'))

// Adresses courtes imprimées sur les QR codes : #caisse1, #caisse2, #dashboard.
const SHORT: Record<string, string> = { '#caisse1': '/caisse/CAISSE-A', '#caisse2': '/caisse/CAISSE-B', '#dashboard': '/solution#dashboard' }
function expandShortLink() {
  const target = SHORT[location.hash.toLowerCase()]
  if (!target) return
  if (__STANDALONE__) location.replace('#' + target)
  else if (location.pathname === '/') history.replaceState(null, '', target)
}
expandShortLink()
window.addEventListener('hashchange', () => { if (SHORT[location.hash.toLowerCase()] && (__STANDALONE__ || location.pathname === '/')) { expandShortLink(); if (!__STANDALONE__) location.reload() } })

// Les autres pages se préparent quand le navigateur est libre : la navigation reste immédiate.
if (!__STANDALONE__) (window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 2500)))(() => { void trace(); void import('./pages/Solution'); void import('./pages/Temperatures') })

const Router = __STANDALONE__ ? HashRouter : BrowserRouter
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Router>
      <Suspense fallback={<p className="p-10 text-center font-semibold" role="status">Chargement</p>}>
        <Routes>
          {Admin && <Route path="admin/*" element={<Admin />} />}
          <Route path="presentation" element={<Presentation />} />
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="solution" element={<Solution />} />
            <Route path="temperatures" element={<Temperatures />} />
            <Route path="tracabilite" element={<Trace />} />
            <Route path="tracabilite/:lotId" element={<LotPage />} />
            <Route path="caisse/:crateId" element={<CratePage />} />
            {Catalogue && <Route path="catalogue" element={<Catalogue />} />}
            <Route path="infos" element={<Infos />} />
            <Route path="confidentialite" element={<Privacy />} />
            <Route path="mentions-legales" element={<Legal />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </Router>
  </StrictMode>,
)

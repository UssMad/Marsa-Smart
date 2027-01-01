import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { isSecretKey } from './src/lib/key.ts'

// `--mode standalone` produit un seul index.html pour la démonstration publique.
export default defineConfig(({ mode }) => {
  const standalone = mode === 'standalone'
  // Tout ce qui commence par VITE_ finit dans le navigateur des visiteurs.
  for (const [name, value] of Object.entries(loadEnv(mode, process.cwd(), 'VITE_')))
    if (isSecretKey(value)) throw new Error(`${name} contient une clé secrète Supabase. Mettez la clé publiable (sb_publishable_... ou anon), et renouvelez la clé secrète si elle a déjà été publiée.`)
  return {
    plugins: [react(), tailwindcss(), ...(standalone ? [viteSingleFile(), { name: 'sans-icone', transformIndexHtml: (h: string) => h.replace(/\s*<link rel="(icon|apple-touch-icon|manifest)"[^>]*>/g, '') }] : [])],
    publicDir: standalone ? false : 'public',
    define: { __STANDALONE__: JSON.stringify(standalone) },
    build: { outDir: standalone ? 'dist-standalone' : 'dist', chunkSizeWarningLimit: 900 },
  }
})

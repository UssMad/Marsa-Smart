import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `--mode standalone` produit un seul index.html pour la démonstration publique.
export default defineConfig(({ mode }) => {
  const standalone = mode === 'standalone'
  return {
    plugins: [react(), tailwindcss(), ...(standalone ? [viteSingleFile()] : [])],
    publicDir: standalone ? false : 'public',
    define: { __STANDALONE__: JSON.stringify(standalone) },
    build: { outDir: standalone ? 'dist-standalone' : 'dist', chunkSizeWarningLimit: 900 },
  }
})

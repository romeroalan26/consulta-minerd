import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api/minerd': {
        target: 'https://forms.minerd.gob.do',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api\/minerd/, ''),
        headers: {
          'Origin': 'https://forms.minerd.gob.do',
          'Referer': 'https://forms.minerd.gob.do/consnomina/ConsRrhhNominas.aspx',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
          'Accept-Language': 'es-DO,es;q=0.9,en-US;q=0.8,en;q=0.7,es-419;q=0.6',
          'Connection': 'keep-alive'
        }
      },
    },
  },
})

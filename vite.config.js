import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Solo en desarrollo: emite tokens temporales de AssemblyAI con la clave de `.env.local`
 * (ASSEMBLYAI_API_KEY). La clave nunca llega al navegador ni al build publicado;
 * en producción el mismo papel lo cumple la Lambda indicada en `.github/workflows/deploy.yml`.
 */
function assemblyTokenDev(key) {
  return {
    name: 'assembly-token-dev',
    configureServer(server) {
      server.middlewares.use('/api/assembly-token', async (_req, res) => {
        res.setHeader('content-type', 'application/json')
        if (!key) {
          res.statusCode = 503
          return res.end(JSON.stringify({ error: 'Falta ASSEMBLYAI_API_KEY en .env.local' }))
        }
        try {
          const r = await fetch('https://token.assemblyai.com/v1/token', {
            method: 'POST',
            headers: { authorization: key, 'content-type': 'application/json' },
            body: JSON.stringify({ product: 'streaming', expires_in_seconds: 60, max_session_duration_seconds: 90 }),
          })
          res.statusCode = r.status
          res.end(await r.text())
        } catch (e) {
          res.statusCode = 502
          res.end(JSON.stringify({ error: String(e) }))
        }
      })
    },
  }
}

// base relativo: los assets cargan bien sin importar el nombre del repositorio en GitHub Pages.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), assemblyTokenDev(loadEnv(mode, process.cwd(), '').ASSEMBLYAI_API_KEY)],
}))

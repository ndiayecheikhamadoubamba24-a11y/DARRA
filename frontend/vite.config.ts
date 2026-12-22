import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// En développement, /api et /storage sont redirigés vers Laravel (php artisan serve).
// Autre port que 8000 : API_PROXY=http://localhost:8010 dans frontend/.env.local.
export default defineConfig(({ mode }) => {
  const api = loadEnv(mode, import.meta.dirname, '').API_PROXY || 'http://localhost:8000'
  return {
    plugins: [react()],
    server: { proxy: { '/api': api, '/storage': api } },
  }
})

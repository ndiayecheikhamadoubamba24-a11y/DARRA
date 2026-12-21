import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// En développement, /api et /storage sont redirigés vers Laravel (php artisan serve).
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8000',
      '/storage': 'http://localhost:8000',
    },
  },
})

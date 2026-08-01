import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

// Dev server API manzili — default lokal backend.
// Production ma'lumotlari bilan test qilish uchun:
//   $env:VITE_API_TARGET='https://andijan.digital'; npm run dev
const API_TARGET = process.env.VITE_API_TARGET || 'http://localhost:50965'

export default defineConfig({
  plugins: [react(), tailwindcss()],

  build: {
    // Build output: backend/SmartCity.Api/wwwroot/ ga chiqadi
    // (.\build-frontend.ps1 skripti shu papkaga ko'chiradi)
    outDir: path.resolve(__dirname, '../backend/SmartCity.Api/wwwroot'),
    emptyOutDir: true,
    // Production optimizatsiya
    sourcemap: false,
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        // Katta kutubxonalarni alohida chunk ga ajratish
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom') || id.includes('react-router'))
              return 'vendor-react'
            if (id.includes('@tanstack'))
              return 'vendor-query'
            if (id.includes('recharts') || id.includes('d3-'))
              return 'vendor-charts'
            if (id.includes('signalr'))
              return 'vendor-signalr'
          }
        },
      },
    },
  },

  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': {
        target: API_TARGET,
        changeOrigin: true,
        secure: false,
      },
      '/hubs': {
        target: API_TARGET,
        changeOrigin: true,
        secure: false,
        ws: true,   // SignalR WebSocket uchun zarur
      },
    },
  },
})

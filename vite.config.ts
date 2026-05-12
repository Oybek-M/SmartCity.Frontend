import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:50965',
        changeOrigin: true,
        secure: false,
      },
      '/hubs': {
        target: 'http://localhost:50965',
        changeOrigin: true,
        secure: false,
        ws: true,          // ← SignalR WebSocket uchun zarur!
      },
    },
  },
})

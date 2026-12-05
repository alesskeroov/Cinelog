/// <reference types="vitest/config" />
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Backend ünvanı: standart 5080; ikinci nüsxə ilə yoxlamaq üçün API_TARGET=http://localhost:5081
const api = process.env.API_TARGET ?? 'http://localhost:5080'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
  server: {
    port: 5173,
    // Brauzer üçün frontend və API eyni mənbədir: refresh cookie və CORS problemsiz işləyir
    proxy: {
      '/api': api,
      '/hubs': { target: api, ws: true },   // SignalR (WebSocket)
      '/uploads': api,                       // yüklənmiş profil şəkilləri
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    testTimeout: 10_000,   // ilk (soyuq) işə salınmada dialoq testləri 5 san-dən uzun çəkə bilir
  },
})

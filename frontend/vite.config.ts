/// <reference types="vitest/config" />
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Backend ünvanı: standart 5080; ikinci nüsxə ilə yoxlamaq üçün API_TARGET=http://localhost:5081
const api = process.env.API_TARGET ?? 'http://localhost:5080'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // PWA: manifest + Service Worker. Yeni versiya gələndə özü yenilənmir —
    // istifadəçiyə "Yenilə" düyməsi göstərilir (UpdatePrompt), yazdığı mesaj itməsin.
    VitePWA({
      registerType: 'prompt',
      // İkonlar public/favicon.svg-dən yaradılır: pnpm gen:pwa-assets (pwa-assets.config.ts)
      includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Cinelog',
        short_name: 'Cinelog',
        description: 'Filmlər, siyahılar və eyni zövqlü insanlar',
        lang: 'az',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#14181c',
        theme_color: '#14181c',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        // SPA: naviqasiya oflayn da index.html-ə düşür; API, SignalR, yükləmələr və Google callback heç vaxt
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/hubs\//, /^\/uploads\//, /^\/google-callback\.html/],
        runtimeCaching: [
          {
            // TMDB plakatları dəyişmir: keşdən ver, 30 gün / 400 şəkil
            urlPattern: ({ url }) => url.origin === 'https://image.tmdb.org',
            handler: 'CacheFirst',
            options: {
              cacheName: 'tmdb-images',
              expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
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

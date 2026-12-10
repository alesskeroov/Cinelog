import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// PWA ikonları public/favicon.svg-dən: `pnpm gen:pwa-assets`
// maskable və Apple ikonlarının boşluqları favicon fonu (#14181c) ilə doldurulur, ağ kənar qalmasın
const background = '#14181c'

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    // maskable: loqo Android-un 80% təhlükəsiz dairəsinə sığsın
    maskable: { ...minimal2023Preset.maskable, padding: 0.1, resizeOptions: { background } },
    // apple: iOS künclərini özü yuvarlaqlaşdırır — boşluq lazım deyil, loqo böyük görünsün
    apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: { background } },
  },
  images: ['public/favicon.svg'],
})

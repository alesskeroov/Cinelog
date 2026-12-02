import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import '@/i18n'
import { server } from './server'

// Tam suite paralel işləyəndə dialoq animasiyaları 1 saniyədən uzun çəkə bilir
configure({ asyncUtilTimeout: 3000 })

// jsdom-da matchMedia yoxdur: testlər "kompüter" ekranında işləyir (pəncərələr Dialog kimi açılır)
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: query.includes('min-width'),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }),
})

// jsdom-da ResizeObserver yoxdur (Radix komponentləri ölçüləri izləyir)
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// jsdom-da sürüşdürmə yoxdur (səhifələmə şəbəkənin başına sürüşür)
Element.prototype.scrollIntoView ??= () => {}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  cleanup()
  localStorage.clear()
})
afterAll(() => server.close())

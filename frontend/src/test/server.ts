import { setupServer } from 'msw/node'

/** Testlərdə real backend-in yerinə: hər test öz cavablarını server.use(...) ilə verir. */
export const server = setupServer()

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, useLocation } from 'react-router'
import { AppRoutes } from '@/AppRoutes'
import { AuthProvider } from '@/auth/AuthProvider'
import { server } from './server'

export const testUser = {
  id: 'u1', userName: 'aysel', displayName: 'Aysel', email: 'aysel@test.az', avatarUrl: null, role: 'User',
}

export const sessionResponse = (token = 'token') => ({
  accessToken: token, accessTokenExpiresAt: '2030-01-01T00:00:00Z', user: testUser,
})

/** Ekranda indiki ünvanı göstərir ki, testlər yönləndirməni yoxlaya bilsin. */
function LocationProbe() {
  const location = useLocation()
  return <output data-testid="location">{location.pathname + location.search}</output>
}

/** Bütün tətbiqi (marşrutlarla) verilmiş ünvanda açır. loggedIn — refresh cookie varmı. */
export function renderApp(path: string, { loggedIn = false } = {}) {
  server.use(http.post('/api/auth/refresh', () =>
    loggedIn ? HttpResponse.json(sessionResponse()) : new HttpResponse(null, { status: 401 })))

  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
          <LocationProbe />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  )
}

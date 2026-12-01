import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '@/test/server'
import { AuthProvider } from './AuthProvider'
import { useAuth } from './useAuth'

function Probe() {
  const { status, user, logout } = useAuth()
  return (
    <>
      <p>{status}:{user?.userName ?? '-'}</p>
      <button onClick={() => void logout()}>logout</button>
    </>
  )
}

const renderProvider = (queryClient = new QueryClient()) =>
  render(<QueryClientProvider client={queryClient}><AuthProvider><Probe /></AuthProvider></QueryClientProvider>)

const session = {
  accessToken: 't', accessTokenExpiresAt: '2030-01-01T00:00:00Z',
  user: { id: 'u1', userName: 'aysel', displayName: 'aysel', email: 'a@b.c', avatarUrl: null, role: 'User' },
}

describe('AuthProvider', () => {
  it('restores session from refresh cookie', async () => {
    server.use(http.post('/api/auth/refresh', () => HttpResponse.json({
      accessToken: 't', accessTokenExpiresAt: '2030-01-01T00:00:00Z',
      user: { id: 'u1', userName: 'aysel', displayName: 'aysel', email: 'a@b.c', avatarUrl: null, role: 'User' },
    })))

    renderProvider()

    expect(await screen.findByText('authenticated:aysel')).toBeInTheDocument()
  })

  it('falls back to guest without session', async () => {
    server.use(http.post('/api/auth/refresh', () => new HttpResponse(null, { status: 401 })))

    renderProvider()

    expect(await screen.findByText('guest:-')).toBeInTheDocument()
  })

  it('shows a spinner while loading', () => {
    server.use(http.post('/api/auth/refresh', () => new Promise<never>(() => {})))

    renderProvider()

    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('falls back to guest when refresh fails on the network', async () => {
    server.use(http.post('/api/auth/refresh', () => HttpResponse.error()))

    renderProvider()

    expect(await screen.findByText('guest:-')).toBeInTheDocument()
  })

  it('clears cached user data on logout', async () => {
    server.use(
      http.post('/api/auth/refresh', () => HttpResponse.json(session)),
      http.post('/api/auth/logout', () => new HttpResponse(null, { status: 204 })),
    )
    const queryClient = new QueryClient()
    renderProvider(queryClient)
    await screen.findByText('authenticated:aysel')
    queryClient.setQueryData(['logs', 'me', 'all'], [{ id: 'l1', review: 'A-nın rəyi' }])

    await userEvent.setup().click(screen.getByRole('button', { name: 'logout' }))

    await screen.findByText('guest:-')
    await waitFor(() => expect(queryClient.getQueryData(['logs', 'me', 'all'])).toBeUndefined())
  })
})

import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { onlineManager } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { TonightCandidateDto, TonightDto } from '@/api/types'
import { renderApp } from '@/test/render'
import { server } from '@/test/server'

const candidate = (name: string, overrides: Partial<TonightCandidateDto> = {}): TonightCandidateDto => ({
  titleId: `id-${name}`, tmdbId: 1, mediaType: 'Movie', isAnime: false, name, releaseYear: 2020,
  posterPath: null, genreIds: [18], source: 'watchlist', matchPercent: null, likedByCount: null, ...overrides,
})

const NAMES = ['Dune', 'Se7en', 'The Wire']

function serve(dto: TonightDto) {
  const queries: URLSearchParams[] = []
  server.use(http.get('/api/me/tonight', ({ request }) => {
    queries.push(new URL(request.url).searchParams)
    return HttpResponse.json(dto)
  }))
  return { last: () => queries.at(-1)! }
}

const watchlist = (): TonightDto => ({ source: 'watchlist', items: NAMES.map(n => candidate(n)) })

async function spinToResult(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('button', { name: 'Fırlat' }))
  fireEvent.transitionEnd(screen.getByTestId('tonight-wheel'))
  return screen.findByText('Bu günün seçimi')
}

function reduceMotion() {
  const original = window.matchMedia
  window.matchMedia = ((q: string) => ({ ...original(q), matches: q.includes('reduce') || original(q).matches })) as typeof window.matchMedia
  return () => { window.matchMedia = original }
}

describe('TonightPage', () => {
  afterEach(() => { vi.useRealTimers(); onlineManager.setOnline(true) })

  it('shows candidate count and spins to a result', async () => {
    serve(watchlist())
    const user = userEvent.setup()
    renderApp('/tonight', { loggedIn: true })

    expect(await screen.findByText('Çarxda 3 film var')).toBeInTheDocument()
    await spinToResult(user)
    expect(screen.getByRole('heading', { level: 2, name: new RegExp(NAMES.join('|')) })).toBeInTheDocument()
  })

  it('another removes the pick and respins', async () => {
    serve(watchlist())
    const user = userEvent.setup()
    renderApp('/tonight', { loggedIn: true })

    await spinToResult(user)
    const picked = screen.getByRole('heading', { level: 2 }).textContent!
    await user.click(screen.getByRole('button', { name: /Başqası/ }))
    fireEvent.transitionEnd(screen.getByTestId('tonight-wheel'))

    expect(await screen.findByText(/Bu dəfəlik çıxarılıb/)).toHaveTextContent(picked)
    await user.click(screen.getByRole('button', { name: 'Hamısını qaytar' }))
    expect(await screen.findByText('Çarxda 3 film var')).toBeInTheDocument()
  })

  it('shows matches banner and match line', async () => {
    serve({ source: 'matches', items: NAMES.map(n => candidate(n, { source: 'matches', matchPercent: 87, likedByCount: 3 })) })
    const user = userEvent.setup()
    renderApp('/tonight', { loggedIn: true })

    expect(await screen.findByText(/sənə uyğun insanların ən çox bəyəndiyi/)).toBeInTheDocument()
    await spinToResult(user)
    expect(screen.getByText('Sənə 87% uyğun 3 nəfər bəyənib')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /İzləyəcəyəm/ })).toBeInTheDocument()
  })

  it('watchlist source has no add button', async () => {
    serve(watchlist())
    const user = userEvent.setup()
    renderApp('/tonight', { loggedIn: true })

    await spinToResult(user)
    expect(screen.queryByRole('button', { name: /İzləyəcəyəm/ })).not.toBeInTheDocument()
    expect(screen.queryByText(/sənə uyğun insanların/)).not.toBeInTheDocument()
  })

  it('topped-up pick in a watchlist wheel shows its own source and add button', async () => {
    serve({ source: 'watchlist', items: NAMES.map(n => candidate(n, { source: 'matches', matchPercent: 90, likedByCount: 2 })) })
    const user = userEvent.setup()
    renderApp('/tonight', { loggedIn: true })

    await spinToResult(user)
    expect(screen.getByText('Uyğun insanlardan')).toBeInTheDocument()
    expect(screen.getByText('Sənə 90% uyğun 2 nəfər bəyənib')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /İzləyəcəyəm/ })).toBeInTheDocument()
    expect(screen.queryByText(/sənə uyğun insanların/)).not.toBeInTheDocument()
  })

  it('watchlist pick shows watchlist badge', async () => {
    serve(watchlist())
    const user = userEvent.setup()
    renderApp('/tonight', { loggedIn: true })

    await spinToResult(user)
    expect(screen.getByText('İzləyəcəklərindən')).toBeInTheDocument()
  })

  it('none shows empty state', async () => {
    serve({ source: 'none', items: [] })
    renderApp('/tonight', { loggedIn: true })

    expect(await screen.findByText('Uyğun film tapılmadı')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Fırlat' })).toBeDisabled()
  })

  it('resets genre when type changes', async () => {
    const api = serve(watchlist())
    const user = userEvent.setup()
    renderApp('/tonight', { loggedIn: true })

    await user.selectOptions(await screen.findByRole('combobox', { name: 'Janr' }), '35')
    await waitFor(() => expect(api.last().get('genre')).toBe('35'))
    await user.click(screen.getByRole('radio', { name: 'Serial' }))

    await waitFor(() => expect(api.last().get('type')).toBe('tv'))
    expect(api.last().get('genre')).toBeNull()
  })

  it('requires login', async () => {
    renderApp('/tonight')
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/login'))
  })

  it('reduced motion shows the result without waiting for an animation', async () => {
    const restore = reduceMotion()
    try {
      serve(watchlist())
      const user = userEvent.setup()
      renderApp('/tonight', { loggedIn: true })

      await user.click(await screen.findByRole('button', { name: 'Fırlat' }))
      expect(await screen.findByText('Bu günün seçimi')).toBeInTheDocument()
    } finally { restore() }
  })

  it('settles even if the transition end event never arrives', async () => {
    serve(watchlist())
    const user = userEvent.setup()
    renderApp('/tonight', { loggedIn: true })

    await user.click(await screen.findByRole('button', { name: 'Fırlat' }))
    expect(await screen.findByText('Bu günün seçimi', {}, { timeout: 6000 })).toBeInTheDocument()
  }, 10_000)

  it('watchlist button resets for a new pick', async () => {
    const restore = reduceMotion()
    try {
      serve({ source: 'popular', items: NAMES.map(n => candidate(n, { source: 'popular' })) })
      server.use(http.put('/api/me/watchlist/:id', () => new HttpResponse(null, { status: 204 })))
      const user = userEvent.setup()
      renderApp('/tonight', { loggedIn: true })

      await user.click(await screen.findByRole('button', { name: 'Fırlat' }))
      await user.click(await screen.findByRole('button', { name: '+ İzləyəcəyəm' }))
      expect(await screen.findByRole('button', { name: 'İzləyəcəklərimdədir ✓' })).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: /Başqası/ }))

      expect(await screen.findByRole('button', { name: '+ İzləyəcəyəm' })).toBeEnabled()
    } finally { restore() }
  })

  it('does not reload the wheel when the connection comes back', async () => {
    let calls = 0
    server.use(http.get('/api/me/tonight', () => { calls++; return HttpResponse.json(watchlist()) }))
    renderApp('/tonight', { loggedIn: true })
    await screen.findByText('Çarxda 3 film var')

    onlineManager.setOnline(false)
    onlineManager.setOnline(true)
    await new Promise(r => setTimeout(r, 200))

    expect(calls).toBe(1)
  })
})

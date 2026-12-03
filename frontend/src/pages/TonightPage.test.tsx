import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { TonightCandidateDto, TonightDto } from '@/api/types'
import { renderApp } from '@/test/render'
import { server } from '@/test/server'

const candidate = (name: string, overrides: Partial<TonightCandidateDto> = {}): TonightCandidateDto => ({
  titleId: `id-${name}`, tmdbId: 1, mediaType: 'Movie', isAnime: false, name, releaseYear: 2020,
  posterPath: null, genreIds: [18], matchPercent: null, likedByCount: null, ...overrides,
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

describe('TonightPage', () => {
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
    serve({ source: 'matches', items: NAMES.map(n => candidate(n, { matchPercent: 87, likedByCount: 3 })) })
    const user = userEvent.setup()
    renderApp('/tonight', { loggedIn: true })

    expect(await screen.findByText(/sənə uyğun insanların ən çox bəyəndiyi/)).toBeInTheDocument()
    await spinToResult(user)
    expect(screen.getByText('Sənə 87% uyğun 3 nəfər bəyənib')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Watchlist/ })).toBeInTheDocument()
  })

  it('watchlist source has no add button', async () => {
    serve(watchlist())
    const user = userEvent.setup()
    renderApp('/tonight', { loggedIn: true })

    await spinToResult(user)
    expect(screen.queryByRole('button', { name: /Watchlist/ })).not.toBeInTheDocument()
    expect(screen.queryByText(/sənə uyğun insanların/)).not.toBeInTheDocument()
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
})

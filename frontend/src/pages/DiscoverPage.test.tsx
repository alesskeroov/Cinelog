import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { titleRef } from '@/test/fixtures/profile'
import { renderApp } from '@/test/render'
import { server } from '@/test/server'

const myLogs = (count: number) => Array.from({ length: count }, (_, i) => ({
  id: `l${i}`, titleId: `t${i}`, tmdbId: i, mediaType: 'Movie', watchedOn: null, rating: 4, review: null,
  containsSpoilers: false, isRewatch: false, createdAt: '2026-12-01T10:00:00Z', updatedAt: '2026-12-01T10:00:00Z',
}))

function serve(logs: number, matches: unknown[]) {
  server.use(
    http.get('/api/logs/me', () => HttpResponse.json(myLogs(logs))),
    http.get('/api/matches', () => HttpResponse.json({ items: matches, page: 1, hasMore: false })),
  )
}

describe('DiscoverPage', () => {
  it('lists matches as cards linking to profiles', async () => {
    serve(6, [{ user: { userName: 'nigar', displayName: 'Nigar', avatarUrl: null }, percent: 87, sharedCount: 9,
      shared: [titleRef(1), titleRef(2), titleRef(3)], bio: 'Dram və klassika sevər', ratedCount: 124, followers: 12 }])
    renderApp('/discover', { loggedIn: true })

    const card = await screen.findByRole('link', { name: /Nigar/ })
    expect(card).toHaveAttribute('href', '/u/nigar')
    expect(within(card).getByText('87% uyğun')).toBeInTheDocument()
    expect(within(card).getByText('Dram və klassika sevər')).toBeInTheDocument()
    expect(within(card).getByText('@nigar')).toBeInTheDocument()
    for (const [value, label] of [['9', 'ortaq'], ['124', 'film'], ['12', 'izləyici']])
      expect(within(card).getByText(value).parentElement).toHaveTextContent(`${value} ${label}`)
    expect(within(card).queryByRole('img')).not.toBeInTheDocument()   // Kəşf insanlar üçündür: film plakatı yoxdur
  })

  it('asks to rate more below five ratings', async () => {
    serve(3, [])
    renderApp('/discover', { loggedIn: true })

    expect(await screen.findByText('Uyğun insanları tapmaq üçün ən azı 5 film qiymətləndir (3 / 5).')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Filmləri qiymətləndir' })).toHaveAttribute('href', '/onboarding')
  })

  it('shows empty state when nobody matches yet', async () => {
    serve(8, [])
    renderApp('/discover', { loggedIn: true })

    expect(await screen.findByText('Hələ sənə uyğun kimsə tapılmadı. Daha çox film qiymətləndir, siyahı yenilənəcək.')).toBeInTheDocument()
  })

  it('searches users by name and shows results instead of matches', async () => {
    const queries: string[] = []
    serve(6, [{ user: { userName: 'nigar', displayName: 'Nigar', avatarUrl: null }, percent: 87, sharedCount: 9, shared: [] }])
    server.use(http.get('/api/users/search', ({ request }) => {
      queries.push(new URL(request.url).searchParams.get('q')!)
      return HttpResponse.json([
        { user: { userName: 'kamal_k', displayName: 'Kamal', avatarUrl: null }, percent: 90, sharedCount: 8 },
        { user: { userName: 'kamran', displayName: 'Kamran', avatarUrl: null }, percent: null, sharedCount: 2 },
      ])
    }))
    renderApp('/discover', { loggedIn: true })
    const user = userEvent.setup()

    await screen.findByRole('link', { name: /Nigar/ })
    await user.type(screen.getByRole('searchbox', { name: 'İstifadəçi axtar' }), 'kam')

    const kamal = await screen.findByRole('link', { name: /Kamal/ })
    expect(kamal).toHaveAttribute('href', '/u/kamal_k')
    expect(within(kamal).getByText('90% uyğun')).toBeInTheDocument()
    expect(within(screen.getByRole('link', { name: /Kamran/ })).getByText('Az ortaq film')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Nigar/ })).not.toBeInTheDocument()
    expect(queries).toEqual(['kam'])

    await user.clear(screen.getByRole('searchbox', { name: 'İstifadəçi axtar' }))
    expect(await screen.findByRole('link', { name: /Nigar/ })).toBeInTheDocument()
  })

  it('shows empty search message', async () => {
    serve(6, [])
    server.use(http.get('/api/users/search', () => HttpResponse.json([])))
    renderApp('/discover', { loggedIn: true })

    await userEvent.setup().type(await screen.findByRole('searchbox', { name: 'İstifadəçi axtar' }), 'zzz')

    await waitFor(() => expect(screen.getByText('Bu adda istifadəçi tapılmadı.')).toBeInTheDocument())
  })
})

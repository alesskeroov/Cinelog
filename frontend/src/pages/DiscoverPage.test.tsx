import { screen, within } from '@testing-library/react'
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
      shared: [titleRef(1), titleRef(2), titleRef(3)] }])
    renderApp('/', { loggedIn: true })

    const card = await screen.findByRole('link', { name: /Nigar/ })
    expect(card).toHaveAttribute('href', '/u/nigar')
    expect(screen.getByText('87%')).toBeInTheDocument()
    expect(screen.getByText('9 ortaq film')).toBeInTheDocument()
    expect(within(card).getByText('@nigar')).toBeInTheDocument()
    expect(within(card).queryByRole('img')).not.toBeInTheDocument()   // Kəşf insanlar üçündür: film plakatı yoxdur
  })

  it('asks to rate more below five ratings', async () => {
    serve(3, [])
    renderApp('/', { loggedIn: true })

    expect(await screen.findByText('Uyğun insanları tapmaq üçün ən azı 5 film qiymətləndir (3 / 5).')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Filmləri qiymətləndir' })).toHaveAttribute('href', '/onboarding')
  })

  it('shows empty state when nobody matches yet', async () => {
    serve(8, [])
    renderApp('/', { loggedIn: true })

    expect(await screen.findByText('Hələ sənə uyğun kimsə tapılmadı. Daha çox film qiymətləndir, siyahı yenilənəcək.')).toBeInTheDocument()
  })
})

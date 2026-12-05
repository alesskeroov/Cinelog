import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { titleRef } from '@/test/fixtures/profile'
import { renderApp } from '@/test/render'
import { server } from '@/test/server'

describe('Home', () => {
  it('guests see the landing page', async () => {
    renderApp('/')

    expect(await screen.findByRole('heading', { level: 1, name: /Eyni filmləri sevənlər danışmağa başlayır/ })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Pulsuz qoşul' })[0]).toHaveAttribute('href', '/register')
    expect(screen.getAllByRole('link', { name: 'Daxil ol' })[0]).toHaveAttribute('href', '/login')
    expect(screen.queryByRole('navigation', { name: 'Əsas menyu' })).not.toBeInTheDocument()
  })

  it('logged-in users see the feed of people they follow', async () => {
    server.use(http.get('/api/feed', () => HttpResponse.json({
      items: [
        { logId: 'l1', user: { userName: 'kamal', displayName: 'Kamal', avatarUrl: null }, title: titleRef(1, 'Stalker'),
          rating: 4.5, review: 'Sonda hər şey aydın olur', containsSpoilers: true, isRewatch: false, createdAt: '2026-12-02T10:00:00Z' },
        { logId: 'l2', user: { userName: 'leyla', displayName: 'Leyla', avatarUrl: null }, title: titleRef(2, 'Dune'),
          rating: 5, review: null, containsSpoilers: false, isRewatch: false, createdAt: '2026-12-02T09:00:00Z' },
      ],
      page: 1, hasMore: false,
    })))
    renderApp('/', { loggedIn: true })

    expect(await screen.findByRole('heading', { level: 1, name: 'Lent' })).toBeInTheDocument()
    const first = (await screen.findByRole('link', { name: 'Kamal' })).closest('article')!
    expect(within(first).getByRole('link', { name: 'Stalker' })).toHaveAttribute('href', '/titles/t1')
    expect(within(first).getByText('Sonda hər şey aydın olur')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByRole('link', { name: 'Leyla' })).toHaveAttribute('href', '/u/leyla')
  })

  it('empty feed points to discover', async () => {
    renderApp('/', { loggedIn: true })

    expect(await screen.findByText('Hələ heç kimi izləmirsən. Kəşf bölməsində zövqünə uyğun insanları tap.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Kəşfə keç' })).toHaveAttribute('href', '/discover')
  })

  it('shows new releases row on the feed', async () => {
    server.use(http.get('/api/titles/now-playing', () => HttpResponse.json([
      { tmdbId: 1, mediaType: 'Movie', name: 'Avatar 3', releaseYear: 2026, posterPath: null, tmdbRating: 7.2 },
    ])))
    renderApp('/', { loggedIn: true })

    const row = await screen.findByRole('region', { name: 'Yeni çıxanlar' })
    expect(within(row).getByRole('button', { name: /Avatar 3/ })).toBeInTheDocument()
  })
})

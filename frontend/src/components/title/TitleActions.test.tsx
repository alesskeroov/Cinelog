import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '@/test/server'
import { renderApp } from '@/test/render'

const title = { id: 't1', tmdbId: 1, mediaType: 'Movie', name: 'Dune', originalName: null, overview: null,
  releaseYear: 2024, posterPath: null, backdropPath: null, isAnime: false }

const log = (overrides: Record<string, unknown> = {}) => ({
  id: 'l1', titleId: 't1', tmdbId: 1, mediaType: 'Movie', watchedOn: '2026-11-01', rating: 3, review: 'Good',
  containsSpoilers: false, isRewatch: false, createdAt: '2026-11-01T10:00:00Z', updatedAt: '2026-11-01T10:00:00Z', ...overrides,
})

describe('TitleActions', () => {
  it('marks unwatched title as watched with a rating-less log', async () => {
    let body: unknown
    server.use(
      http.get('/api/titles/t1', () => HttpResponse.json(title)),
      http.post('/api/logs', async ({ request }) => { body = await request.json(); return HttpResponse.json(log({ rating: null, review: null })) }),
    )
    renderApp('/titles/t1', { loggedIn: true })

    await userEvent.setup().click(await screen.findByRole('button', { name: 'İzlədim' }))

    await waitFor(() => expect(body).toEqual({ titleId: 't1', watchedOn: null, rating: null, review: null, containsSpoilers: false, isRewatch: false }))
  })

  it('toggles watchlist from the actions panel', async () => {
    let method = ''
    server.use(
      http.get('/api/titles/t1', () => HttpResponse.json(title)),
      http.put('/api/me/watchlist/t1', ({ request }) => { method = request.method; return new HttpResponse(null, { status: 204 }) }),
    )
    renderApp('/titles/t1', { loggedIn: true })

    await userEvent.setup().click(await screen.findByRole('button', { name: 'İzləyəcəyəm', pressed: false }))

    await waitFor(() => expect(method).toBe('PUT'))
  })

  it('likes the title from the actions panel', async () => {
    let method = ''
    server.use(
      http.get('/api/titles/t1', () => HttpResponse.json(title)),
      http.get('/api/me/likes/titles/t1', () => HttpResponse.json({ liked: false })),
      http.put('/api/me/likes/titles/t1', ({ request }) => { method = request.method; return new HttpResponse(null, { status: 204 }) }),
    )
    renderApp('/titles/t1', { loggedIn: true })

    await userEvent.setup().click(await screen.findByRole('button', { name: 'Bəyən', pressed: false }))

    await waitFor(() => expect(method).toBe('PUT'))
  })

  it('quick rating updates the latest log and keeps its review', async () => {
    let body: unknown
    server.use(
      http.get('/api/titles/t1', () => HttpResponse.json(title)),
      http.get('/api/logs/me', () => HttpResponse.json([log({ id: 'old', createdAt: '2026-01-01T00:00:00Z' }), log()])),
      http.put('/api/logs/l1', async ({ request }) => { body = await request.json(); return HttpResponse.json(log({ rating: 4.5 })) }),
    )
    renderApp('/titles/t1', { loggedIn: true })

    expect(await screen.findByRole('button', { name: 'İzlədin', pressed: true })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Rəyin', pressed: true })).toBeInTheDocument()
    await userEvent.setup().click(screen.getAllByRole('button', { name: '4.5 ulduz' })[0])

    await waitFor(() => expect(body).toEqual({ watchedOn: '2026-11-01', rating: 4.5, review: 'Good', containsSpoilers: false, isRewatch: false }))
  })
})

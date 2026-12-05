import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '@/test/server'
import { renderApp } from '@/test/render'

const popular = Array.from({ length: 6 }, (_, i) => ({
  tmdbId: i + 1, mediaType: 'Movie', name: `Film ${i + 1}`, releaseYear: 2020, posterPath: null,
}))
const loggedFor = (count: number) => Array.from({ length: count }, (_, i) => ({
  id: `l${i + 1}`, titleId: `t${i + 1}`, tmdbId: i + 1, mediaType: 'Movie', watchedOn: null, rating: 4, review: null,
  containsSpoilers: false, isRewatch: false, createdAt: '2026-11-01T10:00:00Z', updatedAt: '2026-11-01T10:00:00Z',
}))

function setup(existing: unknown[]) {
  server.use(
    http.get('/api/titles/onboarding', () => HttpResponse.json(popular)),
    http.get('/api/logs/me', () => HttpResponse.json(existing)),
    http.get('/api/titles/tmdb/:type/:id', ({ params }) => HttpResponse.json({ id: `t${params.id}` })),
    http.post('/api/logs', () => HttpResponse.json({ id: 'l-new' }, { status: 201 })),
  )
  renderApp('/onboarding', { loggedIn: true })
}

describe('OnboardingPage', () => {
  it('enables continue after five ratings', async () => {
    setup(loggedFor(4))
    const user = userEvent.setup()

    expect(await screen.findByText('4 / 5')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Davam et' })).toBeDisabled()

    const card = screen.getByRole('group', { name: 'Film 5' })
    await user.click(within(card).getByRole('button', { name: '3 ulduz' }))

    expect(await screen.findByText('5 / 5')).toBeInTheDocument()
    const next = screen.getByRole('button', { name: 'Davam et' })
    await waitFor(() => expect(next).toBeEnabled())
    await user.click(next)
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/discover$/))
  })

  it('has a later link', async () => {
    setup([])

    await userEvent.setup().click(await screen.findByRole('link', { name: 'Sonra' }))

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/discover$/))
  })

  it('shows error when popular titles fail', async () => {
    server.use(http.get('/api/titles/onboarding', () => HttpResponse.json({ status: 503 }, { status: 503 })),
      http.get('/api/logs/me', () => HttpResponse.json([])))
    renderApp('/onboarding', { loggedIn: true })

    expect(await screen.findByText('Film xidməti hazırda əlçatan deyil.')).toBeInTheDocument()
  })

  it('locks unrated cards after five ratings', async () => {
    let posts = 0
    setup(loggedFor(5))
    server.use(http.post('/api/logs', () => { posts++; return HttpResponse.json({ id: 'x' }, { status: 201 }) }))
    const user = userEvent.setup()

    expect(await screen.findByText('Hazırsan!')).toBeInTheDocument()
    const locked = screen.getByRole('group', { name: 'Film 6' })
    expect(within(locked).getByRole('slider')).toHaveAttribute('aria-disabled', 'true')
    await user.click(within(locked).getByRole('button', { name: '3 ulduz' }))
    expect(posts).toBe(0)

    const rated = screen.getByRole('group', { name: 'Film 1' })
    expect(within(rated).getByRole('slider')).not.toHaveAttribute('aria-disabled')
  })

  it('unlocks again when a rating is removed', async () => {
    setup(loggedFor(5))
    server.use(http.delete('/api/logs/:id', () => new HttpResponse(null, { status: 204 })))
    const user = userEvent.setup()

    const rated = await screen.findByRole('group', { name: 'Film 1' })
    await user.click(within(rated).getByRole('button', { name: 'İzləməmişəm' }))

    expect(await screen.findByText('4 / 5')).toBeInTheDocument()
    await waitFor(() =>
      expect(within(screen.getByRole('group', { name: 'Film 6' })).getByRole('slider')).not.toHaveAttribute('aria-disabled'))
  })
})

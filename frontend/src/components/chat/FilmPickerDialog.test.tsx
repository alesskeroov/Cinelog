import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { conversation, message } from '@/test/fixtures/chat'
import { renderApp } from '@/test/render'
import { server } from '@/test/server'
import { FilmPickerDialog } from './FilmPickerDialog'

const ref = (id: string, name: string) =>
  ({ id, tmdbId: 1, mediaType: 'Movie', name, posterPath: null, releaseYear: 2016, backdropPath: null })

function serveRatings(...titles: ReturnType<typeof ref>[]) {
  server.use(http.get('/api/users/aysel/ratings', () => HttpResponse.json({
    items: titles.map(title => ({ title, rating: 4.5, review: null, containsSpoilers: false, loggedAt: '2026-12-01T10:00:00Z' })),
    page: 1, hasMore: false,
  })))
}

function renderPicker(onPick = vi.fn()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <FilmPickerDialog userName="aysel" open onOpenChange={() => {}} onPick={onPick} />
    </QueryClientProvider>,
  )
  return onPick
}

describe('FilmPickerDialog', () => {
  it('shows_my_ratings_when_query_empty', async () => {
    serveRatings(ref('t1', 'Arrival'))
    const onPick = renderPicker()
    await userEvent.setup().click(await screen.findByRole('button', { name: /Arrival/ }))
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ id: 't1', name: 'Arrival' }))
  })

  it('search_and_pick_tmdb_result_imports_and_returns_title_id', async () => {
    serveRatings()
    server.use(
      http.get('/api/titles/search', ({ request }) => new URL(request.url).searchParams.get('q') === 'dune'
        ? HttpResponse.json([{ tmdbId: 123, mediaType: 'Movie', name: 'Dune', releaseYear: 2021, posterPath: null }])
        : HttpResponse.json([])),
      http.get('/api/titles/tmdb/movie/123', () => HttpResponse.json({ ...ref('t9', 'Dune'), releaseYear: 2021 })),
    )
    const onPick = renderPicker()
    const user = userEvent.setup()

    await user.type(screen.getByRole('searchbox'), 'dune')
    await user.click(await screen.findByRole('button', { name: /Dune/ }))

    await waitFor(() => expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ id: 't9', name: 'Dune' })))
  })
})

describe('film messages in conversation', () => {
  function serveConversation(messages: ReturnType<typeof message>[]) {
    const conv = conversation()
    server.use(
      http.get('/api/conversations', () => HttpResponse.json([conv])),
      http.get('/api/conversations/c1', () => HttpResponse.json(conv)),
      http.get('/api/conversations/c1/messages', () => HttpResponse.json(messages)),
      http.post('/api/conversations/c1/read', () => new HttpResponse(null, { status: 204 })),
    )
  }

  it('send_film_without_text', async () => {
    let sent: unknown
    serveConversation([message('m1', 'Salam', false)])
    serveRatings(ref('t1', 'Arrival'))
    server.use(http.post('/api/conversations/c1/messages', async ({ request }) => {
      sent = await request.json()
      return HttpResponse.json(message('m2', '', true, {
        title: { id: 't1', name: 'Arrival', year: 2016, posterPath: null, backdropPath: null, mediaType: 'Movie', senderRating: 4.5 },
      }), { status: 201 })
    }))
    renderApp('/messages/c1', { loggedIn: true })
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Film paylaş' }))
    await user.click(await screen.findByRole('button', { name: /Arrival/ }))

    const send = screen.getByRole('button', { name: 'Göndər' })
    expect(send).toBeEnabled()
    expect(screen.getByLabelText('Seçilmiş film')).toHaveTextContent('Arrival')
    await user.click(send)

    await waitFor(() => expect(sent).toEqual({ titleId: 't1' }))
    expect(screen.queryByLabelText('Seçilmiş film')).not.toBeInTheDocument()
  })

  it('film_card_shows_rating_and_links', async () => {
    serveConversation([message('m1', 'Mütləq bax', false, {
      title: { id: 't1', name: 'Arrival', year: 2016, posterPath: null, backdropPath: null, mediaType: 'Movie', senderRating: 4.5 },
    })])
    renderApp('/messages/c1', { loggedIn: true })

    const card = (await screen.findByText('Mütləq bax')).closest('li')!
    expect(within(card).getByText('Arrival')).toBeInTheDocument()
    expect(within(card).getByText('Nigar: ★ 4.5')).toBeInTheDocument()
    expect(within(card).getByRole('link', { name: 'Filmə bax' })).toHaveAttribute('href', '/titles/t1')
    expect(within(card).getByRole('button', { name: /Watchlist/ })).toBeInTheDocument()
  })
})

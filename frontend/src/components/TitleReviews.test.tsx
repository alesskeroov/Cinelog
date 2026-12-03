import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { renderApp } from '@/test/render'
import { server } from '@/test/server'

const title = {
  id: 't1', tmdbId: 1, mediaType: 'Movie', name: 'Stalker', originalName: null, overview: null,
  releaseYear: 1979, posterPath: null, backdropPath: null, isAnime: false,
}
const review = (id: string, text: string, spoiler: boolean, userName = 'nigar') => ({
  logId: id, user: { userName, displayName: userName, avatarUrl: null }, rating: 4.5, review: text,
  containsSpoilers: spoiler, createdAt: '2026-12-01T10:00:00Z', likeCount: 2, likedByMe: false,
})

describe('TitleReviews', () => {
  it('hides spoilers until revealed and shows other reviews', async () => {
    server.use(
      http.get('/api/titles/t1', () => HttpResponse.json(title)),
      http.get('/api/titles/t1/reviews', () => HttpResponse.json({
        items: [review('r1', 'Sonda hər şey yuxu imiş', true), review('r2', 'Gözəl atmosfer', false, 'kamal')],
        page: 1, hasMore: false,
      })),
    )
    renderApp('/titles/t1')

    const section = await screen.findByRole('region', { name: 'Rəylər' })
    expect(await within(section).findByText('Gözəl atmosfer')).toBeVisible()
    const hidden = within(section).getByText('Sonda hər şey yuxu imiş')
    expect(hidden).toHaveAttribute('aria-hidden', 'true')
    expect(within(section).getByRole('link', { name: 'kamal' })).toHaveAttribute('href', '/u/kamal')

    await userEvent.setup().click(within(section).getByRole('button', { name: 'Spoiler var · Göstər' }))

    expect(within(section).getByText('Sonda hər şey yuxu imiş')).not.toHaveAttribute('aria-hidden')
    expect(within(section).queryByRole('button', { name: 'Spoiler var · Göstər' })).not.toBeInTheDocument()
  })

  it('likes another user review and shows the new count at once', async () => {
    let liked = false
    server.use(
      http.get('/api/titles/t1', () => HttpResponse.json(title)),
      http.get('/api/titles/t1/reviews', () => HttpResponse.json({
        items: [{ ...review('r1', 'Gözəl atmosfer', false, 'kamal'), likeCount: liked ? 3 : 2, likedByMe: liked }],
        page: 1, hasMore: false,
      })),
      http.put('/api/me/likes/reviews/r1', () => { liked = true; return new HttpResponse(null, { status: 204 }) }),
    )
    renderApp('/titles/t1', { loggedIn: true })

    const section = await screen.findByRole('region', { name: 'Rəylər' })
    await userEvent.setup().click(await within(section).findByRole('button', { name: /^Bəyən ·/ }))

    expect(await within(section).findByRole('button', { name: /Bəyənməni geri al · 3 bəyənmə/ })).toHaveAttribute('aria-pressed', 'true')
    expect(liked).toBe(true)
  })
})

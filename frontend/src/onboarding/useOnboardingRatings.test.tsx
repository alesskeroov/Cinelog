import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import type { MyLogDto, TitleSummaryDto } from '@/api/types'
import { server } from '@/test/server'
import { useOnboardingRatings } from './useOnboardingRatings'

const movie: TitleSummaryDto = { tmdbId: 27205, mediaType: 'Movie', name: 'Inception', releaseYear: 2010, posterPath: null }
const show: TitleSummaryDto = { tmdbId: 46260, mediaType: 'TvShow', name: 'Naruto', releaseYear: 2002, posterPath: null }

const log = (overrides: Partial<MyLogDto> = {}): MyLogDto => ({
  id: 'l1', titleId: 't-movie', tmdbId: 27205, mediaType: 'Movie', watchedOn: '2026-11-01', rating: 4, review: 'Əla',
  containsSpoilers: false, isRewatch: false, createdAt: '2026-11-01T10:00:00Z', updatedAt: '2026-11-01T10:00:00Z', ...overrides,
})

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
)

function track() {
  const calls = { import: 0, post: 0, put: 0, del: 0, putBody: undefined as unknown, postBody: undefined as unknown }
  server.use(
    http.get('/api/titles/tmdb/:type/:id', async () => {
      calls.import++
      return HttpResponse.json({ id: 't-new' })
    }),
    http.post('/api/logs', async ({ request }) => {
      calls.post++
      calls.postBody = await request.json()
      await delay(50)
      return HttpResponse.json({ id: 'l-new' }, { status: 201 })
    }),
    http.put('/api/logs/:id', async ({ request }) => {
      calls.put++
      calls.putBody = await request.json()
      return HttpResponse.json({})
    }),
    http.delete('/api/logs/:id', () => { calls.del++; return new HttpResponse(null, { status: 204 }) }),
  )
  return calls
}

describe('useOnboardingRatings', () => {
  it('prefills_from_my_logs', () => {
    const { result } = renderHook(() => useOnboardingRatings([movie, show], [log()]), { wrapper })

    expect(result.current.cards['Movie:27205']).toMatchObject({ rating: 4, logId: 'l1' })
    expect(result.current.ratedCount).toBe(1)
  })

  it('uses_the_latest_log_for_a_title', () => {
    const logs = [log({ id: 'newer', rating: 2 }), log({ id: 'older', rating: 5 })]   // backend: yenidən köhnəyə
    const { result } = renderHook(() => useOnboardingRatings([movie], logs), { wrapper })

    expect(result.current.cards['Movie:27205']).toMatchObject({ rating: 2, logId: 'newer' })
  })

  it('first_rating_imports_and_posts', async () => {
    const calls = track()
    const { result } = renderHook(() => useOnboardingRatings([show], []), { wrapper })

    await act(() => result.current.setRating(show, 4.5))

    expect(calls.import).toBe(1)
    expect(calls.post).toBe(1)
    expect(calls.postBody).toEqual({
      titleId: 't-new', watchedOn: null, rating: 4.5, review: null, containsSpoilers: false, isRewatch: false,
    })
    expect(result.current.cards['TvShow:46260']).toMatchObject({ rating: 4.5, logId: 'l-new' })
    expect(result.current.ratedCount).toBe(1)
  })

  it('changing_rating_puts_and_keeps_other_fields', async () => {
    const calls = track()
    const { result } = renderHook(() => useOnboardingRatings([movie], [log()]), { wrapper })

    await act(() => result.current.setRating(movie, 5))

    expect(calls.post).toBe(0)
    expect(calls.put).toBe(1)
    expect(calls.putBody).toEqual({ watchedOn: '2026-11-01', rating: 5, review: 'Əla', containsSpoilers: false, isRewatch: false })
  })

  it('clearing_rating_deletes', async () => {
    const calls = track()
    const quick = log({ watchedOn: null, review: null })   // onboarding-də yaradılmış "sadə" qeyd
    const { result } = renderHook(() => useOnboardingRatings([movie], [quick]), { wrapper })

    await act(() => result.current.setRating(movie, null))

    expect(calls.del).toBe(1)
    expect(result.current.ratedCount).toBe(0)
  })

  it('ignores_changes_while_pending', async () => {
    const calls = track()
    const { result } = renderHook(() => useOnboardingRatings([show], []), { wrapper })

    await act(async () => {
      const first = result.current.setRating(show, 3)
      const second = result.current.setRating(show, 4)
      await Promise.all([first, second])
    })

    expect(calls.post).toBe(1)
    expect(calls.put).toBe(0)
    await waitFor(() => expect(result.current.cards['TvShow:46260'].rating).toBe(3))
  })

  it('reverts_and_reports_error_on_failure', async () => {
    server.use(http.get('/api/titles/tmdb/:type/:id', () => HttpResponse.json({ status: 503 }, { status: 503 })))
    const { result } = renderHook(() => useOnboardingRatings([show], []), { wrapper })

    await act(() => result.current.setRating(show, 4))

    expect(result.current.cards['TvShow:46260']).toMatchObject({ rating: null, logId: null })
    expect(result.current.cards['TvShow:46260'].error).toBeTruthy()
  })

  it('clearing_keeps_a_log_with_review_or_date', async () => {
    const calls = track()
    const { result } = renderHook(() => useOnboardingRatings([movie], [log()]), { wrapper })   // rəyi və tarixi var

    await act(() => result.current.setRating(movie, null))

    expect(calls.del).toBe(0)
    expect(calls.put).toBe(1)
    expect(calls.putBody).toEqual({ watchedOn: '2026-11-01', rating: null, review: 'Əla', containsSpoilers: false, isRewatch: false })
    expect(result.current.ratedCount).toBe(0)
    expect(result.current.cards['Movie:27205'].logId).toBe('l1')
  })
})

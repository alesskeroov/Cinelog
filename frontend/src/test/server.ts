import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'

/**
 * Testlərdə real backend-in yerinə: hər test öz cavablarını server.use(...) ilə verir.
 * Standart cavablar: film səhifəsinin hər testdə maraqlı olmayan əlavə sorğuları.
 */
export const server = setupServer(
  http.get('/api/titles/:id/details', () => HttpResponse.json({
    imdbId: null, runtimeMinutes: null, genres: [], countryCodes: [], languageCodes: [],
    directors: [], cast: [], crew: [], imdb: null,
  })),
  http.get('/api/titles/:id/stats', () => HttpResponse.json({ averageRating: null, ratingCount: 0, watchedCount: 0, distribution: Array(10).fill(0) })),
  http.get('/api/titles/:id/reviews', () => HttpResponse.json({ items: [], page: 1, hasMore: false })),
  http.get('/api/me/counts', () => HttpResponse.json({ pendingRequests: 0, unreadMessages: 0, unreadNotifications: 0 })),
  http.get('/api/feed', () => HttpResponse.json({ items: [], page: 1, hasMore: false })),
  http.get('/api/matches', () => HttpResponse.json({ items: [], page: 1, hasMore: false })),
  http.get('/api/titles/popular', () => HttpResponse.json([])),
  http.get('/api/titles/onboarding', () => HttpResponse.json([])),
  http.get('/api/titles/now-playing', () => HttpResponse.json([])),
  http.get('/api/titles/discover', () => HttpResponse.json({ items: [], page: 1, hasMore: false })),
  http.get('/api/logs/me', () => HttpResponse.json([])),
  http.get('/api/me/watchlist/:titleId', () => HttpResponse.json({ inWatchlist: false })),
  http.get('/api/me/lists', () => HttpResponse.json([])),
  http.get('/api/conversations/:id/match', () => HttpResponse.json({ percent: null, sharedCount: 0, titles: [] })),
)

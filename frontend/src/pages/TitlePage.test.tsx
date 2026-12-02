import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '@/test/server'
import { renderApp } from '@/test/render'

const title = (overrides: Record<string, unknown> = {}) => ({
  id: 't1', tmdbId: 46260, mediaType: 'TvShow', name: 'Naruto', originalName: 'ナルト', overview: 'Ninja.',
  releaseYear: 2002, posterPath: null, backdropPath: null, isAnime: true, ...overrides,
})

describe('TitlePage', () => {
  it('shows title details with anime badge', async () => {
    server.use(http.get('/api/titles/t1', () => HttpResponse.json(title())))
    renderApp('/titles/t1')

    expect(await screen.findByRole('heading', { name: 'Naruto' })).toBeInTheDocument()
    expect(screen.getByText('Anime')).toBeInTheDocument()
    expect(screen.getByText('Ninja.')).toBeInTheDocument()
  })

  it('hides anime badge for non-anime', async () => {
    server.use(http.get('/api/titles/t1', () => HttpResponse.json(title({ isAnime: false }))))
    renderApp('/titles/t1')

    await screen.findByRole('heading', { name: 'Naruto' })
    expect(screen.queryByText('Anime')).not.toBeInTheDocument()
  })

  it('sends guest to login with next from the action panel', async () => {
    server.use(http.get('/api/titles/t1', () => HttpResponse.json(title())))
    renderApp('/titles/t1')

    await userEvent.setup().click(await screen.findByRole('link', { name: 'Qeyd etmək üçün daxil ol' }))

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/login?next=%2Ftitles%2Ft1'))
  })

  it('shows not found message', async () => {
    server.use(http.get('/api/titles/t1', () => HttpResponse.json({ status: 404, detail: 'Başlıq tapılmadı.' }, { status: 404 })))
    renderApp('/titles/t1')

    expect(await screen.findByText('Başlıq tapılmadı.')).toBeInTheDocument()
  })

  it('shows director, genres, cast, Cinelog and IMDb ratings', async () => {
    server.use(
      http.get('/api/titles/t1', () => HttpResponse.json(title({ mediaType: 'Movie', isAnime: false }))),
      http.get('/api/titles/t1/details', () => HttpResponse.json({
        imdbId: 'tt15239678', runtimeMinutes: 166, genres: [{ id: 878, name: 'Science Fiction' }, { id: 1, name: 'Unknown' }],
        countryCodes: ['US'], languageCodes: ['en'],
        directors: [{ personId: 1, name: 'Denis Villeneuve', role: 'Director', profilePath: null }],
        cast: [{ personId: 2, name: 'Zendaya', role: 'Chani', profilePath: null }],
        crew: [{ personId: 3, name: 'Hans Zimmer', role: 'Original Music Composer', profilePath: null }],
        imdb: { rating: 8.5, votes: 640123 },
      })),
      http.get('/api/titles/t1/stats', () => HttpResponse.json({ averageRating: 4.3, ratingCount: 12, watchedCount: 20, distribution: [0, 0, 0, 0, 0, 1, 2, 3, 4, 2] })),
    )
    renderApp('/titles/t1')
    const user = userEvent.setup()

    expect(await screen.findByText('Denis Villeneuve')).toBeInTheDocument()
    expect(screen.getByText('166 dəq')).toBeInTheDocument()
    expect(screen.getByText('Elmi-fantastika')).toBeInTheDocument()   // id ilə tərcümə
    expect(screen.getByText('Unknown')).toBeInTheDocument()           // tərcümə yoxdursa TMDB adı
    expect(screen.getByText(/^4\.3/)).toBeInTheDocument()
    expect(screen.getByText(/^8\.5/)).toBeInTheDocument()
    expect(screen.getByText('640K səs')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /IMDb/ })).toHaveAttribute('href', 'https://www.imdb.com/title/tt15239678/')
    expect(screen.getByRole('tab', { name: 'Aktyorlar' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('Zendaya')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Heyət' }))
    expect(screen.getByText('Bəstəkar')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Detallar' }))
    expect(screen.getByText('Amerika Birləşmiş Ştatları')).toBeInTheDocument()
  })

  it('shows IMDb placeholder when id is known but rating is missing', async () => {
    server.use(
      http.get('/api/titles/t1', () => HttpResponse.json(title())),
      http.get('/api/titles/t1/details', () => HttpResponse.json({
        imdbId: 'tt0409591', runtimeMinutes: null, genres: [], countryCodes: [], languageCodes: [],
        directors: [], cast: [], crew: [], imdb: null,
      })),
    )
    renderApp('/titles/t1')

    expect(await screen.findByText('Reytinq yoxdur')).toBeInTheDocument()
    expect(screen.getByText('Hələ qiymət yoxdur')).toBeInTheDocument()
  })

  it('hides IMDb block when title has no IMDb id', async () => {
    server.use(http.get('/api/titles/t1', () => HttpResponse.json(title())))
    renderApp('/titles/t1')

    expect(await screen.findByText('Hələ qiymət yoxdur')).toBeInTheDocument()
    expect(screen.queryByText('IMDb', { selector: 'span' })).not.toBeInTheDocument()
  })
})

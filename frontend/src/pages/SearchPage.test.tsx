import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '@/test/server'
import { renderApp } from '@/test/render'

const item = (tmdbId: number, name: string, mediaType = 'Movie') =>
  ({ tmdbId, mediaType, name, releaseYear: 2002, posterPath: null })

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

async function typeQuery(text: string) {
  const user = userEvent.setup()
  await user.type(await screen.findByRole('searchbox'), text)
}

describe('SearchPage', () => {
  it('does_not_search_below_two_chars', async () => {
    let requests = 0
    server.use(http.get('/api/titles/search', () => { requests++; return HttpResponse.json([]) }))
    renderApp('/search')

    await typeQuery('a')
    await wait(600)

    expect(requests).toBe(0)
  })

  it('debounces_and_sends_one_request', async () => {
    const queries: string[] = []
    server.use(http.get('/api/titles/search', ({ request }) => {
      queries.push(new URL(request.url).searchParams.get('q')!)
      return HttpResponse.json([item(1, 'Naruto')])
    }))
    renderApp('/search')

    await typeQuery('nar')

    expect(await screen.findByText('Naruto')).toBeInTheDocument()
    expect(queries).toEqual(['nar'])
  })

  it('shows_only_latest_results', async () => {
    server.use(http.get('/api/titles/search', async ({ request }) => {
      const q = new URL(request.url).searchParams.get('q')
      if (q === 'nar') {
        await delay(800)
        return HttpResponse.json([item(2, 'Narnia')])
      }
      return HttpResponse.json([item(1, 'Naruto Shippuden')])
    }))
    renderApp('/search')

    await typeQuery('nar')
    await wait(450)               // "nar" sorğusu getdi və gecikir
    await typeQuery('uto')

    expect(await screen.findByText('Naruto Shippuden')).toBeInTheDocument()
    await wait(600)               // gecikən "nar" cavabı da gəldi
    expect(screen.queryByText('Narnia')).not.toBeInTheDocument()
  })

  it.each([
    [503, 'Film xidməti hazırda əlçatan deyil.'],
    [429, 'Çox sorğu, bir az gözləyin.'],
  ])('shows_message_on_%i', async (status, message) => {
    server.use(http.get('/api/titles/search', () => HttpResponse.json({ status }, { status })))
    renderApp('/search')

    await typeQuery('naruto')

    expect(await screen.findByText(message)).toBeInTheDocument()
  })

  it('click_result_imports_and_navigates', async () => {
    let imported = ''
    server.use(
      http.get('/api/titles/search', () => HttpResponse.json([item(46260, 'Naruto', 'TvShow')])),
      http.get('/api/titles/tmdb/:type/:id', ({ params }) => {
        imported = `${params.type}/${params.id}`
        return HttpResponse.json({
          id: 'title-1', tmdbId: 46260, mediaType: 'TvShow', name: 'Naruto', originalName: null, overview: null,
          releaseYear: 2002, posterPath: null, backdropPath: null, isAnime: true,
        })
      }),
      http.get('/api/titles/title-1', () => HttpResponse.json({
        id: 'title-1', tmdbId: 46260, mediaType: 'TvShow', name: 'Naruto', originalName: null, overview: null,
        releaseYear: 2002, posterPath: null, backdropPath: null, isAnime: true,
      })),
    )
    renderApp('/search')
    await typeQuery('naruto')

    // 400 ms debounce + sorğu + idxal: yüklü maşında standart 1 san. gözləmə çatmır (qeyri-sabit test idi)
    await userEvent.setup().click(await screen.findByRole('button', { name: /Naruto/ }, { timeout: 3000 }))

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/titles/title-1'), { timeout: 3000 })
    expect(imported).toBe('tv/46260')
  })

  it('restores_query_from_url', async () => {
    server.use(http.get('/api/titles/search', () => HttpResponse.json([item(1, 'Naruto')])))
    renderApp('/search?q=naruto')

    expect(await screen.findByText('Naruto')).toBeInTheDocument()
    expect(screen.getByRole('searchbox')).toHaveValue('naruto')
  })

  it('browses with filters when the box is empty and keeps them in the url', async () => {
    const urls: URLSearchParams[] = []
    server.use(http.get('/api/titles/discover', ({ request }) => {
      urls.push(new URL(request.url).searchParams)
      return HttpResponse.json({ items: [{ ...item(7, 'Stalker'), tmdbRating: 8.1 }], page: 1, hasMore: false })
    }))
    renderApp('/search')
    const user = userEvent.setup()

    expect(await screen.findByText('Stalker')).toBeInTheDocument()
    expect(screen.getByText('8.1')).toBeInTheDocument()

    await user.selectOptions(screen.getByRole('combobox', { name: 'Janr' }), 'Elmi-fantastika')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Dövr' }), '1970-ci illər')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Reytinq' }), '8+')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Sırala' }), 'Ən yüksək reytinq')

    await waitFor(() => {
      const last = urls.at(-1)!
      const seen: Record<string, string> = {}
      last.forEach((v, k) => { seen[k] = v })
      expect(seen).toEqual({ type: 'movie', sort: 'rating', page: '1', genre: '878', decade: '1970', minRating: '8' })
    })
    expect(screen.getByTestId('location')).toHaveTextContent('genre=878')
  })

  it('switching to tv drops a movie-only genre', async () => {
    let last: URLSearchParams | undefined
    server.use(http.get('/api/titles/discover', ({ request }) => {
      last = new URL(request.url).searchParams
      return HttpResponse.json({ items: [], page: 1, hasMore: false })
    }))
    renderApp('/search?genre=28')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('radio', { name: 'Seriallar' }))

    await waitFor(() => expect(last?.get('type')).toBe('tv'))
    expect(last?.get('genre')).toBeNull()
  })

  it('pages through browse results and resets to page 1 when a filter changes', async () => {
    server.use(http.get('/api/titles/discover', ({ request }) => {
      const page = Number(new URL(request.url).searchParams.get('page'))
      return HttpResponse.json({ items: [item(page * 10, `Film ${page}`)], page, hasMore: page < 3 })
    }))
    renderApp('/search')
    const user = userEvent.setup()

    expect(await screen.findByText('Film 1')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Əvvəlki səhifə' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Növbəti səhifə' }))
    expect(await screen.findByText('Film 2')).toBeInTheDocument()
    expect(screen.queryByText('Film 1')).not.toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('page=2')
    expect(screen.getByRole('button', { name: 'Səhifə 2' })).toHaveAttribute('aria-current', 'page')

    await user.click(screen.getByRole('button', { name: 'Səhifə 3' }))
    expect(await screen.findByText('Film 3')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Növbəti səhifə' })).toBeDisabled()

    await user.selectOptions(screen.getByRole('combobox', { name: 'Sırala' }), 'Ən yüksək reytinq')
    expect(await screen.findByText('Film 1')).toBeInTheDocument()
    expect(screen.getByTestId('location')).not.toHaveTextContent('page=')
  })

  it('opens the page number from the url', async () => {
    server.use(http.get('/api/titles/discover', ({ request }) => {
      const page = Number(new URL(request.url).searchParams.get('page'))
      return HttpResponse.json({ items: [item(page, `Film ${page}`)], page, hasMore: true })
    }))
    renderApp('/search?page=4')

    expect(await screen.findByText('Film 4')).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('page=4')
  })
})

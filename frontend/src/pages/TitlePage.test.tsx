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

  it('sends guest to login with next on log click', async () => {
    server.use(http.get('/api/titles/t1', () => HttpResponse.json(title())))
    renderApp('/titles/t1')

    await userEvent.setup().click(await screen.findByRole('button', { name: 'Qeyd et' }))

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/login?next=%2Ftitles%2Ft1'))
  })

  it('shows not found message', async () => {
    server.use(http.get('/api/titles/t1', () => HttpResponse.json({ status: 404, detail: 'Başlıq tapılmadı.' }, { status: 404 })))
    renderApp('/titles/t1')

    expect(await screen.findByText('Başlıq tapılmadı.')).toBeInTheDocument()
  })
})

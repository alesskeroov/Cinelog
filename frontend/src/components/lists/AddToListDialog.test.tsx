import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '@/test/server'
import { renderApp } from '@/test/render'

const title = { id: 't1', tmdbId: 1, mediaType: 'Movie', name: 'Dune', originalName: null, overview: null,
  releaseYear: 2024, posterPath: null, backdropPath: null, isAnime: false }

const options = [
  { id: 'l1', name: 'Sci-fi', isPublic: true, filmCount: 3, containsTitle: true },
  { id: 'l2', name: 'Gizli', isPublic: false, filmCount: 0, containsTitle: false },
]

async function openDialog() {
  renderApp('/titles/t1', { loggedIn: true })
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: 'Siyahıya əlavə et' }))
  return user
}

describe('AddToListDialog', () => {
  it('checks lists that already contain the title', async () => {
    server.use(
      http.get('/api/titles/t1', () => HttpResponse.json(title)),
      http.get('/api/me/lists', () => HttpResponse.json(options)),
    )
    await openDialog()

    expect(await screen.findByRole('checkbox', { name: /Sci-fi/ })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: /Gizli/ })).not.toBeChecked()
  })

  it('adds the title when an unchecked list is ticked', async () => {
    let body: unknown
    server.use(
      http.get('/api/titles/t1', () => HttpResponse.json(title)),
      http.get('/api/me/lists', () => HttpResponse.json(options)),
      http.post('/api/lists/l2/items', async ({ request }) => { body = await request.json(); return new HttpResponse(null, { status: 204 }) }),
    )
    const user = await openDialog()

    await user.click(await screen.findByRole('checkbox', { name: /Gizli/ }))

    await waitFor(() => expect(body).toEqual({ titleId: 't1' }))
  })

  it('creates a new list containing the title', async () => {
    let body: { name: string; isPublic: boolean; items: { titleId: string }[] } | undefined
    server.use(
      http.get('/api/titles/t1', () => HttpResponse.json(title)),
      http.post('/api/lists', async ({ request }) => {
        body = await request.json() as typeof body
        return HttpResponse.json({ id: 'l3' }, { status: 201 })
      }),
    )
    const user = await openDialog()

    await user.type(await screen.findByLabelText('Yeni siyahının adı'), 'Həftəsonu')
    await user.click(screen.getByRole('button', { name: 'Yarat və əlavə et' }))

    await waitFor(() => expect(body).toBeDefined())
    expect(body!.name).toBe('Həftəsonu')
    expect(body!.isPublic).toBe(true)
    expect(body!.items[0].titleId).toBe('t1')
  })
})

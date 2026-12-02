import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '@/test/server'
import { renderApp } from '@/test/render'

const ref = (id: string, name: string) => ({ id, tmdbId: 1, mediaType: 'Movie', name, posterPath: null, releaseYear: 2000, backdropPath: null })

const detail = {
  id: 'l1', name: 'Top', description: null, isPublic: true, isMine: true, version: 3,
  owner: { userName: 'aysel', displayName: 'Aysel', avatarUrl: null },
  items: [
    { position: 1, title: ref('t1', 'Birinci'), note: null },
    { position: 2, title: ref('t2', 'İkinci'), note: 'Əla' },
  ],
  createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z',
}

function openEditor() {
  server.use(http.get('/api/lists/l1', () => HttpResponse.json(detail)))
  renderApp('/lists/l1/edit', { loggedIn: true })
}

describe('ListEditorPage', () => {
  it('moves a row down and sends items in new order on save', async () => {
    let body: { items: { titleId: string; note: string | null }[]; version: number } | undefined
    server.use(http.put('/api/lists/l1', async ({ request }) => {
      body = await request.json() as typeof body
      return HttpResponse.json(detail)
    }))
    openEditor()
    const user = userEvent.setup()

    await user.click((await screen.findAllByRole('button', { name: 'Aşağı' }))[0])
    await user.click(screen.getByRole('button', { name: 'Yadda saxla' }))

    await waitFor(() => expect(body).toBeDefined())
    expect(body!.items.map(i => i.titleId)).toEqual(['t2', 't1'])
    expect(body!.items[0].note).toBe('Əla')
    expect(body!.version).toBe(3)
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/lists/l1'))
  })

  it('keeps unsaved edits when the list is refetched in the background', async () => {
    let body: { items: { titleId: string }[]; version: number } | undefined
    let gets = 0
    server.use(
      http.get('/api/lists/l1', () => HttpResponse.json(++gets === 1 ? detail : { ...detail, version: 4 })),
      http.put('/api/lists/l1', async ({ request }) => { body = await request.json() as typeof body; return HttpResponse.json(detail) }),
    )
    renderApp('/lists/l1/edit', { loggedIn: true })
    const user = userEvent.setup()

    await user.click((await screen.findAllByRole('button', { name: 'Aşağı' }))[0])
    // Şəbəkə qayıdanda TanStack Query sorğunu yeniləyir (refetchOnReconnect)
    window.dispatchEvent(new Event('offline'))
    window.dispatchEvent(new Event('online'))
    await waitFor(() => expect(gets).toBeGreaterThan(1))
    await user.click(screen.getByRole('button', { name: 'Yadda saxla' }))

    await waitFor(() => expect(body).toBeDefined())
    expect(body!.items.map(i => i.titleId)).toEqual(['t2', 't1'])
    expect(body!.version).toBe(3)
  })

  it('asks before leaving through an in-app link with unsaved edits', async () => {
    openEditor()
    const user = userEvent.setup()

    await user.click((await screen.findAllByRole('button', { name: 'Aşağı' }))[0])
    await user.click(screen.getAllByRole('link', { name: 'Siyahılar' })[0])

    expect(await screen.findByText('Dəyişikliklər saxlanmasın?')).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/lists/l1/edit')
    await user.click(screen.getByRole('button', { name: 'Çıx' }))
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/lists$/))
  })

  it('shows reload prompt on 409', async () => {
    server.use(http.put('/api/lists/l1', () =>
      HttpResponse.json({ status: 409, detail: 'Siyahı başqa yerdə dəyişib.' }, { status: 409 })))
    openEditor()
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Yadda saxla' }))

    expect(await screen.findByText('Siyahı başqa yerdə dəyişib. Dəyişikliklərin saxlanmadı.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Yenidən yüklə' })).toBeInTheDocument()
  })

  it('blocks save when name is empty', async () => {
    let called = false
    server.use(http.put('/api/lists/l1', () => { called = true; return HttpResponse.json(detail) }))
    openEditor()
    const user = userEvent.setup()

    await user.clear(await screen.findByLabelText('Ad'))
    await user.click(screen.getByRole('button', { name: 'Yadda saxla' }))

    expect(await screen.findByText('Siyahının adı boş ola bilməz.')).toBeInTheDocument()
    expect(called).toBe(false)
  })
})

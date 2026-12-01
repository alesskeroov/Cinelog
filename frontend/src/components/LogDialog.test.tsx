import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '@/test/server'
import { renderApp } from '@/test/render'

const title = {
  id: 't1', tmdbId: 1, mediaType: 'Movie', name: 'Stalker', originalName: null, overview: null,
  releaseYear: 1979, posterPath: null, backdropPath: null, isAnime: false,
}
const myLog = {
  id: 'l1', titleId: 't1', tmdbId: 1, mediaType: 'Movie', watchedOn: '2026-11-30', rating: 3, review: 'Yaxşı',
  containsSpoilers: false, isRewatch: false, createdAt: '2026-11-30T10:00:00Z', updatedAt: '2026-11-30T10:00:00Z',
}

function setup(logs: unknown[] = []) {
  let current = logs
  server.use(
    http.get('/api/titles/t1', () => HttpResponse.json(title)),
    http.get('/api/logs/me', () => HttpResponse.json(current)),
  )
  renderApp('/titles/t1', { loggedIn: true })
  return { setLogs: (next: unknown[]) => { current = next } }
}

describe('LogDialog', () => {
  it('posts a new log without date by default', async () => {
    let body: unknown
    setup()
    server.use(http.post('/api/logs', async ({ request }) => {
      body = await request.json()
      return HttpResponse.json({ ...myLog, rating: 4.5, review: null, watchedOn: null }, { status: 201 })
    }))
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Qeyd et' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: '4.5 ulduz' }))
    await user.click(within(dialog).getByRole('button', { name: 'Yadda saxla' }))

    await waitFor(() => expect(body).toEqual({
      titleId: 't1', watchedOn: null, rating: 4.5, review: null, containsSpoilers: false, isRewatch: false,
    }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('sends only one POST on double click', async () => {
    let posts = 0
    setup()
    server.use(http.post('/api/logs', async () => {
      posts++
      await delay(200)
      return HttpResponse.json(myLog, { status: 201 })
    }))
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Qeyd et' }))
    const save = within(await screen.findByRole('dialog')).getByRole('button', { name: 'Yadda saxla' })
    await user.dblClick(save)

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(posts).toBe(1)
  })

  it('edits with PUT sending all fields', async () => {
    let body: unknown
    setup([myLog])
    server.use(http.put('/api/logs/l1', async ({ request }) => {
      body = await request.json()
      return HttpResponse.json(myLog)
    }))
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Dəyiş' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: '5 ulduz' }))
    await user.click(within(dialog).getByRole('button', { name: 'Yadda saxla' }))

    await waitFor(() => expect(body).toEqual({
      watchedOn: '2026-11-30', rating: 5, review: 'Yaxşı', containsSpoilers: false, isRewatch: false,
    }))
  })

  it('shows server validation error', async () => {
    setup()
    server.use(http.post('/api/logs', () => HttpResponse.json(
      { status: 400, title: 'Məlumatlar düzgün deyil.', detail: 'İzləmə tarixi gələcəkdə ola bilməz.' }, { status: 400 })))
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Qeyd et' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Yadda saxla' }))

    expect(await screen.findByText('İzləmə tarixi gələcəkdə ola bilməz.')).toBeInTheDocument()
  })
})

describe('LogDialog compact layout', () => {
  it('shows only the rating question first, details behind chips', async () => {
    setup()
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Qeyd et' }))
    const dialog = await screen.findByRole('dialog')

    expect(within(dialog).getByText('Necə idi?')).toBeInTheDocument()
    expect(within(dialog).getByText('Stalker')).toBeInTheDocument()
    expect(within(dialog).queryByLabelText('Rəy')).not.toBeInTheDocument()
    expect(within(dialog).queryByLabelText('İzləmə tarixi')).not.toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Rəy əlavə et' }))
    expect(within(dialog).getByLabelText('Rəy')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Tarix' }))
    expect(within(dialog).getByLabelText('İzləmə tarixi')).toBeInTheDocument()
  })

  it('sends toggles, review and date from chips', async () => {
    let body: Record<string, unknown> = {}
    setup()
    server.use(http.post('/api/logs', async ({ request }) => {
      body = (await request.json()) as Record<string, unknown>
      return HttpResponse.json(myLog, { status: 201 })
    }))
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Qeyd et' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: '4 ulduz' }))
    const rewatch = within(dialog).getByRole('button', { name: 'Yenidən baxış' })
    await user.click(rewatch)
    expect(rewatch).toHaveAttribute('aria-pressed', 'true')
    await user.click(within(dialog).getByRole('button', { name: 'Spoiler' }))
    await user.click(within(dialog).getByRole('button', { name: 'Rəy əlavə et' }))
    await user.type(within(dialog).getByLabelText('Rəy'), '  Klassika  ')
    await user.click(within(dialog).getByRole('button', { name: 'Tarix' }))
    const date = within(dialog).getByLabelText('İzləmə tarixi')
    await user.clear(date)
    await user.type(date, '2026-11-20')
    await user.click(within(dialog).getByRole('button', { name: 'Yadda saxla' }))

    await waitFor(() => expect(body).toEqual({
      titleId: 't1', watchedOn: '2026-11-20', rating: 4, review: 'Klassika', containsSpoilers: true, isRewatch: true,
    }))
  })

  it('hiding the date chip sends no date', async () => {
    let body: Record<string, unknown> = {}
    setup()
    server.use(http.post('/api/logs', async ({ request }) => {
      body = (await request.json()) as Record<string, unknown>
      return HttpResponse.json(myLog, { status: 201 })
    }))
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Qeyd et' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Tarix' }))
    await user.click(within(dialog).getByRole('button', { name: 'Tarix' }))
    await user.click(within(dialog).getByRole('button', { name: 'Yadda saxla' }))

    await waitFor(() => expect(body.watchedOn).toBeNull())
  })

  it('opens existing details expanded when editing', async () => {
    setup([myLog])
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Dəyiş' }))
    const dialog = await screen.findByRole('dialog')

    expect(within(dialog).getByLabelText('Rəy')).toHaveValue('Yaxşı')
    expect(within(dialog).getByLabelText('İzləmə tarixi')).toHaveValue('2026-11-30')
  })
})

describe('MyLogsList', () => {
  it('deletes after confirmation and refreshes', async () => {
    let deleted = false
    const { setLogs } = setup([myLog])
    server.use(http.delete('/api/logs/l1', () => {
      deleted = true
      setLogs([])
      return new HttpResponse(null, { status: 204 })
    }))
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Sil' }))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Sil' }))

    await waitFor(() => expect(deleted).toBe(true))
    await waitFor(() => expect(screen.queryByText('Yaxşı')).not.toBeInTheDocument())
  })

  it('does not delete on cancel', async () => {
    let deleted = false
    setup([myLog])
    server.use(http.delete('/api/logs/l1', () => { deleted = true; return new HttpResponse(null, { status: 204 }) }))
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Sil' }))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Ləğv et' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(deleted).toBe(false)
    expect(screen.getByText('Yaxşı')).toBeInTheDocument()
  })
})

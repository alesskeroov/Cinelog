import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { NotificationDto } from '@/api/types'
import { renderApp } from '@/test/render'
import { server } from '@/test/server'

const notification = (overrides: Partial<NotificationDto> = {}): NotificationDto => ({
  id: 'n1', type: 'newFollower', conversationId: null, createdAt: '2026-12-02T10:00:00Z', isRead: false,
  actor: { userName: 'nigar', displayName: 'Nigar', avatarUrl: null, isFollowing: false }, ...overrides,
})

function serve(items: NotificationDto[]) {
  let readAll = 0
  server.use(
    http.get('/api/notifications', () => HttpResponse.json({ items, page: 1, hasMore: false })),
    http.post('/api/notifications/read-all', () => { readAll++; return new HttpResponse(null, { status: 204 }) }),
  )
  return { readAllCalls: () => readAll }
}

describe('NotificationsPage', () => {
  it('renders follower notification with follow back', async () => {
    serve([notification()])
    renderApp('/notifications', { loggedIn: true })

    expect(await screen.findByText(/səni izləməyə başladı/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Geri izlə/ })).toBeInTheDocument()
  })

  it('hides follow back when already following', async () => {
    serve([notification({ actor: { userName: 'nigar', displayName: 'Nigar', avatarUrl: null, isFollowing: true } })])
    renderApp('/notifications', { loggedIn: true })

    expect(await screen.findByText(/səni izləməyə başladı/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Geri izlə/ })).not.toBeInTheDocument()
  })

  it('request accepted links to conversation', async () => {
    serve([notification({ id: 'n2', type: 'requestAccepted', conversationId: 'c9' })])
    renderApp('/notifications', { loggedIn: true })

    const link = await screen.findByRole('link', { name: /mesaj sorğunu qəbul etdi/ })
    expect(link).toHaveAttribute('href', '/messages/c9')
  })

  it('marks all read on open', async () => {
    const api = serve([notification()])
    renderApp('/notifications', { loggedIn: true })

    await screen.findByText(/səni izləməyə başladı/)
    await waitFor(() => expect(api.readAllCalls()).toBe(1))
  })

  it('on return, marks read only after the fresh list arrived', async () => {
    const events: string[] = []
    let items = [notification()]
    server.use(
      http.get('/api/notifications', async () => {
        const snapshot = items
        await new Promise(r => setTimeout(r, 50))   // yavaş şəbəkə: köhnə keş əvvəl göstərilir
        events.push(`list:${snapshot.length}`)
        return HttpResponse.json({ items: snapshot, page: 1, hasMore: false })
      }),
      http.post('/api/notifications/read-all', () => { events.push('read-all'); return new HttpResponse(null, { status: 204 }) }),
    )
    renderApp('/notifications', { loggedIn: true })
    const user = userEvent.setup()
    await waitFor(() => expect(events).toEqual(['list:1', 'read-all']))

    await user.click(screen.getAllByRole('link', { name: 'Lent' })[0])
    items = [notification({ id: 'n2', actor: { userName: 'kamal', displayName: 'Kamal', avatarUrl: null, isFollowing: false } }), ...items]
    await user.click(screen.getAllByRole('link', { name: 'Bildirişlər' })[0])

    expect(await screen.findByText('Kamal')).toBeInTheDocument()
    await waitFor(() => expect(events).toEqual(['list:1', 'read-all', 'list:2', 'read-all']))
  })

  it('shows empty state', async () => {
    serve([])
    renderApp('/notifications', { loggedIn: true })

    expect(await screen.findByText('Hələ bildiriş yoxdur.')).toBeInTheDocument()
  })
})

describe('NotificationsBell', () => {
  it('opens a small panel instead of navigating, marks read and links to the full page', async () => {
    const api = serve([notification()])
    renderApp('/', { loggedIn: true })
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Bildirişlər' }))
    const panel = await screen.findByRole('dialog', { name: 'Bildirişlər' })
    expect(await within(panel).findByText(/səni izləməyə başladı/)).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/)
    await waitFor(() => expect(api.readAllCalls()).toBe(1))

    await user.click(within(panel).getByRole('link', { name: 'Hamısına bax' }))
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/notifications'))
    expect(screen.queryByRole('dialog', { name: 'Bildirişlər' })).not.toBeInTheDocument()
  })
})

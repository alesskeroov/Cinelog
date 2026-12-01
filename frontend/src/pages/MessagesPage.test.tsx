import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { ConversationDto } from '@/api/types'
import { conversation, message } from '@/test/fixtures/chat'
import { renderApp } from '@/test/render'
import { server } from '@/test/server'

function serve(conv: ConversationDto, { inbox = [conv], requests = [] as ConversationDto[], messages = [message('m1', 'Salam!', false)] } = {}) {
  server.use(
    http.get('/api/conversations', ({ request }) =>
      HttpResponse.json(new URL(request.url).searchParams.get('box') === 'requests' ? requests : inbox)),
    http.get(`/api/conversations/${conv.id}`, () => HttpResponse.json(conv)),
    http.get(`/api/conversations/${conv.id}/messages`, () => HttpResponse.json(messages)),
    http.post(`/api/conversations/${conv.id}/read`, () => new HttpResponse(null, { status: 204 })),
  )
}

describe('MessagesPage', () => {
  it('lists conversations with unread badge and request tab count', async () => {
    serve(conversation({ unread: 2 }), { requests: [conversation({ id: 'c2', status: 'Request', isInitiator: false })] })
    server.use(http.get('/api/me/counts', () => HttpResponse.json({ pendingRequests: 1, unreadMessages: 2 })))
    renderApp('/messages', { loggedIn: true })

    const item = await screen.findByRole('link', { name: /Nigar/ })
    expect(item).toHaveAttribute('href', '/messages/c1')
    expect(within(item).getByText('2')).toBeInTheDocument()
    expect(await screen.findByRole('tab', { name: 'Sorğular 1' })).toBeInTheDocument()
  })

  it('opens a conversation, marks it read and sends a message', async () => {
    let read = false
    let sent: unknown
    serve(conversation())
    server.use(
      http.post('/api/conversations/c1/read', () => { read = true; return new HttpResponse(null, { status: 204 }) }),
      http.post('/api/conversations/c1/messages', async ({ request }) => {
        sent = await request.json()
        return HttpResponse.json(message('m2', 'Yaxşıyam', true), { status: 201 })
      }),
    )
    renderApp('/messages/c1', { loggedIn: true })
    const user = userEvent.setup()

    expect(await screen.findByText('Salam!')).toBeInTheDocument()
    await waitFor(() => expect(read).toBe(true))

    await user.type(screen.getByRole('textbox', { name: 'Mesaj' }), 'Yaxşıyam{Enter}')

    await waitFor(() => expect(sent).toEqual({ body: 'Yaxşıyam' }))
    expect(await screen.findByText('Yaxşıyam')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Mesaj' })).toHaveValue('')
  })

  it('recipient sees request banner and can delete it', async () => {
    let declined = false
    const req = conversation({ status: 'Request', isInitiator: false })
    serve(req, { inbox: [], requests: [req] })
    server.use(http.delete('/api/conversations/c1', () => { declined = true; return new HttpResponse(null, { status: 204 }) }))
    renderApp('/messages/c1', { loggedIn: true })

    expect(await screen.findByText('Nigar sənə yazmaq istəyir. Cavab yazsan, söhbət açılacaq.')).toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Sorğunu sil' }))

    await waitFor(() => expect(declined).toBe(true))
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/messages$/))
  })

  it('initiator sees remaining request messages and composer locks at zero', async () => {
    serve(conversation({ status: 'Request', isInitiator: true, requestMessagesLeft: 0 }))
    renderApp('/messages/c1', { loggedIn: true })

    expect(await screen.findByText('Cavab gözlənilir · 0 mesaj qalıb')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Mesaj' })).toBeDisabled()
  })

  it('shows total count badge on the messages tab', async () => {
    serve(conversation())
    server.use(http.get('/api/me/counts', () => HttpResponse.json({ pendingRequests: 1, unreadMessages: 3 })))
    renderApp('/messages', { loggedIn: true })

    const nav = await screen.findByRole('navigation', { name: 'Əsas menyu' })
    expect(await within(nav).findByRole('link', { name: 'Mesajlar 4' })).toBeInTheDocument()
  })
})

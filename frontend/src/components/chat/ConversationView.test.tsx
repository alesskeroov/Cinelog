import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { ConversationDto, MessageDto } from '@/api/types'
import { conversation, message } from '@/test/fixtures/chat'
import { renderApp } from '@/test/render'
import { server } from '@/test/server'

function serve(conv: ConversationDto, messages: MessageDto[]) {
  server.use(
    http.get('/api/conversations', () => HttpResponse.json([conv])),
    http.get(`/api/conversations/${conv.id}`, () => HttpResponse.json(conv)),
    http.get(`/api/conversations/${conv.id}/messages`, () => HttpResponse.json(messages)),
    http.post(`/api/conversations/${conv.id}/read`, () => new HttpResponse(null, { status: 204 })),
  )
}

const follows = (a: HTMLElement, b: HTMLElement) =>
  Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

describe('ConversationView', () => {
  it('locks_composer_after_three_unanswered_request_messages', async () => {
    serve(conversation({ status: 'Request', isInitiator: true, requestMessagesLeft: 0 }), [
      message('m1', 'Bir', true), message('m2', 'İki', true), message('m3', 'Üç', true),
    ])
    renderApp('/messages/c1', { loggedIn: true })

    expect(await screen.findByText('Cavab gələnə qədər daha mesaj göndərə bilməzsən.')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Mesaj' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Göndər' })).toBeDisabled()
  })

  it('renders_unread_line_once', async () => {
    serve(conversation({ myLastReadAt: '2026-12-02T10:00:00Z' }), [
      message('m1', 'Köhnə', true, { sentAt: '2026-12-02T09:59:00Z' }),
      message('m2', 'Birinci yeni', false, { sentAt: '2026-12-02T10:01:00Z' }),
      message('m3', 'İkinci yeni', false, { sentAt: '2026-12-02T10:02:00Z' }),
    ])
    server.use(http.post('/api/conversations/c1/messages', () =>
      HttpResponse.json(message('m4', 'Cavabım', true, { sentAt: '2026-12-02T10:03:00Z' }), { status: 201 })))
    renderApp('/messages/c1', { loggedIn: true })
    const user = userEvent.setup()

    const line = await screen.findByText('2 oxunmamış mesaj')
    expect(follows(screen.getByText('Köhnə'), line)).toBe(true)
    expect(follows(line, screen.getByText('Birinci yeni'))).toBe(true)

    await user.type(screen.getByRole('textbox', { name: 'Mesaj' }), 'Cavabım{Enter}')
    expect(await screen.findByText('Cavabım')).toBeInTheDocument()
    expect(screen.getAllByText('2 oxunmamış mesaj')).toHaveLength(1)   // xətt yerində qalır
  })

  it('shows_ticks', async () => {
    serve(conversation(), [
      message('m1', 'Bir', true, { status: 'seen' }),
      message('m2', 'İki', true, { status: 'delivered' }),
      message('m3', 'Üç', true, { status: 'sent' }),
    ])
    renderApp('/messages/c1', { loggedIn: true })

    expect(await screen.findByLabelText('Görüldü')).toBeInTheDocument()
    expect(screen.getByLabelText('Çatdı')).toBeInTheDocument()
    expect(screen.getByLabelText('Göndərildi')).toBeInTheDocument()
  })

  it('shows deleted and edited messages', async () => {
    serve(conversation(), [
      message('m1', '', false, { isDeleted: true }),
      message('m2', 'Düzəldim', false, { editedAt: '2026-12-02T10:05:00Z' }),
    ])
    renderApp('/messages/c1', { loggedIn: true })

    expect(await screen.findByText('Bu mesaj silindi')).toBeInTheDocument()
    expect(screen.getByText(/redaktə olunub/)).toBeInTheDocument()
  })

  it('edit_flow', async () => {
    let edited: unknown
    serve(conversation(), [message('m1', 'Səhv', true, { sentAt: new Date().toISOString() })])
    server.use(http.patch('/api/conversations/c1/messages/m1', async ({ request }) => {
      edited = await request.json()
      return HttpResponse.json(message('m1', 'Düz', true, { editedAt: new Date().toISOString() }))
    }))
    renderApp('/messages/c1', { loggedIn: true })
    const user = userEvent.setup()

    const bubble = (await screen.findByText('Səhv')).closest('li')!
    await user.click(within(bubble).getByRole('button', { name: 'Mesaj seçimləri' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Redaktə et' }))

    const input = screen.getByRole('textbox', { name: 'Mesaj' })
    expect(input).toHaveValue('Səhv')
    expect(screen.getByText('Redaktə edilir')).toBeInTheDocument()
    await waitFor(() => expect(input).toHaveFocus())   // menyu bağlananda fokus ⋯ düyməsinə qayıtmamalıdır

    await user.clear(input)
    await user.type(input, 'Düz{Enter}')
    await waitFor(() => expect(edited).toEqual({ body: 'Düz' }))
    expect(await screen.findByText('Düz')).toBeInTheDocument()
    expect(screen.queryByText('Redaktə edilir')).not.toBeInTheDocument()
  })

  it('old messages cannot be edited, only deleted', async () => {
    let deleted = false
    serve(conversation(), [message('m1', 'Köhnə', true, { sentAt: '2020-01-01T10:00:00Z' })])
    server.use(http.delete('/api/conversations/c1/messages/m1', () => { deleted = true; return new HttpResponse(null, { status: 204 }) }))
    renderApp('/messages/c1', { loggedIn: true })
    const user = userEvent.setup()

    const bubble = (await screen.findByText('Köhnə')).closest('li')!
    await user.click(within(bubble).getByRole('button', { name: 'Mesaj seçimləri' }))
    expect(screen.queryByRole('menuitem', { name: 'Redaktə et' })).not.toBeInTheDocument()
    await user.click(await screen.findByRole('menuitem', { name: 'Sil' }))
    await user.click(await screen.findByRole('button', { name: 'Sil' }))

    await waitFor(() => expect(deleted).toBe(true))
    expect(await screen.findByText('Bu mesaj silindi')).toBeInTheDocument()
  })

  it('header shows match and shared films', async () => {
    serve(conversation(), [message('m1', 'Salam', false)])
    server.use(http.get('/api/conversations/c1/match', () => HttpResponse.json({
      percent: 87, sharedCount: 6,
      titles: [{ id: 't1', tmdbId: 1, mediaType: 'Movie', name: 'Arrival', posterPath: null, releaseYear: 2016, backdropPath: null }],
    })))
    renderApp('/messages/c1', { loggedIn: true })

    expect(await screen.findByText('87% uyğun')).toBeInTheDocument()
    // Ortaq filmlər zolağı bağlıdır — nişana basanda açılır
    expect(screen.queryByRole('link', { name: 'Arrival' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Ortaq filmləri göstər/gizlət' }))
    expect(screen.getByRole('link', { name: 'Arrival' })).toHaveAttribute('href', '/titles/t1')
    expect(screen.getByText('+5')).toBeInTheDocument()
  })
})

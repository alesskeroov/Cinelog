import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { ProfileDto } from '@/api/types'
import { conversation } from '@/test/fixtures/chat'
import { profile } from '@/test/fixtures/profile'
import { renderApp } from '@/test/render'
import { server } from '@/test/server'

function serve(p: ProfileDto) {
  server.use(
    http.get(`/api/users/${p.userName}`, () => HttpResponse.json(p)),
    http.get(`/api/users/${p.userName}/ratings`, () => HttpResponse.json({ items: [], page: 1, hasMore: false })),
    http.get('/api/conversations/:id', () => HttpResponse.json(conversation())),
    http.get('/api/conversations/:id/messages', () => HttpResponse.json([])),
    http.post('/api/conversations/:id/read', () => new HttpResponse(null, { status: 204 })),
    http.get('/api/conversations', () => HttpResponse.json([])),
  )
}

describe('Profile messaging', () => {
  it('starts a conversation in the messages section, not a dialog', async () => {
    let body: unknown
    serve(profile({ canMessage: true, conversationId: null }))
    server.use(http.post('/api/conversations', async ({ request }) => {
      body = await request.json()
      return HttpResponse.json(conversation({ id: 'new1' }), { status: 201 })
    }))
    renderApp('/u/nigar', { loggedIn: true })
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Mesaj yaz' }))
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/messages/new/nigar'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await user.type(await screen.findByRole('textbox', { name: 'Mesaj' }), 'Salam, zövqümüz çox oxşayır!')
    await user.click(screen.getByRole('button', { name: 'Göndər' }))

    await waitFor(() => expect(body).toEqual({ userName: 'nigar', body: 'Salam, zövqümüz çox oxşayır!' }))
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/messages/new1'))
  })

  it('opens existing conversation directly', async () => {
    serve(profile({ canMessage: true, conversationId: 'c9' }))
    renderApp('/u/nigar', { loggedIn: true })

    await userEvent.setup().click(await screen.findByRole('button', { name: 'Mesaj yaz' }))

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/messages/c9'))
  })

  it('hides message button when messaging is not allowed', async () => {
    serve(profile({ canMessage: false }))
    renderApp('/u/nigar', { loggedIn: true })

    await screen.findByRole('heading', { name: 'Nigar' })
    expect(screen.queryByRole('button', { name: 'Mesaj yaz' })).not.toBeInTheDocument()
  })

  it('blocks from the menu after confirmation', async () => {
    let blocked = false
    serve(profile())
    server.use(http.post('/api/users/nigar/block', () => { blocked = true; return new HttpResponse(null, { status: 204 }) }))
    renderApp('/u/nigar', { loggedIn: true })
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Daha çox' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Blokla' }))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Blokla' }))

    await waitFor(() => expect(blocked).toBe(true))
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/))
  })

  it('reports with a reason', async () => {
    let body: unknown
    serve(profile())
    server.use(http.post('/api/reports', async ({ request }) => {
      body = await request.json()
      return new HttpResponse(null, { status: 204 })
    }))
    renderApp('/u/nigar', { loggedIn: true })
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Daha çox' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Şikayət et' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('radio', { name: 'Spam' }))
    await user.type(within(dialog).getByRole('textbox'), 'Reklam göndərir')
    await user.click(within(dialog).getByRole('button', { name: 'Göndər' }))

    await waitFor(() => expect(body).toEqual({ userName: 'nigar', conversationId: null, reason: 'Spam', note: 'Reklam göndərir' }))
    expect(await screen.findByText('Şikayətin qəbul olundu. Təşəkkürlər.')).toBeInTheDocument()
  })
})

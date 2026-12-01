import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { ProfileDto } from '@/api/types'
import { profile, rated, titleRef } from '@/test/fixtures/profile'
import { renderApp } from '@/test/render'
import { server } from '@/test/server'

function serve(p: ProfileDto, ratings = [rated(1)]) {
  server.use(
    http.get(`/api/users/${p.userName}`, () => HttpResponse.json(p)),
    http.get(`/api/users/${p.userName}/ratings`, () => HttpResponse.json({ items: ratings, page: 1, hasMore: false })),
  )
}

describe('ProfilePage', () => {
  it('shows match percent, shared titles and follow for another user', async () => {
    let followed = false
    serve(profile({
      match: { percent: 87, sharedCount: 6, shared: [{ title: titleRef(1, 'Stalker'), myRating: 4, theirRating: 4.5 }] },
    }))
    server.use(
      http.post('/api/users/nigar/follow', () => { followed = true; return new HttpResponse(null, { status: 204 }) }),
      http.get('/api/users/nigar', () => HttpResponse.json(profile({
        isFollowing: followed, followers: followed ? 4 : 3,
        match: { percent: 87, sharedCount: 6, shared: [{ title: titleRef(1, 'Stalker'), myRating: 4, theirRating: 4.5 }] },
      }))),
    )
    renderApp('/u/nigar', { loggedIn: true })

    expect(await screen.findByText('87%')).toBeInTheDocument()
    expect(screen.getByText('6 ortaq film')).toBeInTheDocument()
    expect(screen.getByText('Sən 4 · Nigar 4.5')).toBeInTheDocument()

    await userEvent.setup().click(screen.getByRole('button', { name: 'İzlə' }))

    await waitFor(() => expect(followed).toBe(true))
    expect(await screen.findByRole('button', { name: 'İzlənilir' })).toBeInTheDocument()
    expect(screen.getByText('4 izləyici')).toBeInTheDocument()
  })

  it('shows few shared titles message when percent is null', async () => {
    serve(profile({ match: { percent: null, sharedCount: 2, shared: [] } }))
    renderApp('/u/nigar', { loggedIn: true })

    expect(await screen.findByText('Hələ az ortaq film var (2)')).toBeInTheDocument()
  })

  it('guest sees no percent and no follow button', async () => {
    serve(profile({ isFollowing: null, match: null }))
    renderApp('/u/nigar')

    expect(await screen.findByRole('heading', { name: 'Nigar' })).toBeInTheDocument()
    expect(screen.queryByText(/%$/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'İzlə' })).not.toBeInTheDocument()
  })

  it('own profile has favorites editor and discoverable setting', async () => {
    let settings: unknown
    serve(profile({ userName: 'aysel', displayName: 'Aysel', isMe: true, isDiscoverable: true, isFollowing: null }))
    server.use(http.patch('/api/me/settings', async ({ request }) => {
      settings = await request.json()
      return new HttpResponse(null, { status: 204 })
    }))
    renderApp('/u/aysel', { loggedIn: true })
    const user = userEvent.setup()

    expect(await screen.findByRole('button', { name: 'Dəyiş' })).toBeInTheDocument()
    const toggle = screen.getByRole('checkbox', { name: 'Kəşfdə görün' })
    expect(toggle).toBeChecked()
    await user.click(toggle)

    await waitFor(() => expect(settings).toEqual({ isDiscoverable: false }))
  })

  it('saves favorites in selection order', async () => {
    let body: unknown
    serve(profile({ userName: 'aysel', displayName: 'Aysel', isMe: true, isDiscoverable: true, isFollowing: null }),
      [rated(1), rated(2), rated(3)])
    server.use(http.put('/api/me/favorites', async ({ request }) => {
      body = await request.json()
      return new HttpResponse(null, { status: 204 })
    }))
    renderApp('/u/aysel', { loggedIn: true })
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Dəyiş' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: /Film 3/ }))
    await user.click(within(dialog).getByRole('button', { name: /Film 1/ }))
    await user.click(within(dialog).getByRole('button', { name: 'Yadda saxla' }))

    await waitFor(() => expect(body).toEqual({ titleIds: ['t3', 't1'] }))
  })

  it('profile tab links to own profile', async () => {
    serve(profile({ userName: 'aysel', displayName: 'Aysel', isMe: true, isDiscoverable: true, isFollowing: null }))
    renderApp('/profile', { loggedIn: true })

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/u/aysel'))
  })
})

import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { ProfileDto } from '@/api/types'
import { profile, rated, titleRef } from '@/test/fixtures/profile'
import { renderApp } from '@/test/render'
import { server } from '@/test/server'

const empty = { items: [], page: 1, hasMore: false }

function serve(p: ProfileDto, ratings = [rated(1)]) {
  server.use(
    http.get(`/api/users/${p.userName}`, () => HttpResponse.json(p)),
    http.get(`/api/users/${p.userName}/ratings`, () => HttpResponse.json({ items: ratings, page: 1, hasMore: false })),
    http.get(`/api/users/${p.userName}/reviews`, () => HttpResponse.json(empty)),
    http.get(`/api/users/${p.userName}/followers`, () => HttpResponse.json(empty)),
    http.get(`/api/users/${p.userName}/following`, () => HttpResponse.json(empty)),
  )
}

const stat = (label: string) => screen.getByText(label).closest('a, div') as HTMLElement

describe('ProfilePage', () => {
  it('shows header stats, link and tabs', async () => {
    serve(profile({ bio: 'Klassika sevər', link: 'https://instagram.com/nigar', ratedCount: 546, thisYearCount: 50, followers: 9, following: 7 }))
    renderApp('/u/nigar', { loggedIn: true })

    expect(await screen.findByRole('heading', { name: 'Nigar' })).toBeInTheDocument()
    expect(screen.getByText('Klassika sevər')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /instagram\.com\/nigar/ })).toHaveAttribute('href', 'https://instagram.com/nigar')
    expect(within(stat('Film')).getByText('546')).toBeInTheDocument()
    expect(within(stat('Bu il')).getByText('50')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /9\s*İzləyicilər/ })).toHaveAttribute('href', '/u/nigar/followers')
    const tabs = screen.getByRole('navigation', { name: 'Profil bölmələri' })
    for (const name of ['Profil', 'Filmlər', 'Gündəlik', 'Rəylər', 'Siyahılar', 'İzləyəcəyəm', 'Statistika'])
      expect(within(tabs).getByRole('link', { name })).toBeInTheDocument()
    // İzləyicilər/İzlədikləri və Bəyəndikləri artıq əsas tab deyil
    for (const name of ['İzləyicilər', 'İzlədikləri', 'Bəyəndikləri'])
      expect(within(tabs).queryByRole('link', { name })).not.toBeInTheDocument()
  })

  it('shows match percent, shared titles and follow for another user', async () => {
    let followed = false
    const match = { percent: 87, sharedCount: 6, shared: [{ title: titleRef(1, 'Stalker'), myRating: 4, theirRating: 4.5 }] }
    serve(profile({ match }))
    server.use(
      http.post('/api/users/nigar/follow', () => { followed = true; return new HttpResponse(null, { status: 204 }) }),
      http.get('/api/users/nigar', () => HttpResponse.json(profile({ isFollowing: followed, followers: followed ? 4 : 3, match }))),
    )
    renderApp('/u/nigar', { loggedIn: true })

    expect(await screen.findByText('87%')).toBeInTheDocument()
    expect(screen.getByText('Sən 4 · Nigar 4.5')).toBeInTheDocument()

    await userEvent.setup().click(screen.getByRole('button', { name: 'İzlə' }))

    await waitFor(() => expect(followed).toBe(true))
    expect(await screen.findByRole('button', { name: 'İzlənilir' })).toBeInTheDocument()
    expect(within(screen.getByRole('link', { name: /^\d+\s*İzləyicilər/ })).getByText('4')).toBeInTheDocument()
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

  it('own profile links to settings and can edit favorites', async () => {
    serve(profile({ userName: 'aysel', displayName: 'Aysel', isMe: true, isDiscoverable: true, isFollowing: null }))
    renderApp('/u/aysel', { loggedIn: true })

    expect(await screen.findByRole('link', { name: 'Profili redaktə et' })).toHaveAttribute('href', '/settings')
    expect(screen.getByRole('button', { name: 'Dəyiş' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'İzlə' })).not.toBeInTheDocument()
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

  it('lists followers on the followers tab', async () => {
    serve(profile())
    server.use(http.get('/api/users/nigar/followers', () => HttpResponse.json({
      items: [{ user: { userName: 'kamal', displayName: 'Kamal', avatarUrl: null }, bio: 'Sci-fi', isFollowing: false }],
      page: 1, hasMore: false,
    })))
    renderApp('/u/nigar/followers', { loggedIn: true })

    const row = await screen.findByRole('link', { name: 'Kamal' })
    expect(row).toHaveAttribute('href', '/u/kamal')
    expect(screen.getByText('Sci-fi')).toBeInTheDocument()
  })

  it('shows reviews tab with spoilers hidden', async () => {
    serve(profile())
    server.use(http.get('/api/users/nigar/reviews', () => HttpResponse.json({
      items: [{ logId: 'l1', title: titleRef(1, 'Stalker'), rating: 5, review: 'Sonda hər şey aydın olur', containsSpoilers: true, createdAt: '2026-12-01T10:00:00Z' }],
      page: 1, hasMore: false,
    })))
    renderApp('/u/nigar/reviews', { loggedIn: true })

    expect(await screen.findByRole('link', { name: 'Stalker' })).toHaveAttribute('href', '/titles/t1')
    expect(screen.getByText('Sonda hər şey aydın olur')).toHaveAttribute('aria-hidden', 'true')
  })

  it('profile tab links to own profile', async () => {
    serve(profile({ userName: 'aysel', displayName: 'Aysel', isMe: true, isDiscoverable: true, isFollowing: null }))
    renderApp('/profile', { loggedIn: true })

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/u/aysel'))
  })

  it('sorts films with the sort menu and keeps it in the url', async () => {
    const p = profile()
    const sorts: (string | null)[] = []
    server.use(
      http.get(`/api/users/${p.userName}`, () => HttpResponse.json(p)),
      http.get(`/api/users/${p.userName}/ratings`, ({ request }) => {
        sorts.push(new URL(request.url).searchParams.get('sort'))
        return HttpResponse.json({ items: [rated(1)], page: 1, hasMore: false })
      }),
    )
    renderApp(`/u/${p.userName}/films`)

    const select = await screen.findByRole('combobox', { name: 'Sırala' })
    await userEvent.setup().selectOptions(select, 'İlk əlavə olunan')

    await waitFor(() => expect(sorts.at(-1)).toBe('oldest'))
    expect(screen.getByTestId('location')).toHaveTextContent('sort=oldest')
  })
})

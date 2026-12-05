import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { profile, rated, titleRef } from '@/test/fixtures/profile'
import { renderApp } from '@/test/render'
import { server } from '@/test/server'

function serveMe() {
  server.use(http.get('/api/users/aysel', () => HttpResponse.json(profile({
    userName: 'aysel', displayName: 'Aysel', bio: 'Köhnə bio', link: null, isMe: true, isDiscoverable: true, isFollowing: null,
  }))))
}

describe('SettingsPage', () => {
  it('saves profile fields', async () => {
    let body: unknown
    serveMe()
    server.use(http.put('/api/me/profile', async ({ request }) => { body = await request.json(); return new HttpResponse(null, { status: 204 }) }))
    renderApp('/settings', { loggedIn: true })
    const user = userEvent.setup()

    const name = await screen.findByLabelText('Ad')
    await waitFor(() => expect(name).toHaveValue('Aysel'))
    await user.clear(name)
    await user.type(name, 'Aysel M.')
    await user.type(screen.getByLabelText('Link'), 'instagram.com/aysel')
    await user.click(screen.getByRole('button', { name: 'Profili yadda saxla' }))

    await waitFor(() => expect(body).toEqual({ displayName: 'Aysel M.', bio: 'Köhnə bio', link: 'instagram.com/aysel', gender: null }))
    expect(await screen.findByText('Yadda saxlanıldı.')).toBeInTheDocument()
  })

  it('saves gender and shows email read-only', async () => {
    let body: unknown
    server.use(
      http.get('/api/users/aysel', () => HttpResponse.json(profile({
        userName: 'aysel', displayName: 'Aysel', isMe: true, email: 'aysel@example.com', gender: 'Female',
      }))),
      http.put('/api/me/profile', async ({ request }) => { body = await request.json(); return new HttpResponse(null, { status: 204 }) }),
    )
    renderApp('/settings', { loggedIn: true })
    const user = userEvent.setup()

    const gender = await screen.findByLabelText('Cins')
    await waitFor(() => expect(gender).toHaveValue('Female'))
    expect(screen.getByLabelText('E-poçt')).toHaveAttribute('readonly')
    await user.selectOptions(gender, 'Digər')
    await user.click(screen.getByRole('button', { name: 'Profili yadda saxla' }))

    await waitFor(() => expect(body).toMatchObject({ gender: 'Other' }))
  })

  it('shows server error for a bad link', async () => {
    serveMe()
    server.use(http.put('/api/me/profile', () => HttpResponse.json(
      { status: 400, detail: 'Link düzgün deyil (məs. instagram.com/ad).' }, { status: 400 })))
    renderApp('/settings', { loggedIn: true })
    const user = userEvent.setup()

    await user.type(await screen.findByLabelText('Link'), 'javascript:x')
    await user.click(screen.getByRole('button', { name: 'Profili yadda saxla' }))

    expect(await screen.findByText('Link düzgün deyil (məs. instagram.com/ad).')).toBeInTheDocument()
  })

  it('toggles discoverable', async () => {
    let body: unknown
    serveMe()
    server.use(http.patch('/api/me/settings', async ({ request }) => { body = await request.json(); return new HttpResponse(null, { status: 204 }) }))
    renderApp('/settings?tab=privacy', { loggedIn: true })

    const toggle = await screen.findByRole('checkbox', { name: 'Kəşfdə görün' })
    await waitFor(() => expect(toggle).toBeChecked())
    await userEvent.setup().click(toggle)

    await waitFor(() => expect(body).toEqual({ isDiscoverable: false }))
  })

  it('changes password and shows wrong current password error', async () => {
    let calls = 0
    serveMe()
    server.use(http.put('/api/me/password', () => {
      calls++
      return calls === 1
        ? HttpResponse.json({ status: 400, errors: { currentPassword: ['Hazırkı parol səhvdir.'] } }, { status: 400 })
        : new HttpResponse(null, { status: 204 })
    }))
    renderApp('/settings', { loggedIn: true })
    const user = userEvent.setup()

    await user.click(await screen.findByRole('tab', { name: 'Parol' }))
    await user.type(await screen.findByLabelText('Hazırkı parol'), 'Sehv1234')
    await user.type(screen.getByLabelText('Yeni parol'), 'YeniParol1')
    await user.type(screen.getByLabelText('Yeni parolun təkrarı'), 'YeniParol2')
    await user.click(screen.getByRole('button', { name: 'Parolu dəyiş' }))
    expect(await screen.findByText('Parollar uyğun gəlmir.')).toBeInTheDocument()
    expect(calls).toBe(0)   // uyğun gəlmirsə, sorğu getmir

    await user.clear(screen.getByLabelText('Yeni parolun təkrarı'))
    await user.type(screen.getByLabelText('Yeni parolun təkrarı'), 'YeniParol1')
    await user.click(screen.getByRole('button', { name: 'Parolu dəyiş' }))
    expect(await screen.findByText('Hazırkı parol səhvdir.')).toBeInTheDocument()
    expect(screen.queryByText('Parollar uyğun gəlmir.')).not.toBeInTheDocument()

    await user.clear(screen.getByLabelText('Hazırkı parol'))
    await user.type(screen.getByLabelText('Hazırkı parol'), 'Duzgun123')
    await user.click(screen.getByRole('button', { name: 'Parolu dəyiş' }))
    expect(await screen.findByText('Parol dəyişdirildi.')).toBeInTheDocument()
  })

  it('opens from the account menu in the header', async () => {
    serveMe()
    renderApp('/', { loggedIn: true })
    server.use(http.get('/api/logs/me', () => HttpResponse.json([])))
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: /Aysel/ }))
    expect(await screen.findByRole('menuitem', { name: 'Profilim' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Çıxış' })).toBeInTheDocument()
    await user.click(screen.getByRole('menuitem', { name: 'Ayarlar' }))

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/settings'))
  })

  it('picks a banner film and an accent color', async () => {
    let body: unknown
    serveMe()
    server.use(
      http.get('/api/users/aysel/ratings', () => HttpResponse.json({
        items: [{ ...rated(1), title: { ...titleRef(1, 'Dune'), backdropPath: '/dune.jpg' } }, rated(2)],   // 2-nin kadrı yoxdur
        page: 1, hasMore: false,
      })),
      http.put('/api/me/appearance', async ({ request }) => { body = await request.json(); return new HttpResponse(null, { status: 204 }) }),
    )
    renderApp('/settings?tab=look', { loggedIn: true })
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Dune' }))
    expect(screen.queryByRole('button', { name: 'Film 2' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Bənövşəyi' }))
    await user.click(screen.getByRole('button', { name: 'Yadda saxla' }))

    await waitFor(() => expect(body).toEqual({ bannerTitleId: 't1', accentColor: 'violet' }))
  })

  it('picks a favorite by searching its name', async () => {
    let body: unknown
    serveMe()
    server.use(
      http.get('/api/titles/search', () => HttpResponse.json([
        { tmdbId: 438631, mediaType: 'Movie', name: 'Dune', releaseYear: 2021, posterPath: null },
        { tmdbId: 841, mediaType: 'Movie', name: 'Dune', releaseYear: 1984, posterPath: null },
      ])),
      http.get('/api/titles/tmdb/:type/:tmdbId', ({ params }) => HttpResponse.json({
        ...titleRef(9, 'Dune'), id: 'dune84', tmdbId: Number(params.tmdbId), releaseYear: 1984,
      })),
      http.put('/api/me/favorites', async ({ request }) => { body = await request.json(); return new HttpResponse(null, { status: 204 }) }),
    )
    renderApp('/settings', { loggedIn: true })
    const user = userEvent.setup()

    await user.click((await screen.findAllByRole('button', { name: 'Sevimli film əlavə et' }))[0])
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Filmin adı'), 'dune')
    await user.click(await within(dialog).findByRole('button', { name: /Dune.*1984/ }))

    await waitFor(() => expect(body).toEqual({ titleIds: ['dune84'] }))
  })

  it('reorders favorites by dragging a poster', async () => {
    let body: unknown
    server.use(
      http.get('/api/users/aysel', () => HttpResponse.json(profile({
        userName: 'aysel', displayName: 'Aysel', isMe: true, isDiscoverable: true, isFollowing: null,
        favorites: [titleRef(1), titleRef(2), titleRef(3)],
      }))),
      http.put('/api/me/favorites', async ({ request }) => { body = await request.json(); return new HttpResponse(null, { status: 204 }) }),
    )
    renderApp('/settings', { loggedIn: true })

    await screen.findByRole('button', { name: 'Sevimliləri dəyiş: Film 3' })
    const slots = screen.getAllByTestId('favorite-slot')
    const dataTransfer = { effectAllowed: '' }
    fireEvent.dragStart(slots[2], { dataTransfer })
    fireEvent.dragOver(slots[0], { dataTransfer })
    fireEvent.drop(slots[0], { dataTransfer })

    await waitFor(() => expect(body).toEqual({ titleIds: ['t3', 't1', 't2'] }))
  })

  it('removes a favorite with the × button', async () => {
    let body: unknown
    server.use(
      http.get('/api/users/aysel', () => HttpResponse.json(profile({
        userName: 'aysel', displayName: 'Aysel', isMe: true, isDiscoverable: true, isFollowing: null,
        favorites: [titleRef(1), titleRef(2)],
      }))),
      http.put('/api/me/favorites', async ({ request }) => { body = await request.json(); return new HttpResponse(null, { status: 204 }) }),
    )
    renderApp('/settings', { loggedIn: true })
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Sevimlilərdən çıxar: Film 1' }))

    await waitFor(() => expect(body).toEqual({ titleIds: ['t2'] }))
  })
})

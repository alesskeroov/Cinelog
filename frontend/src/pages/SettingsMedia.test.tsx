import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { profile } from '@/test/fixtures/profile'
import { renderApp, sessionResponse } from '@/test/render'
import { server } from '@/test/server'

// Brauzerdə şəkil canvas ilə kəsilir; jsdom-da canvas yoxdur — kəsilmiş nəticəni təqlid edirik
vi.mock('@/lib/image', () => ({
  toSquareImage: vi.fn(async () => new Blob(['img'], { type: 'image/webp' })),
}))

function serveMe(avatarUrl: string | null = null) {
  server.use(
    http.get('/api/users/aysel', () => HttpResponse.json(profile({
      userName: 'aysel', displayName: 'Aysel', avatarUrl, isMe: true, isDiscoverable: true, isFollowing: null,
    }))),
    http.get('/api/me/blocks', () => HttpResponse.json([])),
  )
}

describe('Settings: avatar', () => {
  it('uploads a cropped image and refreshes the user', async () => {
    let uploaded: string | null = null
    let meCalls = 0
    serveMe()
    server.use(
      http.post('/api/me/avatar', async ({ request }) => {
        // jsdom FormData-nın gövdəsi Node fetch-də oxunmur: yalnız multipart sorğunun gəldiyini yoxlayırıq.
        // Faylın özü (tip, ölçü) serverin inteqrasiya testlərində yoxlanılır.
        uploaded = request.headers.get('content-type')
        return HttpResponse.json({ avatarUrl: '/uploads/avatars/new.webp' })
      }),
      http.get('/api/auth/me', () => { meCalls++; return HttpResponse.json({ ...sessionResponse().user, avatarUrl: '/uploads/avatars/new.webp' }) }),
    )
    renderApp('/settings?tab=avatar', { loggedIn: true })
    const user = userEvent.setup()

    await user.upload(await screen.findByLabelText('Şəkil seç'), new File(['x'], 'me.png', { type: 'image/png' }))

    await waitFor(() => expect(uploaded).not.toBeNull())
    expect(uploaded).toContain('multipart/form-data')
    await waitFor(() => expect(meCalls).toBe(1))
  })

  it('removes the avatar', async () => {
    let removed = false
    serveMe('/uploads/avatars/old.webp')
    server.use(
      http.delete('/api/me/avatar', () => { removed = true; return new HttpResponse(null, { status: 204 }) }),
      http.get('/api/auth/me', () => HttpResponse.json(sessionResponse().user)),
    )
    renderApp('/settings?tab=avatar', { loggedIn: true })

    await userEvent.setup().click(await screen.findByRole('button', { name: 'Şəkli sil' }))

    await waitFor(() => expect(removed).toBe(true))
  })

  it('shows upload errors', async () => {
    serveMe()
    server.use(http.post('/api/me/avatar', () => HttpResponse.json(
      { status: 400, errors: { file: ['Şəkil 1 MB-dan böyük ola bilməz.'] } }, { status: 400 })))
    renderApp('/settings?tab=avatar', { loggedIn: true })

    await userEvent.setup().upload(await screen.findByLabelText('Şəkil seç'), new File(['x'], 'big.png', { type: 'image/png' }))

    expect(await screen.findByText('Şəkil 1 MB-dan böyük ola bilməz.')).toBeInTheDocument()
  })
})

describe('Settings: blocked users', () => {
  it('lists blocked users and unblocks', async () => {
    let unblocked = false
    serveMe()
    server.use(
      http.get('/api/me/blocks', () => HttpResponse.json(unblocked ? [] : [
        { user: { userName: 'tural', displayName: 'Tural', avatarUrl: null }, blockedAt: '2026-12-01T10:00:00Z' },
      ])),
      http.delete('/api/users/tural/block', () => { unblocked = true; return new HttpResponse(null, { status: 204 }) }),
    )
    renderApp('/settings?tab=blocks', { loggedIn: true })

    const section = await screen.findByRole('region', { name: 'Bloklananlar' })
    expect(await within(section).findByText('Tural')).toBeInTheDocument()
    await userEvent.setup().click(within(section).getByRole('button', { name: 'Blokdan çıxar' }))

    await waitFor(() => expect(unblocked).toBe(true))
    expect(await within(section).findByText('Bloklanmış istifadəçi yoxdur.')).toBeInTheDocument()
  })
})

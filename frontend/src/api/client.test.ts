import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { server } from '@/test/server'
import { ApiError, apiFetch, onSessionExpired, refreshSession, setAccessToken } from './client'

const session = (token: string) => ({
  accessToken: token,
  accessTokenExpiresAt: '2030-01-01T00:00:00Z',
  user: { id: 'u1', userName: 'aysel', displayName: 'aysel', email: 'a@b.c', avatarUrl: null, role: 'User' },
})

describe('apiFetch', () => {
  beforeEach(() => setAccessToken('old'))
  afterEach(() => setAccessToken(null))

  it('attaches_bearer_token', async () => {
    let auth: string | null = null
    server.use(http.get('/api/ping', ({ request }) => {
      auth = request.headers.get('Authorization')
      return HttpResponse.json({ ok: true })
    }))

    await apiFetch('/api/ping')

    expect(auth).toBe('Bearer old')
  })

  it('retries_once_after_refresh_on_401', async () => {
    let refreshes = 0
    server.use(
      http.get('/api/ping', ({ request }) =>
        request.headers.get('Authorization') === 'Bearer new'
          ? HttpResponse.json({ ok: true })
          : new HttpResponse(null, { status: 401 })),
      http.post('/api/auth/refresh', () => { refreshes++; return HttpResponse.json(session('new')) }),
    )

    await expect(apiFetch('/api/ping')).resolves.toEqual({ ok: true })
    expect(refreshes).toBe(1)
  })

  it('concurrent_401s_share_one_refresh', async () => {
    let refreshes = 0
    server.use(
      http.get('/api/ping', ({ request }) =>
        request.headers.get('Authorization') === 'Bearer new'
          ? HttpResponse.json({ ok: true })
          : new HttpResponse(null, { status: 401 })),
      http.post('/api/auth/refresh', async () => {
        refreshes++
        await new Promise(r => setTimeout(r, 20))
        return HttpResponse.json(session('new'))
      }),
    )

    await Promise.all([apiFetch('/api/ping'), apiFetch('/api/ping')])

    expect(refreshes).toBe(1)
  })

  it('refresh_failure_expires_session_once_without_loop', async () => {
    let requests = 0
    const expired = vi.fn()
    const unsubscribe = onSessionExpired(expired)
    server.use(
      http.get('/api/ping', () => { requests++; return new HttpResponse(null, { status: 401 }) }),
      http.post('/api/auth/refresh', () => { requests++; return new HttpResponse(null, { status: 401 }) }),
    )

    const error = await apiFetch('/api/ping').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(401)
    expect(expired).toHaveBeenCalledTimes(1)
    expect(requests).toBe(2)
    unsubscribe()
  })

  it('returns_undefined_on_204', async () => {
    server.use(http.delete('/api/thing', () => new HttpResponse(null, { status: 204 })))

    await expect(apiFetch('/api/thing', { method: 'DELETE' })).resolves.toBeUndefined()
  })

  it('throws_ApiError_with_problem_details', async () => {
    server.use(http.get('/api/ping', () =>
      HttpResponse.json({ title: 'Tapılmadı.', status: 404, detail: 'Qeyd tapılmadı.' }, { status: 404 })))

    const error = (await apiFetch('/api/ping').catch((e: unknown) => e)) as ApiError

    expect(error.status).toBe(404)
    expect(error.problem?.detail).toBe('Qeyd tapılmadı.')
  })
})

describe('refreshSession', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('refresh_uses_web_lock', async () => {
    const request = vi.fn((_name: string, fn: () => Promise<unknown>) => fn())
    vi.stubGlobal('navigator', { ...navigator, locks: { request } })
    server.use(http.post('/api/auth/refresh', () => HttpResponse.json(session('t'))))

    await refreshSession()

    expect(request).toHaveBeenCalledWith('cinelog-refresh', expect.any(Function))
  })

  it('refresh_retries_once_on_429', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    let calls = 0
    server.use(http.post('/api/auth/refresh', () => {
      calls++
      return calls === 1
        ? new HttpResponse(null, { status: 429, headers: { 'Retry-After': '1' } })
        : HttpResponse.json(session('t'))
    }))

    const pending = refreshSession()
    await vi.advanceTimersByTimeAsync(1000)

    await expect(pending).resolves.toMatchObject({ accessToken: 't' })
    expect(calls).toBe(2)
  })

  it('returns_null_when_no_session', async () => {
    server.use(http.post('/api/auth/refresh', () => new HttpResponse(null, { status: 401 })))

    await expect(refreshSession()).resolves.toBeNull()
  })
})

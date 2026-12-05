import { currentLanguage } from '@/i18n'
import { ApiError, type Problem } from './problem'
import type { AuthResponse } from './types'

export { ApiError } from './problem'

// Access token YALNIZ yaddaşda saxlanılır (localStorage-da yox): XSS onu oğurlaya bilməsin.
// Səhifə yenilənəndə httpOnly refresh cookie ilə yenidən alınır.
let accessToken: string | null = null

export function setAccessToken(token: string | null): void {
  accessToken = token
}

/** SignalR bağlantısı üçün (WebSocket başlıq göndərə bilmir — token query ilə gedir). */
export function getAccessToken(): string | null {
  return accessToken
}

const expiredHandlers = new Set<() => void>()

/** Sessiya bərpa oluna bilmədikdə çağırılır (məs. AuthProvider istifadəçini çıxarır). */
export function onSessionExpired(handler: () => void): () => void {
  expiredHandlers.add(handler)
  return () => expiredHandlers.delete(handler)
}

type FetchOptions = RequestInit & { json?: unknown; auth?: boolean }

export async function apiFetch<T>(path: string, options: FetchOptions = {}): Promise<T> {
  const response = await send(path, options)

  const canRefresh = response.status === 401 && options.auth !== false && !path.startsWith('/api/auth/')
  if (!canRefresh) return read<T>(response)

  // Access token-in vaxtı keçib: bir dəfə yeniləyib sorğunu təkrarlayırıq (döngü yoxdur)
  const session = await refreshSession()
  if (!session) {
    expiredHandlers.forEach(handler => handler())
    throw new ApiError(401, await readProblem(response))
  }
  return read<T>(await send(path, options))
}

function send(path: string, { json, auth, headers, ...init }: FetchOptions): Promise<Response> {
  const finalHeaders = new Headers(headers)
  if (json !== undefined) finalHeaders.set('Content-Type', 'application/json')
  // Server xəta mesajlarını və film məlumatlarını (TMDB) bu dildə qaytarır
  if (!finalHeaders.has('Accept-Language')) finalHeaders.set('Accept-Language', currentLanguage())
  if (auth !== false && accessToken) finalHeaders.set('Authorization', `Bearer ${accessToken}`)

  return fetch(path, {
    ...init,
    headers: finalHeaders,
    body: json !== undefined ? JSON.stringify(json) : init.body,
    credentials: 'same-origin',   // refresh cookie yalnız öz domenimizə gedir
  })
}

async function read<T>(response: Response): Promise<T> {
  if (!response.ok) throw new ApiError(response.status, await readProblem(response))
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

async function readProblem(response: Response): Promise<Problem | null> {
  try {
    return (await response.json()) as Problem
  } catch {
    return null   // boş və ya JSON olmayan cavab
  }
}

// --- Sessiyanın yenilənməsi ---

const REFRESH_LOCK = 'cinelog-refresh'
const MAX_RETRY_AFTER_SECONDS = 5

let inflight: Promise<AuthResponse | null> | null = null

/**
 * Refresh cookie ilə yeni access token alır; sessiya yoxdursa null.
 * Backend refresh token-i hər dəfə dəyişir və köhnəsinin təkrar istifadəsini oğurluq sayır,
 * ona görə eyni anda yalnız BİR refresh gedə bilər:
 *  - bir tab daxilində: ortaq Promise (inflight);
 *  - tablar arasında: Web Locks API — ikinci tab növbə gözləyir və artıq yeni cookie-ni göndərir.
 */
export function refreshSession(): Promise<AuthResponse | null> {
  inflight ??= withLock(() => requestRefresh(true)).finally(() => {
    inflight = null
  })
  return inflight
}

function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined
  return locks ? (locks.request(REFRESH_LOCK, fn) as Promise<T>) : fn()
}

async function requestRefresh(canRetry: boolean): Promise<AuthResponse | null> {
  const response = await fetch('/api/auth/refresh', { method: 'POST', credentials: 'same-origin' })

  if (response.ok) {
    const session = (await response.json()) as AuthResponse
    setAccessToken(session.accessToken)
    return session
  }

  // Auth limiti (dəqiqədə 10): qısa gözləyib bir dəfə yenidən cəhd edirik
  if (response.status === 429 && canRetry) {
    const seconds = Math.min(Number(response.headers.get('Retry-After')) || 1, MAX_RETRY_AFTER_SECONDS)
    await new Promise(resolve => setTimeout(resolve, seconds * 1000))
    return requestRefresh(false)
  }

  setAccessToken(null)
  return null
}

import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined
const CHANNEL = 'cinelog-google'
const POPUP_W = 480
const POPUP_H = 640

type CallbackMessage = { idToken: string | null; state: string | null; error: string | null }

function randomString() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
}

/** JWT-nin payload hissəsindən nonce-u oxuyur (imzanı backend yoxlayır). */
function readNonce(idToken: string): string | undefined {
  try {
    const part = idToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(part)).nonce
  } catch {
    return undefined
  }
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" className="size-[18px] shrink-0" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

/**
 * Google ilə giriş düyməsi. VITE_GOOGLE_CLIENT_ID qoyulmayıbsa heç nə göstərilmir.
 *
 * Google-un hazır düyməsi iframe-dir və rənglənmir, onu gizlədib üstümüzə qoymaq da olmur
 * (Google klikləri clickjacking sayır). Ona görə düymə tam bizimdir, giriş isə popup-da
 * OpenID Connect ilə gedir: response_type=id_token → Google /google-callback.html-ə qaytarır,
 * o səhifə tokeni BroadcastChannel ilə bura ötürür. Backend-ə yenə eyni ID token gedir.
 *
 * Google Console → Credentials → OAuth client → "Authorized redirect URIs"-ə
 * `<origin>/google-callback.html` əlavə olunmalıdır (məs. http://localhost:5173/google-callback.html).
 */
export function GoogleButton({ onCredential }: { onCredential: (idToken: string) => void }) {
  const { t, i18n } = useTranslation()
  const callback = useRef(onCredential)
  useEffect(() => { callback.current = onCredential })
  const pending = useRef<{ state: string; nonce: string } | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!clientId) return
    const channel = new BroadcastChannel(CHANNEL)
    channel.onmessage = (e: MessageEvent<CallbackMessage>) => {
      const req = pending.current
      const { idToken, state, error: err } = e.data
      if (!req || state !== req.state) return
      pending.current = null
      if (err === 'access_denied') return
      if (!idToken || err || readNonce(idToken) !== req.nonce) { setError(true); return }
      setError(false)
      callback.current(idToken)
    }
    return () => channel.close()
  }, [])

  if (!clientId) return null

  const start = () => {
    const state = randomString()
    const nonce = randomString()
    pending.current = { state, nonce }
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: `${location.origin}/google-callback.html`,
      response_type: 'id_token',
      scope: 'openid email profile',
      prompt: 'select_account',
      state, nonce, hl: i18n.language,
    })
    const left = window.screenX + (window.outerWidth - POPUP_W) / 2
    const top = window.screenY + (window.outerHeight - POPUP_H) / 2
    const popup = window.open(`https://accounts.google.com/o/oauth2/v2/auth?${params}`, 'google-signin',
      `width=${POPUP_W},height=${POPUP_H},left=${left},top=${top}`)
    setError(!popup)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />{t('auth.or')}<span className="h-px flex-1 bg-border" />
      </div>
      <button type="button" onClick={start}
        className="flex h-11 w-full items-center justify-center gap-2.5 rounded-[10px] border border-border bg-transparent text-sm font-medium text-foreground transition-colors hover:bg-foreground/5 focus-visible:ring-4 focus-visible:ring-brand/15 focus-visible:outline-none">
        <GoogleLogo />{t('auth.googleContinue')}
      </button>
      {error && <p role="alert" className="text-center text-sm text-muted-foreground">{t('auth.googleUnavailable')}</p>}
    </div>
  )
}

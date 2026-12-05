import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

// Google Identity Services: https://developers.google.com/identity/gsi/web
type GoogleId = {
  initialize(config: { client_id: string; callback: (r: { credential: string }) => void; ux_mode?: 'popup' }): void
  renderButton(parent: HTMLElement, options: Record<string, unknown>): void
}
declare global {
  interface Window { google?: { accounts: { id: GoogleId } } }
}

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined
const scriptSrc = 'https://accounts.google.com/gsi/client'
let scriptPromise: Promise<void> | null = null

function loadScript(): Promise<void> {
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = scriptSrc
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => { scriptPromise = null; reject(new Error('gsi')) }
    document.head.appendChild(script)
  })
  return scriptPromise
}

/** Google ilə giriş düyməsi. VITE_GOOGLE_CLIENT_ID qoyulmayıbsa heç nə göstərilmir. */
export function GoogleButton({ onCredential }: { onCredential: (idToken: string) => void }) {
  const { t, i18n } = useTranslation()
  const ref = useRef<HTMLDivElement>(null)
  const callback = useRef(onCredential)
  useEffect(() => { callback.current = onCredential })
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!clientId) return
    let active = true
    loadScript()
      .then(() => {
        const id = window.google?.accounts.id
        if (!active || !id || !ref.current) return
        id.initialize({ client_id: clientId, callback: r => callback.current(r.credential), ux_mode: 'popup' })
        id.renderButton(ref.current, {
          type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with',
          width: Math.min(ref.current.offsetWidth || 400, 400), locale: i18n.language,
        })
      })
      .catch(() => active && setFailed(true))
    return () => { active = false }
  }, [i18n.language])

  if (!clientId) return null
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />{t('auth.or')}<span className="h-px flex-1 bg-border" />
      </div>
      {failed
        ? <p className="text-center text-sm text-muted-foreground">{t('auth.googleUnavailable')}</p>
        : <div ref={ref} className="flex min-h-11 justify-center" />}
    </div>
  )
}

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

// Google-un öz düyməsinin ölçüsü (renderButton width: 400, size: large → 40px hündürlük)
const GSI_WIDTH = 400
const GSI_HEIGHT = 40

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" className="size-5 shrink-0" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

/**
 * Google ilə giriş düyməsi. VITE_GOOGLE_CLIENT_ID qoyulmayıbsa heç nə göstərilmir.
 * Google-un düyməsi iframe-dir (ağ fon, maks. 400px) və rənglənmir; ona görə saytın üslubunda
 * öz düyməmizi çəkirik, Google-unkunu isə üstünə görünməz qoyub ölçüsünü ona uyğun dartırıq —
 * klik birbaşa Google-a gedir.
 */
export function GoogleButton({ onCredential }: { onCredential: (idToken: string) => void }) {
  const { t, i18n } = useTranslation()
  const box = useRef<HTMLDivElement>(null)
  const gsi = useRef<HTMLDivElement>(null)
  const callback = useRef(onCredential)
  useEffect(() => { callback.current = onCredential })
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(false)
  const [hover, setHover] = useState(false)
  const [scale, setScale] = useState({ x: 1, y: 1 })

  useEffect(() => {
    if (!clientId) return
    let active = true
    setReady(false)
    loadScript()
      .then(() => {
        const id = window.google?.accounts.id
        if (!active || !id || !gsi.current) return
        gsi.current.replaceChildren()
        id.initialize({ client_id: clientId, callback: r => callback.current(r.credential), ux_mode: 'popup' })
        id.renderButton(gsi.current, {
          type: 'standard', theme: 'outline', size: 'large', shape: 'rectangular', text: 'continue_with',
          width: GSI_WIDTH, locale: i18n.language,
        })
        setReady(true)
      })
      .catch(() => active && setFailed(true))
    return () => { active = false }
  }, [i18n.language])

  // Görünməz Google düyməsini bizim düymənin ölçüsünə dartırıq
  useEffect(() => {
    const el = box.current
    if (!el) return
    const update = () => setScale({ x: el.offsetWidth / GSI_WIDTH, y: el.offsetHeight / GSI_HEIGHT })
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [failed])

  if (!clientId) return null
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />{t('auth.or')}<span className="h-px flex-1 bg-border" />
      </div>
      {failed
        ? <p className="text-center text-sm text-muted-foreground">{t('auth.googleUnavailable')}</p>
        : (
          <div ref={box} className="relative h-12 w-full overflow-hidden rounded-[12px]"
            onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
            <div aria-hidden="true"
              className={`flex h-full w-full items-center justify-center gap-3 rounded-[12px] border border-input text-[15px] font-semibold text-foreground transition-colors ${hover ? 'bg-input/60' : 'bg-input/30'} ${ready ? '' : 'opacity-60'}`}>
              <GoogleLogo />{t('auth.googleContinue')}
            </div>
            <div ref={gsi} className="absolute top-0 left-0 overflow-hidden opacity-0"
              style={{ width: GSI_WIDTH, height: GSI_HEIGHT, transform: `scale(${scale.x}, ${scale.y})`, transformOrigin: 'top left' }} />
          </div>
        )}
    </div>
  )
}

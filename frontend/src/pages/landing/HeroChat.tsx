import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { posterUrl } from '@/lib/tmdbImage'
import { cn } from '@/lib/utils'
import { HERO_FILM } from './content'

/** Mesajların ekrana çıxma gecikmələri (saniyə); "yazır…" 4 s-də görünür, cavab 5.4 s-də onu əvəz edir */
const DELAYS = [0, 1.8, 2.8, 4, 5.4]
/** Bir dövr: söhbət oynayır, 12.6 s-də solur, 14 s-də başdan başlayır */
const CYCLE_MS = 14000
const FADE_OUT_DELAY = '12.6s'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * Hero-dakı canlı söhbət: Fidan film kartı ilə Arrival-ı göndərir, cavablar bir-bir gəlir.
 * Tam dekorativdir. Baza stil son vəziyyətdir — "hərəkəti azalt" açıq olanda bütün mesajlar görünür.
 */
export function HeroChat({ className }: { className?: string }) {
  const { t } = useTranslation()
  const delay = (i: number): CSSProperties => ({ animationDelay: `${DELAYS[i]}s` })
  // Hər dövrdə siyahı yenidən qurulur (key) — animasiyalar üst-üstə düşmür, söhbət hər dəfə başdan oxunur
  const [cycle, setCycle] = useState(0)
  useEffect(() => {
    if (prefersReducedMotion()) return
    const id = window.setInterval(() => setCycle(c => c + 1), CYCLE_MS)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div aria-hidden="true"
      className={cn('w-full max-w-[420px] rounded-[22px] border border-foreground/10 bg-foreground/[0.03] p-3.5 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.6)] backdrop-blur-xl lg:[transform:perspective(1200px)_rotateY(-6deg)_rotateX(2deg)]', className)}>
      <div className="mb-3 flex items-center gap-2.5 border-b border-foreground/5 px-1 pb-3 text-sm">
        <span className="relative grid size-8 place-items-center rounded-full bg-gradient-to-br from-[#ff9fb8] to-[#c4568a] text-xs font-semibold text-white">
          F<span className="absolute -right-px -bottom-px size-2.5 rounded-full border-2 border-background bg-brand" />
        </span>
        <div className="leading-tight">
          <b className="font-semibold">{t('landing.chat.name')}</b>
          <small className="block text-xs text-muted-foreground">{t('landing.chat.active')}</small>
        </div>
        <span className="ml-auto rounded-full border border-brand/30 bg-brand/10 px-2 py-0.5 text-[11px] font-semibold text-brand">
          {t('landing.chat.match')}
        </span>
      </div>

      <div key={cycle} data-chat-cycle={cycle} style={{ animationDelay: FADE_OUT_DELAY }}
        className="flex min-h-[19rem] animate-chat-out flex-col gap-1.5">
        <Bubble side="in" style={delay(0)}>
          <div className="-mx-2 mt-[-4px] mb-2 flex w-[250px] max-w-[calc(100%+1rem)] gap-2.5 rounded-xl border border-foreground/10 bg-background p-2">
            <img src={posterUrl(HERO_FILM.posterPath) ?? undefined} alt=""
              className="aspect-[2/3] w-[72px] shrink-0 rounded-lg object-cover shadow-lg" />
            <div className="flex min-w-0 flex-col gap-1.5 text-[11px] text-muted-foreground">
              <b className="text-sm font-semibold text-foreground">{HERO_FILM.name}</b>
              <span>{HERO_FILM.year} · {t('landing.chat.genre')}</span>
              <span className="self-start rounded-full bg-brand/10 px-2 py-0.5 font-semibold text-brand">★ {t('landing.chat.rating')}</span>
              <div className="mt-auto flex gap-1.5 text-foreground">
                <span className="rounded-lg border border-foreground/10 px-1.5 py-0.5 whitespace-nowrap">{t('messages.addWatchlist')}</span>
                <span className="rounded-lg border border-foreground/10 px-1.5 py-0.5 whitespace-nowrap">{t('messages.openFilm')}</span>
              </div>
            </div>
          </div>
          {t('landing.chat.m1')}
        </Bubble>
        <Bubble side="out" style={delay(1)}>{t('landing.chat.m2')}</Bubble>
        <Bubble side="out" style={delay(2)}>{t('landing.chat.m3')}</Bubble>
        <div style={delay(3)} className="flex animate-chat-typing gap-1 self-start motion-reduce:hidden rounded-[18px] bg-foreground/5 px-3.5 py-3">
          {[0, 0.15, 0.3].map(d => (
            <i key={d} style={{ animationDelay: `${d}s` }} className="size-1.5 animate-typing-dot rounded-full bg-muted-foreground" />
          ))}
        </div>
        <Bubble side="in" style={delay(4)}>{t('landing.chat.m4')}</Bubble>
      </div>

      <div className="mt-2.5 flex justify-between rounded-full border border-foreground/10 px-3.5 py-2 text-xs text-muted-foreground">
        <span>{t('landing.chat.input')}</span><span>🎬</span>
      </div>
    </div>
  )
}

function Bubble({ side, style, children }: { side: 'in' | 'out'; style: CSSProperties; children: ReactNode }) {
  return (
    <div style={style} className={cn('max-w-[84%] animate-chat-in rounded-[18px] px-3 py-2 text-[13px] leading-snug',
      side === 'in'
        ? 'self-start rounded-bl-md bg-foreground/5'
        : 'self-end rounded-br-md border border-brand/20 bg-brand/12 text-foreground')}>
      {children}
    </div>
  )
}

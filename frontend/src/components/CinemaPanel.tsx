import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { backdropUrl } from '@/lib/tmdbImage'
import { cn } from '@/lib/utils'
import { CINEMA_FILMS, type Film } from '@/pages/landing/content'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * Giriş/qeydiyyatın sağ paneli: böyük film kadrları növbə ilə yumşaq keçir (Ken Burns), altda cümlə və kadrın adı.
 * Dekorativdir. Şəkil yüklənməsə tünd fon qalır (şəkil CSS fonu kimi verilir — sınıq ikon olmur).
 */
export function CinemaPanel({ films = CINEMA_FILMS, intervalMs = 5000, className }:
  { films?: Film[]; intervalMs?: number; className?: string }) {
  const { t } = useTranslation()
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (films.length < 2 || prefersReducedMotion()) return
    const id = window.setInterval(() => setIndex(i => (i + 1) % films.length), intervalMs)
    return () => window.clearInterval(id)
  }, [films.length, intervalMs])

  const active = films[index]

  return (
    <div aria-hidden="true" className={cn('relative overflow-hidden border border-foreground/5 bg-card', className)}>
      {films.map((f, i) => (
        <div key={f.backdropPath}
          className={cn('absolute inset-0 bg-cover bg-center transition-opacity duration-1000', i === index ? 'opacity-100' : 'opacity-0')}>
          {/* key dəyişəndə Ken Burns yenidən başlayır */}
          <div key={i === index ? `on-${index}` : 'off'}
            className={cn('size-full bg-cover bg-center', i === index && 'animate-kenburns')}
            style={{ backgroundImage: `url(${backdropUrl(f.backdropPath)})` }} />
        </div>
      ))}
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
      {active && (
        <div className="absolute inset-x-7 bottom-7">
          <p className="max-w-xs text-2xl leading-tight font-semibold tracking-[-0.03em] text-balance">
            {t('auth.panelQuote')}<span className="text-brand">.</span>
          </p>
          <p className="mt-3 text-xs text-muted-foreground">{t('auth.panelFrame', { name: active.name, year: active.year })}</p>
        </div>
      )}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { backdropUrl } from '@/lib/tmdbImage'
import { cn } from '@/lib/utils'
import { CINEMA_FILMS, type Film } from '@/pages/landing/content'

type Slide = { title: string; text: string }

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * Giriş/qeydiyyatın sağ paneli (hər iki temada tünd — kino ekranı kimi).
 * Slaydlar Cinelog-un imkanlarını göstərir: "02 / 05", başlıq, mətn, nöqtələr; arxada film kadrı (Ken Burns).
 * Dekorativdir. Şəkil yüklənməsə tünd fon qalır (şəkil CSS fonu kimi verilir — sınıq ikon olmur).
 */
export function CinemaPanel({ films = CINEMA_FILMS, intervalMs = 6000, className }:
  { films?: Film[]; intervalMs?: number; className?: string }) {
  const { t } = useTranslation()
  const slides = t('auth.slides', { returnObjects: true }) as Slide[]
  const count = Math.min(slides.length, films.length)
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (count < 2 || prefersReducedMotion()) return
    const id = window.setInterval(() => setIndex(i => (i + 1) % count), intervalMs)
    return () => window.clearInterval(id)
  }, [count, intervalMs])

  const film = films[index]
  const slide = slides[index]

  return (
    <div aria-hidden="true" className={cn('relative overflow-hidden border border-white/5 bg-[#14181c] text-white', className)}>
      {films.slice(0, count).map((f, i) => (
        <div key={f.backdropPath} className={cn('absolute inset-0 transition-opacity duration-1000', i === index ? 'opacity-100' : 'opacity-0')}>
          {/* key dəyişəndə Ken Burns yenidən başlayır */}
          <div key={i === index ? `on-${index}` : 'off'}
            className={cn('size-full bg-cover bg-center', i === index && 'animate-kenburns')}
            style={{ backgroundImage: `url(${backdropUrl(f.backdropPath)})` }} />
        </div>
      ))}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/10" />

      {slide && film && (
        <div className="absolute inset-x-10 bottom-24 lg:inset-x-14">
          <div key={index} className="animate-rise">
            <p className="text-sm font-semibold text-brand tabular-nums">
              {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
            </p>
            <p className="mt-3 max-w-md text-[clamp(1.75rem,2.6vw,2.5rem)] leading-[1.1] font-semibold tracking-[-0.03em]">{slide.title}</p>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/70">{slide.text}</p>
          </div>
        </div>
      )}

      <div className="absolute inset-x-10 bottom-10 flex items-center justify-between gap-4 lg:inset-x-14">
        <div className="flex items-center gap-2">
          {Array.from({ length: count }, (_, i) => (
            <span key={i} className={cn('h-1.5 rounded-full transition-all duration-500', i === index ? 'w-8 bg-white' : 'w-1.5 bg-white/35')} />
          ))}
        </div>
        {film && <p className="text-xs text-white/50">{t('auth.panelFrame', { name: film.name, year: film.year })}</p>}
      </div>
    </div>
  )
}

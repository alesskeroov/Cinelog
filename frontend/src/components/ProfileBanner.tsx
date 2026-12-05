import { backdropSmallUrl, backdropUrl } from '@/lib/tmdbImage'
import { accentColor } from '@/lib/accent'
import { cn } from '@/lib/utils'

type Props = {
  bannerPath: string | null | undefined
  accent: string | null | undefined
  /** small: kartlar üçün kiçik şəkil */
  small?: boolean
  /** Alt kənarın solduğu rəng: kartda --card, səhifədə --background */
  fadeTo?: string
  /** Kart kimi kəsilməsin: aşağı və yanlara doğru tam şəffaflığa solub səhifəyə qarışsın */
  bleed?: boolean
  className?: string
}

// Aşağıya uzun solma + yanlarda yumşaq kənar; ikisinin kəsişməsi (intersect) maska olur
const BLEED_MASK =
  'linear-gradient(to bottom, #000 30%, transparent 100%), linear-gradient(to right, transparent, #000 10%, #000 90%, transparent)'

/**
 * Profil banneri: seçilmiş filmin geniş kadrı (altdan karta doğru solur), yoxdursa profil rəngində fon.
 * Dekorativdir — ekran oxuyucudan gizli.
 */
export function ProfileBanner({ bannerPath, accent, small, fadeTo = 'var(--card)', bleed, className }: Props) {
  const color = accentColor(accent)
  const src = small ? backdropSmallUrl(bannerPath) : backdropUrl(bannerPath)
  const mask = bleed
    ? { maskImage: BLEED_MASK, WebkitMaskImage: BLEED_MASK, maskComposite: 'intersect', WebkitMaskComposite: 'source-in' }
    : {}
  return (
    <div aria-hidden className={cn('relative overflow-hidden', className)}
      style={{ background: `linear-gradient(110deg, color-mix(in oklab, ${color} 55%, transparent), color-mix(in oklab, ${color} 12%, transparent) 70%)`, ...mask }}>
      {src && <img src={src} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />}
      {/* Altda karta doğru solma + rəngli işıq: kadr da profil rənginə boyanır */}
      {src && (
        <div className="absolute inset-0"
          style={{ background: `linear-gradient(to top, ${fadeTo} 0%, transparent 60%), linear-gradient(110deg, color-mix(in oklab, ${color} 35%, transparent), transparent 60%)` }} />
      )}
    </div>
  )
}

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
  className?: string
}

/**
 * Profil banneri: seçilmiş filmin geniş kadrı (altdan karta doğru solur), yoxdursa profil rəngində fon.
 * Dekorativdir — ekran oxuyucudan gizli.
 */
export function ProfileBanner({ bannerPath, accent, small, fadeTo = 'var(--card)', className }: Props) {
  const color = accentColor(accent)
  const src = small ? backdropSmallUrl(bannerPath) : backdropUrl(bannerPath)
  return (
    <div aria-hidden className={cn('relative overflow-hidden', className)}
      style={{ background: `linear-gradient(110deg, color-mix(in oklab, ${color} 55%, transparent), color-mix(in oklab, ${color} 12%, transparent) 70%)` }}>
      {src && <img src={src} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />}
      {/* Altda karta doğru solma + rəngli işıq: kadr da profil rənginə boyanır */}
      {src && (
        <div className="absolute inset-0"
          style={{ background: `linear-gradient(to top, ${fadeTo} 0%, transparent 60%), linear-gradient(110deg, color-mix(in oklab, ${color} 35%, transparent), transparent 60%)` }} />
      )}
    </div>
  )
}

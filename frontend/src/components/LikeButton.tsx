import { Heart } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { useToggleLike, type LikeKind } from '@/api/likes'
import { useAuth } from '@/auth/useAuth'
import { cn } from '@/lib/utils'

type Props = {
  kind: Exclude<LikeKind, 'titles'>
  id: string
  liked: boolean
  count: number
  /** Öz rəyin/siyahın: yalnız say görünür, bəyənmək olmur */
  own?: boolean
  /** Verilsə: tək böyük ürək düyməsi, say isə yanında solğun "N bəyənmə" kimi (mətn yalnız title-da) */
  label?: string
  className?: string
}

/**
 * Rəy və siyahı üçün ürək + say. Klikdən dərhal sonra nəticə göstərilir (sorğu bitənə qədər
 * `variables`-dən hesablanır), sonra serverdən gələn təzə say ilə əvəzlənir.
 * Qonaq girişə yönləndirilir.
 */
export function LikeButton({ kind, id, liked, count, own, label: actionLabel, className }: Props) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const location = useLocation()
  const toggle = useToggleLike(kind, id)

  const shownLiked = toggle.isPending ? toggle.variables : liked
  const shownCount = toggle.isPending ? count + (toggle.variables === liked ? 0 : toggle.variables ? 1 : -1) : count
  const label = t('likes.count', { count: shownCount })
  const base = cn('inline-flex min-h-9 items-center gap-1.5 rounded-md px-1.5 text-xs transition-colors', className)
  const heart = <Heart className={cn('size-4', shownLiked && 'fill-current')} aria-hidden />

  if (actionLabel) {
    // Yalnız ürək: bəyənməmisənsə boz kontur, bəyənmisənsə dolu və rəngli
    const heartBig = <Heart className={cn('size-5 transition-transform active:scale-90', shownLiked && 'fill-current')} aria-hidden />
    const countText = <span className="text-xs text-muted-foreground tabular-nums">{label}</span>
    const cls = cn(base, shownLiked ? 'text-like' : 'text-muted-foreground hover:text-like')
    return (
      <span className="inline-flex items-center gap-1">
        {own ? null
          : !user ? <Link to={`/login?next=${encodeURIComponent(location.pathname)}`} className={cls}
              title={t('likes.signIn')} aria-label={`${t('likes.signIn')} · ${label}`}>{heartBig}</Link>
          : <button type="button" aria-pressed={shownLiked} disabled={toggle.isPending} onClick={() => toggle.mutate(!shownLiked)}
              aria-label={`${t(shownLiked ? 'likes.unlike' : 'likes.like')} · ${label}`}
              title={t(shownLiked ? 'likes.unlike' : 'likes.like')} className={cls}>{heartBig}</button>}
        {countText}
      </span>
    )
  }

  if (own) {
    return <span className={cn(base, 'text-muted-foreground')} title={label}>{heart}{shownCount}<span className="sr-only">{label}</span></span>
  }
  if (!user) {
    return (
      <Link to={`/login?next=${encodeURIComponent(location.pathname)}`} className={cn(base, 'text-muted-foreground hover:text-foreground')}
        title={t('likes.signIn')} aria-label={`${t('likes.signIn')} · ${label}`}>
        {heart}{shownCount}
      </Link>
    )
  }
  return (
    <button type="button" aria-pressed={shownLiked} disabled={toggle.isPending}
      aria-label={`${t(shownLiked ? 'likes.unlike' : 'likes.like')} · ${label}`}
      onClick={() => toggle.mutate(!shownLiked)}
      title={t(shownLiked ? 'likes.unlike' : 'likes.like')}
      className={cn(base, shownLiked ? 'text-like' : 'text-muted-foreground hover:text-foreground')}>
      {heart}{shownCount}
    </button>
  )
}

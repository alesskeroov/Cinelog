import { Bookmark, BookmarkCheck, Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { MessageTitleDto } from '@/api/types'
import { useToggleWatchlist, useWatchlistStatus } from '@/api/watchlist'
import { backdropSmallUrl, posterUrl } from '@/lib/tmdbImage'
import { cn } from '@/lib/utils'

type Props = { title: MessageTitleDto; senderName: string; isMine: boolean }

/** Söhbətdə paylaşılan film: geniş kadr, ad, il, göndərənin qiyməti, "＋ Watchlist" və "Filmə bax". */
export function FilmCard({ title, senderName, isMine }: Props) {
  const { t } = useTranslation()
  const status = useWatchlistStatus(title.id)
  const toggle = useToggleWatchlist(title.id)
  const inList = status.data?.inWatchlist ?? false
  const image = backdropSmallUrl(title.backdropPath) ?? posterUrl(title.posterPath)

  return (
    <div className={cn('-mx-1.5 mt-0.5 mb-1.5 w-64 max-w-full overflow-hidden rounded-xl border',
      isMine ? 'border-brand-foreground/20 bg-background/15' : 'border-border bg-background/40')}>
      <Link to={`/titles/${title.id}`} tabIndex={-1} aria-hidden className="relative block h-28 bg-accent">
        {image && <img src={image} alt="" className="size-full object-cover" />}
        <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
        <span className="absolute right-2 bottom-1.5 left-2 line-clamp-2 font-semibold text-white">{title.name}</span>
      </Link>
      <div className="flex flex-col gap-1.5 p-2">
        <div className="flex items-center gap-2 text-xs">
          {title.year && <span className="opacity-75">{title.year}</span>}
          {title.senderRating != null && (
            <span className={cn('inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium',
              isMine ? 'bg-brand-foreground/15' : 'bg-brand/15 text-brand')}>
              <Star className="size-3 fill-current" aria-hidden />
              <span className="sr-only">{t('messages.senderRating', { name: senderName, rating: title.senderRating })}</span>
              <span aria-hidden>{senderName}: {title.senderRating}</span>
            </span>
          )}
        </div>
        <div className="flex gap-1.5 text-xs">
          <button type="button" onClick={() => toggle.mutate(!inList)} disabled={toggle.isPending || status.isLoading}
            className="inline-flex items-center gap-1 rounded-lg border border-current/25 px-2 py-1 hover:bg-background/20 disabled:opacity-50">
            {inList ? <BookmarkCheck className="size-3.5" /> : <Bookmark className="size-3.5" />}
            {inList ? t('messages.inWatchlist') : t('messages.addWatchlist')}
          </button>
          <Link to={`/titles/${title.id}`} className="inline-flex items-center rounded-lg border border-current/25 px-2 py-1 hover:bg-background/20">
            {t('messages.openFilm')}
          </Link>
        </div>
      </div>
    </div>
  )
}

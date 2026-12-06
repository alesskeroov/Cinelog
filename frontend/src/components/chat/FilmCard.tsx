import { Bookmark, BookmarkCheck, Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { MessageTitleDto } from '@/api/types'
import { useToggleWatchlist, useWatchlistStatus } from '@/api/watchlist'
import { posterUrl } from '@/lib/tmdbImage'
import { cn } from '@/lib/utils'

type Props = { title: MessageTitleDto; senderName: string; isMine: boolean }

/** Söhbətdə paylaşılan film (yığcam): kiçik poster, ad, il, göndərənin qiyməti, "＋ Watchlist" və "Filmə bax". */
export function FilmCard({ title, senderName, isMine }: Props) {
  const { t } = useTranslation()
  const status = useWatchlistStatus(title.id)
  const toggle = useToggleWatchlist(title.id)
  const inList = status.data?.inWatchlist ?? false
  const image = posterUrl(title.posterPath)

  return (
    <div className={cn('-mx-1 mt-0.5 mb-1 w-60 max-w-full overflow-hidden rounded-xl',
      isMine ? 'bg-black/15 dark:bg-black/25' : 'bg-background/50')}>
      <Link to={`/titles/${title.id}`} className="flex gap-2.5 p-1.5">
        <span className="block h-[66px] w-11 shrink-0 overflow-hidden rounded-md bg-accent">
          {image && <img src={image} alt="" className="size-full object-cover" />}
        </span>
        <span className="flex min-w-0 flex-col justify-center gap-1">
          <span className="line-clamp-2 text-[13px] leading-tight font-semibold">{title.name}</span>
          <span className="flex flex-wrap items-center gap-1.5 text-[11px] opacity-75">
            {title.year && <span>{title.year}</span>}
            {title.senderRating != null && (
              <span className="inline-flex items-center gap-0.5">
                <Star className="size-3 fill-current" aria-hidden />
                <span className="sr-only">{t('messages.senderRating', { name: senderName, rating: title.senderRating })}</span>
                <span aria-hidden>{senderName}: {title.senderRating}</span>
              </span>
            )}
          </span>
        </span>
      </Link>
      <div className="flex border-t border-current/10 text-[12px] font-medium">
        <button type="button" onClick={() => toggle.mutate(!inList)} disabled={toggle.isPending || status.isLoading}
          className="inline-flex flex-1 items-center justify-center gap-1 py-1.5 hover:bg-black/10 disabled:opacity-50">
          {inList ? <BookmarkCheck className="size-3.5" /> : <Bookmark className="size-3.5" />}
          {inList ? t('messages.inWatchlist') : t('messages.addWatchlist')}
        </button>
        <Link to={`/titles/${title.id}`} className="inline-flex flex-1 items-center justify-center border-l border-current/10 py-1.5 hover:bg-black/10">
          {t('messages.openFilm')}
        </Link>
      </div>
    </div>
  )
}

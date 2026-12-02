import { Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { TitleSummaryDto } from '@/api/types'
import { Poster } from './Poster'

type Props = { item: TitleSummaryDto; onOpen: () => void; busy?: boolean }

export function TitleCard({ item, onOpen, busy }: Props) {
  const { t } = useTranslation()
  const type = t(item.mediaType === 'Movie' ? 'title.movie' : 'title.tvShow')

  return (
    <button type="button" onClick={onOpen} disabled={busy}
      className="group flex flex-col gap-2 text-left disabled:opacity-60">
      <Poster path={item.posterPath} name={item.name} year={item.releaseYear} mediaType={item.mediaType} className="transition-transform group-hover:scale-[1.02]" />
      <span className="line-clamp-2 text-sm font-medium">{item.name}</span>
      <span className="flex items-center gap-2 text-xs text-muted-foreground">
        <span>{busy ? t('search.opening') : [item.releaseYear, type].filter(Boolean).join(' · ')}</span>
        {!busy && item.tmdbRating != null && (
          <span className="ml-auto inline-flex items-center gap-0.5 tabular-nums" title={t('browse.tmdbRating', { value: item.tmdbRating })}>
            <Star className="size-3 fill-amber-400 text-amber-400" aria-hidden />{item.tmdbRating.toFixed(1)}
          </span>
        )}
      </span>
    </button>
  )
}

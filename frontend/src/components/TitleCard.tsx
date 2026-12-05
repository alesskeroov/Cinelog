import { Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { TitleSummaryDto } from '@/api/types'
import { useWatched } from '@/api/logs'
import { Poster } from './Poster'

type Props = { item: TitleSummaryDto; onOpen: () => void; busy?: boolean }

/**
 * Axtarış/kəşf kartı. TMDB reytinqi posterin sağ alt küncündədir: adın uzunluğundan asılı olmayaraq
 * bütün kartlarda eyni yerdə durur. Altda yalnız ad (2 sətrə qədər) — düzülməli ayrıca sətir yoxdur.
 */
export function TitleCard({ item, onOpen, busy }: Props) {
  const { t } = useTranslation()
  const isWatched = useWatched()

  return (
    <button type="button" onClick={onOpen} disabled={busy}
      className="group flex flex-col gap-2 text-left disabled:opacity-60">
      <div className="relative">
        <Poster path={item.posterPath} name={item.name} year={item.releaseYear} mediaType={item.mediaType} watched={isWatched(item)} />
        {item.tmdbRating != null && (
          <span className="absolute right-1.5 bottom-1.5 inline-flex items-center gap-0.5 rounded-[3px] bg-black/75 px-1.5 py-0.5 text-xs font-medium text-white tabular-nums"
            title={t('browse.tmdbRating', { value: item.tmdbRating })}>
            <Star className="size-3 fill-amber-400 text-amber-400" aria-hidden />{item.tmdbRating.toFixed(1)}
          </span>
        )}
      </div>
      <span className="line-clamp-2 text-sm font-medium">{item.name}</span>
      {busy && <span className="text-xs text-muted-foreground">{t('search.opening')}</span>}
    </button>
  )
}

import { Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { ImdbRatingDto, TitleStatsDto } from '@/api/types'
import { compactNumber } from '@/lib/displayNames'

type Props = {
  stats: TitleStatsDto | undefined
  /** IMDb Id varsa blok görünür; reytinq hələ yoxdursa (açar qurulmayıb, "N/A") "—" yazılır */
  imdbId: string | null | undefined
  imdb: ImdbRatingDto | null | undefined
}

/** "Qiymətlər" bölməsi: Cinelog (/5) və IMDb (/10) yanaşı, altında Cinelog paylanması. */
export function TitleRatings({ stats, imdbId, imdb }: Props) {
  const { t } = useTranslation()
  const max = Math.max(1, ...(stats?.distribution ?? []))

  return (
    <section aria-labelledby="ratings-heading">
      <div className="flex items-baseline justify-between border-b border-border pb-1.5 text-xs tracking-wider text-muted-foreground uppercase">
        <h2 id="ratings-heading">{t('title.ratings.heading')}</h2>
        {stats && stats.watchedCount > 0 && <span>{t('title.ratings.watched', { count: stats.watchedCount })}</span>}
      </div>

      <div className="mt-3 grid grid-cols-2 divide-x divide-border">
        <div className="pr-3">
          <p className="text-xs text-muted-foreground">{t('title.ratings.cinelog')}</p>
          <p className="mt-0.5 flex items-baseline gap-1 text-2xl font-semibold tabular-nums">
            {stats?.averageRating != null ? stats.averageRating.toFixed(1) : '—'}
            <Star className="size-3.5 fill-brand text-brand" aria-hidden />
            <span className="text-xs font-normal text-muted-foreground">{t('title.ratings.outOf5')}</span>
          </p>
          <p className="text-xs text-muted-foreground">
            {stats && stats.ratingCount > 0 ? t('title.ratings.count', { count: stats.ratingCount }) : t('title.ratings.noRatings')}
          </p>
        </div>

        {imdbId && (
          <div className="pl-3">
            <p className="text-xs">
              <span className="rounded-[3px] bg-amber-400 px-1 py-px font-bold text-amber-950">{t('title.ratings.imdb')}</span>
            </p>
            <p className="mt-0.5 flex items-baseline gap-1 text-2xl font-semibold tabular-nums">
              {imdb ? imdb.rating.toFixed(1) : '—'}
              <span className="text-xs font-normal text-muted-foreground">{t('title.ratings.outOf10')}</span>
            </p>
            <p className="text-xs text-muted-foreground">
              {imdb ? t('title.ratings.votes', { value: compactNumber(imdb.votes) }) : t('title.ratings.imdbMissing')}
            </p>
          </div>
        )}
      </div>

      {stats && stats.ratingCount > 0 && (
        <div className="mt-4" aria-label={t('title.ratings.distribution')} role="img">
          <div className="flex h-14 items-end gap-0.5">
            {stats.distribution.map((count, i) => (
              <div key={i} title={t('title.ratings.bar', { value: (i + 1) / 2, count })}
                className="flex-1 rounded-t-[2px] bg-brand/70"
                style={{ height: `${Math.max(4, (count / max) * 100)}%`, opacity: count === 0 ? 0.25 : 1 }} />
            ))}
          </div>
          <div className="mt-1 flex justify-between text-xs text-muted-foreground">
            <span>½ ★</span><span>5 ★</span>
          </div>
        </div>
      )}
    </section>
  )
}

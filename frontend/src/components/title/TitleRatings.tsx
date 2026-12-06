import { Star } from 'lucide-react'
import { useState, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { ImdbRatingDto, TitleStatsDto } from '@/api/types'
import { compactNumber } from '@/lib/displayNames'
import { cn } from '@/lib/utils'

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
  // Sütunun üstünə gəlmək / barmağı sürüşdürmək həmin qiymətin sayını aşağıda göstərir (telefonda title işləmir)
  const [active, setActive] = useState<number | null>(null)
  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const n = stats?.distribution.length ?? 0
    setActive(Math.min(n - 1, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * n))))
  }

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
          <div className="flex h-14 touch-pan-y items-end gap-0.5 select-none"
            onPointerDown={pick} onPointerMove={pick} onPointerLeave={() => setActive(null)}
            onPointerUp={e => { if (e.pointerType !== 'mouse') setActive(null) }} onPointerCancel={() => setActive(null)}>
            {stats.distribution.map((count, i) => (
              <div key={i}
                className={cn('flex-1 rounded-t-[2px] transition-colors', active === i ? 'bg-brand' : 'bg-brand/70')}
                style={{ height: `${Math.max(4, (count / max) * 100)}%`, opacity: count === 0 && active !== i ? 0.25 : 1 }} />
            ))}
          </div>
          <div className="mt-1 flex justify-between text-xs text-muted-foreground" aria-live="polite">
            {active !== null
              ? <span className="w-full text-center text-foreground">{t('title.ratings.bar', { value: (active + 1) / 2, count: stats.distribution[active] })}</span>
              : <><span>½ ★</span><span>5 ★</span></>}
          </div>
        </div>
      )}
    </section>
  )
}

import { Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { ImdbRatingDto, MyLogDto, TitleStatsDto } from '@/api/types'
import { compactNumber } from '@/lib/displayNames'
import { cn } from '@/lib/utils'

type Props = {
  stats: TitleStatsDto | undefined
  imdb: ImdbRatingDto | null | undefined
  /** null = daxil olmayıb (kart göstərilmir) */
  myLogs: MyLogDto[] | null
  onRate: () => void
}

const card = 'rounded-xl bg-card px-3 py-2.5 ring-1 ring-border'

/** Üç kart yanaşı: Cinelog ortalaması (/5), IMDb (/10), istifadəçinin öz qiyməti. */
export function TitleRatings({ stats, imdb, myLogs, onRate }: Props) {
  const { t } = useTranslation()
  // Ən son qiymətli qeyd (yenidən baxış edibsə, son fikri)
  const mine = myLogs
    ?.filter(l => l.rating !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]?.rating ?? null

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
      <div className={card}>
        <p className="text-xs text-muted-foreground">{t('title.ratings.cinelog')}</p>
        {stats?.averageRating != null ? (
          <>
            <p className="mt-0.5 text-2xl font-semibold tabular-nums">
              {stats.averageRating.toFixed(1)}<span className="text-sm font-normal text-muted-foreground">{t('title.ratings.outOf5')}</span>
            </p>
            <p className="text-xs text-muted-foreground">{t('title.ratings.count', { count: stats.ratingCount })}</p>
          </>
        ) : (
          <p className="mt-1.5 text-sm text-muted-foreground">{t('title.ratings.noRatings')}</p>
        )}
      </div>

      {imdb && (
        <div className="rounded-xl bg-amber-100 px-3 py-2.5 text-amber-950 ring-1 ring-amber-300 dark:bg-amber-950/60 dark:text-amber-50 dark:ring-amber-800">
          <p className="text-xs">
            <span className="rounded-sm bg-amber-400 px-1 font-bold text-amber-950">{t('title.ratings.imdb')}</span>
          </p>
          <p className="mt-0.5 text-2xl font-semibold tabular-nums">
            {imdb.rating.toFixed(1)}<span className="text-sm font-normal opacity-70">{t('title.ratings.outOf10')}</span>
          </p>
          <p className="text-xs opacity-80">{t('title.ratings.votes', { value: compactNumber(imdb.votes) })}</p>
        </div>
      )}

      {myLogs !== null && (
        <button type="button" onClick={onRate} className={cn(card, 'text-left transition-colors hover:bg-accent')}>
          <p className="text-xs text-muted-foreground">{t('title.ratings.mine')}</p>
          {mine !== null ? (
            <MiniStars value={mine} />
          ) : (
            <p className="mt-1.5 text-sm text-brand">{t('title.ratings.rate')}</p>
          )}
        </button>
      )}
    </div>
  )
}

function MiniStars({ value }: { value: number }) {
  const { t } = useTranslation()
  return (
    <div className="mt-1.5 flex items-center gap-0.5" role="img" aria-label={t('log.star', { value })}>
      {[1, 2, 3, 4, 5].map(i => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)))   // 1 = dolu, 0.5 = yarım, 0 = boş
        return (
          <span key={i} className="relative size-5">
            <Star className="absolute inset-0 size-5 text-muted-foreground/40" />
            {fill > 0 && (
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star className="size-5 fill-brand text-brand" />
              </span>
            )}
          </span>
        )
      })}
    </div>
  )
}

/** 10 sütunlu histoqram: 0.5 ulduzdan 5 ulduza qədər neçə qiymət. */
export function RatingHistogram({ stats }: { stats: TitleStatsDto }) {
  const { t } = useTranslation()
  const max = Math.max(1, ...stats.distribution)

  return (
    <section aria-label={t('title.ratings.distribution')}>
      <div className="flex items-baseline justify-between border-b border-border pb-1.5 text-xs tracking-wide text-muted-foreground uppercase">
        <span>{t('title.ratings.distribution')}</span>
        <span>{t('title.ratings.watched', { count: stats.watchedCount })}</span>
      </div>
      <div className="mt-3 flex h-14 items-end gap-0.5">
        {stats.distribution.map((count, i) => {
          const value = (i + 1) / 2
          return (
            <div key={i} title={t('title.ratings.bar', { value, count })}
              className="flex-1 rounded-t-sm bg-brand/70"
              style={{ height: `${Math.max(4, (count / max) * 100)}%`, opacity: count === 0 ? 0.25 : 1 }} />
          )
        })}
      </div>
      <div className="mt-1 flex justify-between text-xs text-muted-foreground">
        <span>½ ★</span><span>5 ★</span>
      </div>
    </section>
  )
}

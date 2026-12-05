import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { errorMessage } from '@/api/problem'
import { REVIEW_PERIODS, usePopularReviews, type ReviewPeriod } from '@/api/reviews'
import { useAuth } from '@/auth/useAuth'
import { Avatar } from '@/components/Avatar'
import { ErrorState } from '@/components/ErrorState'
import { LikeButton } from '@/components/LikeButton'
import { Poster } from '@/components/Poster'
import { RatingBadge } from '@/components/RatingBadge'
import { Segmented } from '@/components/Segmented'
import { SpoilerText } from '@/components/SpoilerText'
import { Button } from '@/components/ui/button'

/** Saytın populyar rəyləri (Letterboxd "Popular reviews"): dövr seçimi, ən çox bəyənilən yuxarıda. */
export function ReviewsPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [period, setPeriod] = useState<ReviewPeriod>('month')
  const reviews = usePopularReviews(period)
  const items = reviews.data?.pages.flatMap(p => p.items) ?? []

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{t('popularReviews.title')}</h1>
        <Segmented label={t('popularReviews.period')} value={period} onChange={setPeriod}
          options={REVIEW_PERIODS.map(p => ({ value: p, label: t(`popularReviews.periods.${p}`) }))} />
      </div>

      {reviews.isError && <ErrorState message={errorMessage(reviews.error, t)} />}
      {reviews.isSuccess && items.length === 0 && <p className="text-sm text-muted-foreground">{t('popularReviews.empty')}</p>}

      <ul className="flex flex-col divide-y divide-border">
        {items.map(r => (
          <li key={r.logId} className="flex gap-3 py-3">
            <Link to={`/titles/${r.title.id}`} className="w-11 shrink-0" tabIndex={-1} aria-hidden>
              <Poster path={r.title.posterPath} name={r.title.name} year={r.title.releaseYear} mediaType={r.title.mediaType} />
            </Link>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <Link to={`/titles/${r.title.id}`} className="text-sm font-medium hover:text-brand">{r.title.name}</Link>
                {r.title.releaseYear && <span className="text-xs text-muted-foreground">{r.title.releaseYear}</span>}
              </div>
              <div className="mt-0.5 mb-1 flex items-center gap-2 text-xs text-muted-foreground">
                <Avatar name={r.user.displayName} src={r.user.avatarUrl} size="sm" />
                <Link to={`/u/${r.user.userName}`} className="font-medium text-foreground hover:underline">{r.user.displayName}</Link>
                <RatingBadge value={r.rating} />
              </div>
              <div className="line-clamp-6 text-sm"><SpoilerText text={r.review} spoiler={r.containsSpoilers} /></div>
              <div className="mt-1 flex items-center gap-3">
                <LikeButton kind="reviews" id={r.logId} liked={r.likedByMe} count={r.likeCount}
                  own={user?.userName.toLowerCase() === r.user.userName.toLowerCase()} className="-ml-1.5" />
                <Link to={`/reviews/${r.logId}`} className="text-xs text-muted-foreground hover:text-foreground">{t('reviewPage.open')}</Link>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {reviews.hasNextPage && (
        <Button variant="ghost" className="min-h-11" disabled={reviews.isFetchingNextPage}
          onClick={() => void reviews.fetchNextPage()}>{t('profile.more')}</Button>
      )}
    </div>
  )
}

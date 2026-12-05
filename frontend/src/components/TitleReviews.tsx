import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { errorMessage } from '@/api/problem'
import { useTitleReviews, type ReviewSort } from '@/api/reviews'
import { useAuth } from '@/auth/useAuth'
import { Button } from '@/components/ui/button'
import { LikeButton } from './LikeButton'
import { Segmented } from './Segmented'
import { Avatar } from './Avatar'
import { ErrorState } from './ErrorState'
import { RatingBadge } from './RatingBadge'
import { SpoilerText } from './SpoilerText'

export function TitleReviews({ titleId }: { titleId: string }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [sort, setSort] = useState<ReviewSort>('popular')
  const reviews = useTitleReviews(titleId, sort)
  const items = reviews.data?.pages.flatMap(p => p.items) ?? []
  const isMine = (userName: string) => user?.userName.toLowerCase() === userName.toLowerCase()

  return (
    <section aria-labelledby="reviews-heading" className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="reviews-heading" className="text-lg font-semibold">{t('reviews.title')}</h2>
        <Segmented label={t('sort.label')} value={sort} onChange={setSort}
          options={[{ value: 'popular', label: t('sort.popular') }, { value: 'recent', label: t('sort.recent') }]} />
      </div>
      {reviews.isError && <div className="mt-3"><ErrorState message={errorMessage(reviews.error, t)} /></div>}
      {reviews.isSuccess && items.length === 0 && <p className="mt-3 text-sm text-muted-foreground">{t('reviews.empty')}</p>}

      <ul className="mt-4 flex flex-col gap-3">
        {items.map(r => (
          <li key={r.logId} className="rounded-2xl border border-border bg-card p-4">
            <div className="mb-2 flex items-center gap-3">
              <Avatar name={r.user.displayName} src={r.user.avatarUrl} size="sm" />
              <Link to={`/u/${r.user.userName}`} className="font-medium hover:underline">{r.user.displayName}</Link>
              {isMine(r.user.userName) && (
                <span className="rounded-full bg-accent px-2 py-0.5 text-xs">{t('reviews.you')}</span>
              )}
              <span className="ml-auto"><RatingBadge value={r.rating} /></span>
            </div>
            <SpoilerText text={r.review} spoiler={r.containsSpoilers} />
            <div className="mt-2 flex items-center gap-3">
              <LikeButton kind="reviews" id={r.logId} liked={r.likedByMe} count={r.likeCount} own={isMine(r.user.userName)}
                className="-ml-1.5" />
              <Link to={`/reviews/${r.logId}`} className="text-xs text-muted-foreground hover:text-foreground">{t('reviewPage.open')}</Link>
            </div>
          </li>
        ))}
      </ul>

      {reviews.hasNextPage && (
        <Button variant="ghost" className="mt-3 min-h-11" disabled={reviews.isFetchingNextPage}
          onClick={() => void reviews.fetchNextPage()}>{t('reviews.more')}</Button>
      )}
    </section>
  )
}

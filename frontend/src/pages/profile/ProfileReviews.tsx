import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { errorMessage } from '@/api/problem'
import { useUserReviews } from '@/api/users'
import { ErrorState } from '@/components/ErrorState'
import { Poster } from '@/components/Poster'
import { RatingBadge } from '@/components/RatingBadge'
import { SpoilerText } from '@/components/SpoilerText'
import { LikeButton } from '@/components/LikeButton'
import { Button } from '@/components/ui/button'
import { useProfileContext } from './profileContext'

export function ProfileReviews() {
  const { t } = useTranslation()
  const profile = useProfileContext()
  const reviews = useUserReviews(profile.userName)
  const items = reviews.data?.pages.flatMap(p => p.items) ?? []

  return (
    <section>
      {reviews.isError && <ErrorState message={errorMessage(reviews.error, t)} />}
      {reviews.isSuccess && items.length === 0 && <p className="text-sm text-muted-foreground">{t('profile.reviewsEmpty')}</p>}
      <ul className="divide-y divide-border">
        {items.map(r => (
          <li key={r.logId} className="flex gap-3 py-3 first:pt-0">
            <Link to={`/titles/${r.title.id}`} className="w-11 shrink-0" tabIndex={-1} aria-hidden>
              <Poster path={r.title.posterPath} name={r.title.name} />
            </Link>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <Link to={`/titles/${r.title.id}`} className="truncate text-sm font-medium hover:underline">{r.title.name}</Link>
                <RatingBadge value={r.rating} />
              </div>
              <div className="mt-1 text-sm"><SpoilerText text={r.review} spoiler={r.containsSpoilers} /></div>
              <div className="mt-1 flex items-center gap-3">
                <LikeButton kind="reviews" id={r.logId} liked={r.likedByMe} count={r.likeCount} own={profile.isMe}
                  className="-ml-1.5" />
                <Link to={`/reviews/${r.logId}`} className="text-xs text-muted-foreground hover:text-foreground">{t('reviewPage.open')}</Link>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {reviews.hasNextPage && (
        <Button variant="ghost" className="mt-3 min-h-11" disabled={reviews.isFetchingNextPage}
          onClick={() => void reviews.fetchNextPage()}>{t('profile.more')}</Button>
      )}
    </section>
  )
}

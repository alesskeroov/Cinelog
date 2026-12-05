import { Heart, MessageSquare } from 'lucide-react'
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

      <ul className="mt-3 divide-y divide-border">
        {items.map(r => (
          <li key={r.logId} className="flex gap-4 py-5">
            <Link to={`/u/${r.user.userName}`} className="shrink-0" tabIndex={-1} aria-hidden>
              <Avatar name={r.user.displayName} src={r.user.avatarUrl} size="md" />
            </Link>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                <span className="text-muted-foreground">
                  <Link to={`/reviews/${r.logId}`} className="hover:text-foreground">{t('reviews.reviewBy')}</Link>{' '}
                  <Link to={`/u/${r.user.userName}`} className="font-semibold text-foreground hover:underline">{r.user.displayName}</Link>
                </span>
                {isMine(r.user.userName) && (
                  <span className="rounded-full bg-accent px-2 py-0.5 text-xs">{t('reviews.you')}</span>
                )}
                <Stars value={r.rating} />
                {r.authorLikedTitle && (
                  <Heart className="size-4 fill-like text-like" role="img" aria-label={t('reviews.likedFilm')} />
                )}
                {r.commentCount > 0 && (
                  <Link to={`/reviews/${r.logId}`} className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                    aria-label={t('comments.title', { count: r.commentCount })}>
                    <MessageSquare className="size-4 fill-current" aria-hidden />{r.commentCount}
                  </Link>
                )}
              </div>
              <div className="mt-2 font-serif text-[15px] leading-relaxed text-foreground/85">
                <ReviewBody text={r.review} spoiler={r.containsSpoilers} />
              </div>
              <div className="mt-2">
                <LikeButton kind="reviews" id={r.logId} liked={r.likedByMe} count={r.likeCount} own={isMine(r.user.userName)}
                  label={t('reviews.likeReview')} className="-ml-1.5" />
              </div>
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

const CLAMP = 420

/** Uzun rəy kəsilir: "… daha çox" yerində açır. Spoilerli rəy əvvəl bulanıq qalır. */
function ReviewBody({ text, spoiler }: { text: string; spoiler: boolean }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  if (spoiler || open || text.length <= CLAMP) return <SpoilerText text={text} spoiler={spoiler} className="" />
  const cut = text.slice(0, text.lastIndexOf(' ', CLAMP) > CLAMP * 0.6 ? text.lastIndexOf(' ', CLAMP) : CLAMP).trimEnd()
  return (
    <p className="whitespace-pre-line break-words">
      {cut}…{' '}
      <button type="button" onClick={() => setOpen(true)} className="font-sans font-semibold text-foreground hover:underline">
        {t('reviews.readMore')}
      </button>
    </p>
  )
}

/** Yalnız oxunan ulduzlar: ★★★★½ (yaşıl). */
function Stars({ value }: { value: number | null }) {
  const { t } = useTranslation()
  if (value === null) return null
  const full = Math.floor(value)
  return (
    <span className="text-[15px] leading-none tracking-tight text-brand" role="img" aria-label={t('reviews.rating', { value })}>
      {'★'.repeat(full)}{value - full >= 0.5 ? '½' : ''}
    </span>
  )
}

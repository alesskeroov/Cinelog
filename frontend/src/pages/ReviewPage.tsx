import { Repeat } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { errorMessage } from '@/api/problem'
import { useReview } from '@/api/reviews'
import { Avatar } from '@/components/Avatar'
import { CommentSection } from '@/components/CommentSection'
import { ErrorState } from '@/components/ErrorState'
import { LikeButton } from '@/components/LikeButton'
import { Poster } from '@/components/Poster'
import { RatingBadge } from '@/components/RatingBadge'
import { SpoilerText } from '@/components/SpoilerText'
import { backdropUrl } from '@/lib/tmdbImage'
import { bleedMask } from '@/lib/bleedMask'
import { currentLocale } from '@/i18n'

const dateFormat: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }

/** Tək rəy (Letterboxd üslubu): fon şəkli, solda plakat, sağda müəllif, film, ulduz, tarix, mətn və bəyənmə. */
export function ReviewPage() {
  const { id = '' } = useParams<{ id: string }>()
  const { t } = useTranslation()
  const review = useReview(id)

  if (review.isError) return <ErrorState message={errorMessage(review.error, t)} />
  if (!review.data) return null
  const r = review.data
  const backdrop = backdropUrl(r.title.backdropPath)
  const watched = r.watchedOn
    ? new Date(`${r.watchedOn}T00:00:00`).toLocaleDateString(currentLocale(), dateFormat)
    : null

  return (
    <article className="mx-auto flex w-full max-w-4xl flex-col">
      {backdrop && (
        <div className="relative -mx-4 -mt-4 h-56 overflow-hidden sm:mx-0 sm:mt-0 sm:h-72" style={bleedMask}>
          <img src={backdrop} alt="" className="size-full object-cover object-top" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        </div>
      )}

      <div className={backdrop ? 'relative -mt-16 flex gap-5 sm:-mt-20 sm:gap-8' : 'flex gap-5 sm:gap-8'}>
        <Link to={`/titles/${r.title.id}`} className="w-24 shrink-0 sm:w-40">
          <Poster path={r.title.posterPath} name={r.title.name} year={r.title.releaseYear} mediaType={r.title.mediaType} />
        </Link>

        <div className="flex min-w-0 flex-1 flex-col gap-3 pt-16 sm:pt-20">
          <Link to={`/u/${r.user.userName}`} className="flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <Avatar name={r.user.displayName} src={r.user.avatarUrl} size="sm" />
            {t('reviewPage.by', { name: r.user.displayName })}
          </Link>

          <h1 className="text-2xl font-semibold break-words">
            <Link to={`/titles/${r.title.id}`} className="hover:text-brand">{r.title.name}</Link>
            {r.title.releaseYear && <span className="ml-2 text-lg font-normal text-muted-foreground">{r.title.releaseYear}</span>}
          </h1>

          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <RatingBadge value={r.rating} />
            {r.isRewatch && <span className="inline-flex items-center gap-1"><Repeat className="size-3.5" aria-hidden />{t('reviewPage.rewatch')}</span>}
            {watched && <span>{t('reviewPage.watchedOn', { date: watched })}</span>}
          </div>

          <div className="text-base leading-relaxed [&_p]:text-base">
            <SpoilerText text={r.review} spoiler={r.containsSpoilers} />
          </div>

          <LikeButton kind="reviews" id={r.logId} liked={r.likedByMe} count={r.likeCount} own={r.isMine} className="-ml-1.5 w-fit" />
        </div>
      </div>

      <CommentSection target={{ kind: 'reviews', id: r.logId }} />
    </article>
  )
}

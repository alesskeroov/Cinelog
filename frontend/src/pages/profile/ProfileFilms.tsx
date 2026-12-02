import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { errorMessage } from '@/api/problem'
import { useUserRatings } from '@/api/users'
import { ErrorState } from '@/components/ErrorState'
import { Poster } from '@/components/Poster'
import { RatingBadge } from '@/components/RatingBadge'
import { Button } from '@/components/ui/button'
import { useProfileContext } from './profileContext'

export function ProfileFilms() {
  const { t } = useTranslation()
  const profile = useProfileContext()
  const ratings = useUserRatings(profile.userName)
  const items = ratings.data?.pages.flatMap(p => p.items) ?? []

  return (
    <section>
      {ratings.isError && <ErrorState message={errorMessage(ratings.error, t)} />}
      {ratings.isSuccess && items.length === 0 && <p className="text-sm text-muted-foreground">{t('profile.ratingsEmpty')}</p>}
      <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 lg:grid-cols-6">
        {items.map(r => (
          <Link key={r.title.id} to={`/titles/${r.title.id}`} className="flex flex-col gap-1">
            <Poster path={r.title.posterPath} name={r.title.name} />
            <span className="line-clamp-1 text-xs font-medium break-words">{r.title.name}</span>
            <RatingBadge value={r.rating} />
          </Link>
        ))}
      </div>
      {ratings.hasNextPage && (
        <Button variant="ghost" className="mt-4 min-h-11" disabled={ratings.isFetchingNextPage}
          onClick={() => void ratings.fetchNextPage()}>{t('profile.more')}</Button>
      )}
    </section>
  )
}

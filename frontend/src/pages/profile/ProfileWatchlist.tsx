import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { errorMessage } from '@/api/problem'
import { useUserWatchlist } from '@/api/watchlist'
import { ErrorState } from '@/components/ErrorState'
import { Poster } from '@/components/Poster'
import { Button } from '@/components/ui/button'
import { useProfileContext } from './profileContext'

/** Profil tabı: "İzləyəcəyəm", son əlavə olunanlar əvvəldə (Filmlər tabı ilə eyni şəbəkə). */
export function ProfileWatchlist() {
  const { t } = useTranslation()
  const profile = useProfileContext()
  const watchlist = useUserWatchlist(profile.userName)
  const items = watchlist.data?.pages.flatMap(p => p.items) ?? []

  return (
    <section>
      {watchlist.isError && <ErrorState message={errorMessage(watchlist.error, t)} />}
      {watchlist.isSuccess && items.length === 0 && <p className="text-sm text-muted-foreground">{t('profile.watchlistEmpty')}</p>}
      <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 lg:grid-cols-6">
        {items.map(({ title }) => (
          <Link key={title.id} to={`/titles/${title.id}`} className="flex flex-col gap-1">
            <Poster path={title.posterPath} name={title.name} year={title.releaseYear} mediaType={title.mediaType} />
            <span className="line-clamp-1 text-xs font-medium break-words">{title.name}</span>
          </Link>
        ))}
      </div>
      {watchlist.hasNextPage && (
        <Button variant="ghost" className="mt-4 min-h-11" disabled={watchlist.isFetchingNextPage}
          onClick={() => void watchlist.fetchNextPage()}>{t('profile.more')}</Button>
      )}
    </section>
  )
}

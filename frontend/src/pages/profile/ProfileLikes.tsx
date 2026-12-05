import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { errorMessage } from '@/api/problem'
import { useUserLikedFilms } from '@/api/likes'
import { ErrorState } from '@/components/ErrorState'
import { Poster } from '@/components/Poster'
import { Pagination } from '@/components/Pagination'
import { usePageParam } from '@/hooks/usePageParam'
import { cn } from '@/lib/utils'
import { useProfileContext } from './profileContext'
import { FilmsSubTabs } from './ProfileFilms'

/** Profil tabı: bəyənilən filmlər, son bəyənilənlər əvvəldə (Filmlər tabı ilə eyni şəbəkə). */
export function ProfileLikes() {
  const { t } = useTranslation()
  const profile = useProfileContext()
  const [page, setPage] = usePageParam()
  const liked = useUserLikedFilms(profile.userName, page)
  const items = liked.data?.items ?? []

  return (
    <section>
      <div className="mb-5"><FilmsSubTabs userName={profile.userName} /></div>
      {liked.isError && <ErrorState message={errorMessage(liked.error, t)} />}
      {liked.isSuccess && items.length === 0 && <p className="text-sm text-muted-foreground">{t('profile.likesEmpty')}</p>}
      <div className={cn('grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 lg:grid-cols-6', liked.isPlaceholderData && 'opacity-60')}>
        {items.map(({ title }) => (
          <Link key={title.id} to={`/titles/${title.id}`} className="flex flex-col gap-1">
            <Poster path={title.posterPath} name={title.name} year={title.releaseYear} mediaType={title.mediaType} />
            <span className="line-clamp-1 text-xs font-medium break-words">{title.name}</span>
          </Link>
        ))}
      </div>
      {liked.data && (
        <Pagination page={page} hasMore={liked.data.hasMore} onChange={setPage} disabled={liked.isPlaceholderData} />
      )}
    </section>
  )
}

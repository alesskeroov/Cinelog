import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { errorMessage } from '@/api/problem'
import { RATINGS_SORTS, useUserRatingsPage, type RatingsSort } from '@/api/users'
import { Select } from '@/components/BrowseFilters'
import { ErrorState } from '@/components/ErrorState'
import { Poster } from '@/components/Poster'
import { RatingBadge } from '@/components/RatingBadge'
import { Pagination } from '@/components/Pagination'
import { usePageParam } from '@/hooks/usePageParam'
import { cn } from '@/lib/utils'
import { useProfileContext } from './profileContext'
import { ProfileSubTabs } from './ProfileSubTabs'

export function ProfileFilms() {
  const { t } = useTranslation()
  const profile = useProfileContext()
  // Sıralama URL-də: ?sort=ratingHigh — link paylaşanda eyni sıra açılır
  const [params, setParams] = useSearchParams()
  const raw = params.get('sort') as RatingsSort
  const sort: RatingsSort = RATINGS_SORTS.includes(raw) ? raw : 'recent'
  const [page, setPage] = usePageParam()
  const ratings = useUserRatingsPage(profile.userName, sort, page)
  const items = ratings.data?.items ?? []

  const setSort = (next: string) => setParams(prev => {
    const out = new URLSearchParams(prev)
    if (next === 'recent') out.delete('sort')
    else out.set('sort', next)
    out.delete('page')   // yeni sıra → 1-ci səhifə
    return out
  }, { replace: true })

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <FilmsSubTabs userName={profile.userName} />
        <Select label={t('profile.sortLabel')} value={sort} onChange={setSort}>
          {RATINGS_SORTS.map(s => <option key={s} value={s}>{t(`profile.sorts.${s}`)}</option>)}
        </Select>
      </div>
      {ratings.isError && <ErrorState message={errorMessage(ratings.error, t)} />}
      {ratings.isSuccess && items.length === 0 && <p className="text-sm text-muted-foreground">{t('profile.ratingsEmpty')}</p>}
      <div className={cn('grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 lg:grid-cols-6', ratings.isPlaceholderData && 'opacity-60')}>
        {items.map(r => (
          <Link key={r.title.id} to={`/titles/${r.title.id}`} className="flex flex-col gap-1">
            <Poster path={r.title.posterPath} name={r.title.name} />
            <span className="line-clamp-1 text-xs font-medium break-words">{r.title.name}</span>
            <RatingBadge value={r.rating} />
          </Link>
        ))}
      </div>
      {ratings.data && (
        <Pagination page={page} hasMore={ratings.data.hasMore} onChange={setPage} disabled={ratings.isPlaceholderData} />
      )}
    </section>
  )
}

/** Filmlər tabının alt-seçimi: qiymətləndirilənlər | bəyənilənlər. */
export function FilmsSubTabs({ userName }: { userName: string }) {
  const { t } = useTranslation()
  const base = `/u/${userName}`
  return (
    <ProfileSubTabs label={t('profile.tabs.films')} items={[
      { to: `${base}/films`, label: t('profile.tabs.films') },
      { to: `${base}/likes`, label: t('profile.tabs.likes') },
    ]} />
  )
}

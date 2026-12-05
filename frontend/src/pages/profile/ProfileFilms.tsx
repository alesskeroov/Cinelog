import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { errorMessage } from '@/api/problem'
import { RATINGS_SORTS, useUserRatingsPage, type RatingsSort } from '@/api/users'
import { ErrorState } from '@/components/ErrorState'
import { Pagination } from '@/components/Pagination'
import { usePageParam } from '@/hooks/usePageParam'
import { useProfileContext } from './profileContext'
import { InlineSelect, PosterGrid, PosterTile, SectionHeading } from './ui'

/** Profil tabı: izlədiyi filmlər — sıx plakat şəbəkəsi, altında ulduz / bəyənmə / rəy işarəsi. */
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
      <SectionHeading action={
        <InlineSelect label={t('profile.sortLabel')} value={sort} onChange={setSort}>
          {RATINGS_SORTS.map(s => <option key={s} value={s}>{t(`profile.sorts.${s}`)}</option>)}
        </InlineSelect>
      }>{t('profile.watched')}</SectionHeading>
      {ratings.isError && <ErrorState message={errorMessage(ratings.error, t)} />}
      {ratings.isSuccess && items.length === 0 && <p className="text-sm text-muted-foreground">{t('profile.ratingsEmpty')}</p>}
      <PosterGrid dim={ratings.isPlaceholderData}>
        {items.map(r => (
          <PosterTile key={r.title.id} title={r.title} rating={r.rating} liked={r.liked} hasReview={Boolean(r.review)} />
        ))}
      </PosterGrid>
      {ratings.data && (
        <Pagination page={page} hasMore={ratings.data.hasMore} onChange={setPage} disabled={ratings.isPlaceholderData}
          className="mt-6 border-t border-border pt-4" />
      )}
    </section>
  )
}

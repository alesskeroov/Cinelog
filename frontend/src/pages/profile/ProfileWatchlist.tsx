import { useTranslation } from 'react-i18next'
import { errorMessage } from '@/api/problem'
import { useUserWatchlist } from '@/api/watchlist'
import { ErrorState } from '@/components/ErrorState'
import { Pagination } from '@/components/Pagination'
import { usePageParam } from '@/hooks/usePageParam'
import { useProfileContext } from './profileContext'
import { PosterGrid, PosterTile, SectionHeading } from './ui'

/** Profil tabı: "İzləyəcəyəm", son əlavə olunanlar əvvəldə. */
export function ProfileWatchlist() {
  const { t } = useTranslation()
  const profile = useProfileContext()
  const [page, setPage] = usePageParam()
  const watchlist = useUserWatchlist(profile.userName, page)
  const items = watchlist.data?.items ?? []

  return (
    <section>
      <SectionHeading>{t(profile.isMe ? 'profile.watchlistHeadingMine' : 'profile.watchlistHeading', { name: profile.displayName })}</SectionHeading>
      {watchlist.isError && <ErrorState message={errorMessage(watchlist.error, t)} />}
      {watchlist.isSuccess && items.length === 0 && <p className="text-sm text-muted-foreground">{t('profile.watchlistEmpty')}</p>}
      <PosterGrid dim={watchlist.isPlaceholderData}>
        {items.map(({ title }) => <PosterTile key={title.id} title={title} showMeta={false} />)}
      </PosterGrid>
      {watchlist.data && (
        <Pagination page={page} hasMore={watchlist.data.hasMore} onChange={setPage} disabled={watchlist.isPlaceholderData}
          className="mt-6 border-t border-border pt-4" />
      )}
    </section>
  )
}

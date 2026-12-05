import { useTranslation } from 'react-i18next'
import { errorMessage } from '@/api/problem'
import { useUserLikedFilms } from '@/api/likes'
import { ErrorState } from '@/components/ErrorState'
import { Pagination } from '@/components/Pagination'
import { usePageParam } from '@/hooks/usePageParam'
import { useProfileContext } from './profileContext'
import { PosterGrid, PosterTile, SectionHeading } from './ui'

/** Profil tabı: bəyənilən filmlər, son bəyənilənlər əvvəldə. */
export function ProfileLikes() {
  const { t } = useTranslation()
  const profile = useProfileContext()
  const [page, setPage] = usePageParam()
  const liked = useUserLikedFilms(profile.userName, page)
  const items = liked.data?.items ?? []

  return (
    <section>
      <SectionHeading>{t('profile.likedFilms')}</SectionHeading>
      {liked.isError && <ErrorState message={errorMessage(liked.error, t)} />}
      {liked.isSuccess && items.length === 0 && <p className="text-sm text-muted-foreground">{t('profile.likesEmpty')}</p>}
      <PosterGrid dim={liked.isPlaceholderData}>
        {items.map(({ title }) => <PosterTile key={title.id} title={title} liked />)}
      </PosterGrid>
      {liked.data && (
        <Pagination page={page} hasMore={liked.data.hasMore} onChange={setPage} disabled={liked.isPlaceholderData}
          className="mt-6 border-t border-border pt-4" />
      )}
    </section>
  )
}

import { Heart, Repeat } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { errorMessage } from '@/api/problem'
import { useWatched } from '@/api/logs'
import { useUserDiary } from '@/api/users'
import { ErrorState } from '@/components/ErrorState'
import { Pagination } from '@/components/Pagination'
import { Poster } from '@/components/Poster'
import { usePageParam } from '@/hooks/usePageParam'
import { cn } from '@/lib/utils'
import { useProfileContext } from './profileContext'
import { CalendarBadge, diaryDate, SectionHeading, Stars } from './ui'

/** Sütunlar: ay | gün | film | çıxış ili | qiymət | bəyənmə | təkrar. Telefonda ikinci dərəcəlilər gizlənir. */
const COLS = 'grid grid-cols-[3rem_2rem_minmax(0,1fr)_auto] items-center gap-x-3 sm:grid-cols-[5rem_3rem_minmax(0,1fr)_4rem_7rem_4.5rem_4.5rem] sm:gap-x-4'

/** Profil tabı: gündəlik cədvəli — ayın ilk sətrində təqvim vərəqi, böyük gün rəqəmi, plakat, ad, ulduzlar. */
export function ProfileDiary() {
  const { t } = useTranslation()
  const profile = useProfileContext()
  const [page, setPage] = usePageParam()
  const diary = useUserDiary(profile.userName, page)
  const items = diary.data?.items ?? []
  const isWatched = useWatched()

  return (
    <section>
      <SectionHeading className="mb-0">{t('profile.tabs.diary')}</SectionHeading>
      {diary.isError && <ErrorState message={errorMessage(diary.error, t)} />}
      {diary.isSuccess && items.length === 0 && <p className="mt-4 text-sm text-muted-foreground">{t('profile.diaryEmpty')}</p>}

      {items.length > 0 && (
        <div className={cn(COLS, 'bg-card/60 py-2 text-[11px] tracking-[0.08em] text-muted-foreground uppercase')} aria-hidden>
          <span className="pl-2 text-center">{t('profile.diaryCols.month')}</span>
          <span className="text-center">{t('profile.diaryCols.day')}</span>
          <span>{t('profile.diaryCols.film')}</span>
          <span className="hidden text-center sm:block">{t('profile.diaryCols.released')}</span>
          <span className="text-center">{t('profile.diaryCols.rating')}</span>
          <span className="hidden text-center sm:block">{t('profile.diaryCols.like')}</span>
          <span className="hidden text-center sm:block">{t('profile.diaryCols.rewatch')}</span>
        </div>
      )}

      <ul className={cn('flex flex-col', diary.isPlaceholderData && 'opacity-60')}>
        {items.map((item, i) => {
          const firstOfMonth = i === 0 || items[i - 1].watchedOn.slice(0, 7) !== item.watchedOn.slice(0, 7)
          return (
            <li key={item.logId} className={cn(COLS, 'border-b border-border py-3')}>
              <span className="flex justify-center">{firstOfMonth && <CalendarBadge iso={item.watchedOn} />}</span>
              <span className="text-center text-2xl font-light text-muted-foreground tabular-nums sm:text-3xl">
                {String(diaryDate(item.watchedOn).getDate()).padStart(2, '0')}
              </span>
              <span className="flex min-w-0 items-center gap-3">
                <Link to={`/titles/${item.title.id}`} className="group w-9 shrink-0 sm:w-11" tabIndex={-1} aria-hidden>
                  <Poster path={item.title.posterPath} name={item.title.name} watched={isWatched(item.title)} />
                </Link>
                <Link to={`/titles/${item.title.id}`} className="line-clamp-2 text-base font-bold break-words hover:text-brand sm:text-lg">
                  {item.title.name}
                </Link>
              </span>
              <span className="hidden text-center text-sm text-muted-foreground tabular-nums sm:block">{item.title.releaseYear}</span>
              <span className="text-center text-base text-brand sm:text-lg"><Stars value={item.rating} /></span>
              <span className="hidden justify-center sm:flex">
                {item.liked && <Heart className="size-4 fill-current text-muted-foreground" aria-label={t('profile.diaryCols.like')} />}
              </span>
              <span className="hidden justify-center sm:flex">
                {item.isRewatch && <Repeat className="size-4 text-muted-foreground" aria-label={t('reviewPage.rewatch')} />}
              </span>
            </li>
          )
        })}
      </ul>

      {diary.data && (
        <Pagination page={page} hasMore={diary.data.hasMore} onChange={setPage} disabled={diary.isPlaceholderData} className="mt-6" />
      )}
    </section>
  )
}

import { AlignLeft, Repeat } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { errorMessage } from '@/api/problem'
import type { DiaryEntryDto } from '@/api/types'
import { useUserDiary } from '@/api/users'
import { ErrorState } from '@/components/ErrorState'
import { Pagination } from '@/components/Pagination'
import { Poster } from '@/components/Poster'
import { RatingBadge } from '@/components/RatingBadge'
import { usePageParam } from '@/hooks/usePageParam'
import { cn } from '@/lib/utils'
import { useProfileContext } from './profileContext'

/** "2026-12-03" → yerli tarix (saat qurşağı sürüşməsin deyə gün ortası kimi oxunur). */
const toDate = (iso: string) => new Date(`${iso}T12:00:00`)

/** Ardıcıl qeydləri aya görə qruplaşdırır (siyahı artıq tarixə görə sıralıdır). */
function groupByMonth(items: DiaryEntryDto[]) {
  const groups: { key: string; label: string; items: DiaryEntryDto[] }[] = []
  for (const item of items) {
    const key = item.watchedOn.slice(0, 7)
    let group = groups.at(-1)
    if (group?.key !== key) {
      const label = toDate(item.watchedOn).toLocaleDateString('az-AZ', { month: 'long', year: 'numeric' })
      group = { key, label, items: [] }
      groups.push(group)
    }
    group.items.push(item)
  }
  return groups
}

/** Profil tabı: Letterboxd "Diary" — ay başlıqları, gün, plakat, film, ulduz, yenidən baxış, rəy. */
export function ProfileDiary() {
  const { t } = useTranslation()
  const profile = useProfileContext()
  const [page, setPage] = usePageParam()
  const diary = useUserDiary(profile.userName, page)
  const groups = groupByMonth(diary.data?.items ?? [])

  return (
    <section>
      {diary.isError && <ErrorState message={errorMessage(diary.error, t)} />}
      {diary.isSuccess && groups.length === 0 && <p className="text-sm text-muted-foreground">{t('profile.diaryEmpty')}</p>}

      <div className={cn('flex flex-col gap-6', diary.isPlaceholderData && 'opacity-60')}>
        {groups.map(group => (
          <div key={group.key}>
            <h3 className="mb-1 border-b border-border pb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              {group.label}
            </h3>
            <ul className="flex flex-col divide-y divide-border">
              {group.items.map(item => (
                <li key={item.logId} className="flex items-center gap-4 py-2.5">
                  <span className="w-8 shrink-0 text-center text-xl font-semibold text-muted-foreground tabular-nums">
                    {toDate(item.watchedOn).getDate()}
                  </span>
                  <Link to={`/titles/${item.title.id}`} className="w-10 shrink-0" tabIndex={-1} aria-hidden>
                    <Poster path={item.title.posterPath} name={item.title.name} />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link to={`/titles/${item.title.id}`} className="line-clamp-1 font-medium break-words hover:text-brand">
                      {item.title.name}
                    </Link>
                    {item.title.releaseYear && <span className="text-xs text-muted-foreground">{item.title.releaseYear}</span>}
                  </div>
                  <RatingBadge value={item.rating} />
                  <span className="flex w-12 shrink-0 items-center justify-end gap-2 text-muted-foreground">
                    {item.isRewatch && <Repeat className="size-4" aria-label={t('reviewPage.rewatch')} />}
                    {item.hasReview && (
                      <Link to={`/reviews/${item.logId}`} className="hover:text-foreground" aria-label={t('reviewPage.open')} title={t('reviewPage.open')}>
                        <AlignLeft className="size-4" aria-hidden />
                      </Link>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {diary.data && (
        <Pagination page={page} hasMore={diary.data.hasMore} onChange={setPage} disabled={diary.isPlaceholderData} />
      )}
    </section>
  )
}

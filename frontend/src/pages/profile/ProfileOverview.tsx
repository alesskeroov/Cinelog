import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useWatched } from '@/api/logs'
import type { ProfileDto } from '@/api/types'
import { useUserDiary, useUserRatings } from '@/api/users'
import { useUserWatchlist } from '@/api/watchlist'
import { FavoritesDialog } from '@/components/FavoritesDialog'
import { Poster } from '@/components/Poster'
import { useProfileContext } from './profileContext'
import { CalendarBadge, diaryDate, HeadingLink, PosterTile, SectionHeading } from './ui'

const RECENT = 4
const WATCHLIST_PREVIEW = 5
const DIARY_PREVIEW = 6

/**
 * Letterboxd üslubunda iki sütun: solda sevimlilər və son qiymətləndirmələr (plakatlar orta ölçüdə),
 * sağda dar yan panel — uyğunluq və "İzləyəcəyəm" önizləməsi. Telefonda hamısı alt-alta.
 */
export function ProfileOverview() {
  const profile = useProfileContext()
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_19.5rem] lg:gap-16">
      <div className="flex min-w-0 flex-col gap-10">
        <FavoritesSection profile={profile} />
        <RecentSection profile={profile} />
      </div>
      <aside className="flex min-w-0 flex-col gap-10">
        {profile.match && <MatchSection profile={profile} />}
        <WatchlistPreview profile={profile} />
        <DiaryPreview profile={profile} />
      </aside>
    </div>
  )
}

function MatchSection({ profile }: { profile: ProfileDto }) {
  const { t } = useTranslation()
  const match = profile.match!
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      {match.percent !== null ? (
        <div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-semibold text-brand tabular-nums">{match.percent}%</span>
            <span className="text-muted-foreground">{t('profile.matchLabel')}</span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{t('profile.sharedCount', { count: match.sharedCount })}</p>
        </div>
      ) : (
        <div>
          <p className="font-medium">{t('profile.fewShared', { count: match.sharedCount })}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t('profile.fewSharedHint')}</p>
        </div>
      )}
      {match.shared.length > 0 && (
        <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-6 lg:grid-cols-3">
          {match.shared.map(s => (
            <Link key={s.title.id} to={`/titles/${s.title.id}`} className="flex flex-col gap-1">
              <Poster path={s.title.posterPath} name={s.title.name} />
              <span className="line-clamp-1 text-xs font-medium">{s.title.name}</span>
              <span className="text-[11px] text-muted-foreground">
                {t('profile.sharedRatings', { mine: s.myRating, name: profile.displayName, theirs: s.theirRating })}
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}

function FavoritesSection({ profile }: { profile: ProfileDto }) {
  const { t } = useTranslation()
  const isWatched = useWatched()
  const [editing, setEditing] = useState(false)
  if (!profile.isMe && profile.favorites.length === 0) return null

  return (
    <section>
      <SectionHeading action={profile.isMe && (
        <button type="button" onClick={() => setEditing(true)}
          className="text-[11px] tracking-[0.12em] text-muted-foreground uppercase hover:text-foreground">{t('profile.editFavorites')}</button>
      )}>{t('profile.favorites')}</SectionHeading>
      {profile.favorites.length === 0
        ? <p className="text-sm text-muted-foreground">{t('profile.favoritesEmpty')}</p>
        : (
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {profile.favorites.map(f => (
              <Link key={f.id} to={`/titles/${f.id}`} title={f.name} className="group">
                <Poster path={f.posterPath} name={f.name} year={f.releaseYear} watched={isWatched(f)} className="shadow-lg" />
              </Link>
            ))}
          </div>
        )}
      {profile.isMe && editing && (
        <FavoritesDialog userName={profile.userName} current={profile.favorites} open={editing} onOpenChange={setEditing} />
      )}
    </section>
  )
}

function RecentSection({ profile }: { profile: ProfileDto }) {
  const { t } = useTranslation()
  const ratings = useUserRatings(profile.userName)
  const items = (ratings.data?.pages[0]?.items ?? []).slice(0, RECENT)
  if (ratings.isSuccess && items.length === 0) return null

  return (
    <section>
      <SectionHeading action={<HeadingLink to={`/u/${profile.userName}/films`}>{t('profile.all')}</HeadingLink>}>
        {t('profile.recentActivity')}
      </SectionHeading>
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {items.map(r => (
          <PosterTile key={r.title.id} title={r.title} rating={r.rating} liked={r.liked} hasReview={Boolean(r.review)} />
        ))}
      </div>
    </section>
  )
}

/** Yan paneldə: izləyəcəyi filmlərdən ilk bir neçəsi, boş yerlər tünd qalır (Letterboxd kimi). */
function WatchlistPreview({ profile }: { profile: ProfileDto }) {
  const { t } = useTranslation()
  const isWatched = useWatched()
  const watchlist = useUserWatchlist(profile.userName, 1)
  if (!watchlist.isSuccess) return null
  const items = watchlist.data.items.slice(0, WATCHLIST_PREVIEW)
  if (items.length === 0 && !profile.isMe) return null

  return (
    <section>
      <SectionHeading action={items.length > 0 && (
        <HeadingLink to={`/u/${profile.userName}/watchlist`}>{t('profile.all')}</HeadingLink>
      )}>{t('profile.tabs.watchlist')}</SectionHeading>
      {items.length === 0
        ? <p className="text-sm text-muted-foreground">{t('profile.watchlistEmpty')}</p>
        : (
          // Letterboxd kimi: plakatlar bir-birinin üstünə düşür, boş yerlər tünd qutudur
          <div className="flex rounded-[4px] ring-1 ring-border">
            {items.map(({ title }, i) => (
              <Link key={title.id} to={`/titles/${title.id}`} title={title.name} style={{ zIndex: WATCHLIST_PREVIEW - i }}
                className="group -ml-[6%] w-[26%] first:ml-0">
                <Poster path={title.posterPath} name={title.name} watched={isWatched(title)} className="rounded-[3px] shadow-[2px_0_6px_rgba(0,0,0,.5)]" />
              </Link>
            ))}
            {Array.from({ length: WATCHLIST_PREVIEW - items.length }, (_, i) => (
              <div key={`empty-${i}`} aria-hidden className="-ml-[6%] aspect-[2/3] w-[26%] border-l border-border first:ml-0" />
            ))}
          </div>
        )}
    </section>
  )
}

/** Yan panel: gündəlikdən son bir neçə sətir — ayın ilk sətrində təqvim vərəqi, sonra gün və ad. */
function DiaryPreview({ profile }: { profile: ProfileDto }) {
  const { t } = useTranslation()
  const diary = useUserDiary(profile.userName, 1)
  const items = (diary.data?.items ?? []).slice(0, DIARY_PREVIEW)
  if (items.length === 0) return null

  return (
    <section>
      <SectionHeading action={<HeadingLink to={`/u/${profile.userName}/diary`}>{t('profile.all')}</HeadingLink>}>
        {t('profile.tabs.diary')}
      </SectionHeading>
      <ul className="flex flex-col">
        {items.map((item, i) => {
          const firstOfMonth = i === 0 || items[i - 1].watchedOn.slice(0, 7) !== item.watchedOn.slice(0, 7)
          return (
            <li key={item.logId} className="flex items-center gap-3 border-b border-border/60 py-1.5 text-sm last:border-0">
              <span className="w-10 shrink-0">{firstOfMonth && <CalendarBadge iso={item.watchedOn} small />}</span>
              <span className="w-5 shrink-0 text-right text-muted-foreground tabular-nums">{diaryDate(item.watchedOn).getDate()}</span>
              <Link to={`/titles/${item.title.id}`} className="min-w-0 flex-1 truncate hover:text-brand">
                {item.title.name}{item.title.releaseYear && <span className="text-muted-foreground">, {item.title.releaseYear}</span>}
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

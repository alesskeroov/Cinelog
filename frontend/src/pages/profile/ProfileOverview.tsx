import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useWatched } from '@/api/logs'
import type { ProfileDto } from '@/api/types'
import { useUserDiary, useUserRatings } from '@/api/users'
import { useUserWatchlist } from '@/api/watchlist'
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

type Shared = NonNullable<ProfileDto['match']>['shared'][number]

const METER_BLOCKS = 10
/** Bundan az fərq "mübahisə" sayılmır — onda yalnız razılaşılan film göstərilir. */
const DEBATE_MIN_DIFF = 1

function matchTier(percent: number) {
  if (percent >= 90) return 'soulmates'
  if (percent >= 75) return 'kindred'
  if (percent >= 60) return 'commonGround'
  if (percent >= 40) return 'different'
  return 'opposites'
}

const diff = (s: Shared) => Math.abs(s.myRating - s.theirRating)

/** Ən çox razılaşılan (fərq ən az, bərabərdirsə ikisinin də çox bəyəndiyi) və ən çox fərqlənən film. */
function pickHighlights(shared: Shared[]) {
  if (shared.length === 0) return { agree: null, debate: null }
  const agree = [...shared].sort((a, b) => diff(a) - diff(b) || (b.myRating + b.theirRating) - (a.myRating + a.theirRating))[0]
  const debate = [...shared].sort((a, b) => diff(b) - diff(a))[0]
  return { agree, debate: debate !== agree && diff(debate) >= DEBATE_MIN_DIFF ? debate : null }
}

/**
 * Uyğunluq "verdikt" kimi: başlıq (Ruh əkizləri…), 10 blokluq ölçü, ən çox razılaşdığınız və
 * ən çox mübahisəli film, qalanları üst-üstə düşən plakat yığını.
 */
function MatchSection({ profile }: { profile: ProfileDto }) {
  const { t } = useTranslation()
  const match = profile.match!
  const { agree, debate } = pickHighlights(match.shared)
  const rest = match.shared.filter(s => s !== agree && s !== debate)
  const shown = match.shared.length - rest.length
  const more = match.sharedCount - shown

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card p-5">
      {match.percent !== null ? (
        <>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <span className="inline-block rounded-full border border-brand/30 bg-brand/10 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[.12em] text-brand">
                {t('profile.verdict')}
              </span>
              <h3 className="mt-2 text-xl font-semibold leading-tight">{t(`profile.tier.${matchTier(match.percent)}`)}</h3>
              <p className="mt-0.5 text-sm text-muted-foreground">{t('profile.sharedCount', { count: match.sharedCount })}</p>
            </div>
            <div className="text-right">
              <div className="animate-in fade-in zoom-in-90 text-[2.6rem] font-extrabold leading-none text-brand tabular-nums duration-500">
                {match.percent}%
              </div>
              <div className="mt-1 text-xs text-muted-foreground">{t('profile.matchLabel')}</div>
            </div>
          </div>
          <MatchMeter percent={match.percent} />
        </>
      ) : (
        <div>
          <p className="font-medium">{t('profile.fewShared', { count: match.sharedCount })}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t('profile.fewSharedHint')}</p>
        </div>
      )}

      {agree && (
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <HighlightCard item={agree} kind="agree" otherName={profile.displayName} />
          {debate && <HighlightCard item={debate} kind="debate" otherName={profile.displayName} />}
        </div>
      )}

      {(rest.length > 0 || more > 0) && (
        <div className="group/fan mt-4 flex items-center gap-3">
          <div className="flex">
            {rest.map(s => (
              <Link key={s.title.id} to={`/titles/${s.title.id}`} title={s.title.name}
                className="-ml-4 w-11 shrink-0 transition-[margin] duration-200 first:ml-0 group-hover/fan:-ml-1.5 group-hover/fan:first:ml-0">
                <Poster path={s.title.posterPath} name={s.title.name} className="rounded-[4px] ring-2 ring-card" />
              </Link>
            ))}
          </div>
          {more > 0 && <span className="text-sm text-muted-foreground">{t('profile.moreShared', { count: more })}</span>}
        </div>
      )}
    </section>
  )
}

/** 10 blok: dolu, qismən dolu (faizin qalığı qədər), boş. */
function MatchMeter({ percent }: { percent: number }) {
  return (
    <div className="mt-4 flex gap-1" aria-hidden>
      {Array.from({ length: METER_BLOCKS }, (_, i) => {
        const fill = Math.min(1, Math.max(0, percent / 10 - i))
        return (
          <span key={i} className="h-2 flex-1 overflow-hidden rounded-[3px] bg-border">
            <span className="block h-full bg-brand" style={{ width: `${fill * 100}%` }} />
          </span>
        )
      })}
    </div>
  )
}

function HighlightCard({ item, kind, otherName }: { item: Shared; kind: 'agree' | 'debate'; otherName: string }) {
  const { t } = useTranslation()
  return (
    <Link to={`/titles/${item.title.id}`}
      className="flex items-center gap-3 rounded-xl border border-border bg-background/40 p-2.5 transition-colors hover:border-muted-foreground/40">
      <div className="w-12 shrink-0">
        <Poster path={item.title.posterPath} name={item.title.name} className="rounded-[4px]" />
      </div>
      <div className="min-w-0">
        <div className={`text-[10.5px] font-bold uppercase tracking-[.12em] ${kind === 'agree' ? 'text-brand' : 'text-orange-400'}`}>
          {kind === 'agree' ? `✓ ${t('profile.mostInSync')}` : `⚡ ${t('profile.upForDebate')}`}
        </div>
        <div className="mt-1 line-clamp-2 text-sm font-semibold leading-tight">{item.title.name}</div>
        <div className="mt-1 text-xs text-muted-foreground">
          {t('profile.sharedRatings', { mine: item.myRating, name: otherName, theirs: item.theirRating })}
        </div>
      </div>
    </Link>
  )
}

/** Letterboxd kimi: sevimlilər yalnız Ayarlarda dəyişir; profildə sadəcə göstərilir. */
function FavoritesSection({ profile }: { profile: ProfileDto }) {
  const { t } = useTranslation()
  const isWatched = useWatched()
  if (!profile.isMe && profile.favorites.length === 0) return null

  return (
    <section>
      <SectionHeading>{t('profile.favorites')}</SectionHeading>
      {profile.favorites.length === 0
        ? (
          <p className="text-sm text-muted-foreground">
            <Link to="/settings" className="hover:text-foreground">{t('profile.favoritesEmptyMine')}</Link>
          </p>
        )
        : (
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {profile.favorites.map(f => (
              <Link key={f.id} to={`/titles/${f.id}`} title={f.name} className="group">
                <Poster path={f.posterPath} name={f.name} year={f.releaseYear} watched={isWatched(f)} className="shadow-lg" />
              </Link>
            ))}
          </div>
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

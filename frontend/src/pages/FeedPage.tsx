import { AlignLeft, BookmarkPlus, Repeat, Rss, Star, Zap } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { useFeed } from '@/api/feed'
import { useWatched } from '@/api/logs'
import { useMatches } from '@/api/matches'
import { errorMessage } from '@/api/problem'
import { useAuth } from '@/auth/useAuth'
import { useOpenTmdbTitle, usePopularTitles } from '@/api/titles'
import type { FeedItemDto } from '@/api/types'
import { Avatar } from '@/components/Avatar'
import { ErrorState } from '@/components/ErrorState'
import { PersonCard } from '@/components/PersonCard'
import { Poster } from '@/components/Poster'
import { SpoilerText } from '@/components/SpoilerText'
import { AddToListDialog } from '@/components/lists/AddToListDialog'
import { Button } from '@/components/ui/button'
import { mergeFeedItems, relativeTime } from '@/lib/feed'
import { usePager } from '@/lib/usePager'
import { Pagination } from '@/components/Pagination'
import { currentLocale } from '@/i18n'

/** Daxil olmuş istifadəçinin ana səhifəsi: izlədiklərinin fəaliyyəti + yanda uyğunluqlar və populyarlar. */
export function FeedPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const feed = useFeed()
  const matches = useMatches()
  const pager = usePager(feed, '', 'activity')
  const items = useMemo(() => mergeFeedItems(pager.items), [pager.items])
  // Üstdəki poster sırası həmişə ən təzə qeydlərdən (1-ci səhifə) qurulur
  const latest = useMemo(() => mergeFeedItems(feed.data?.pages[0]?.items ?? []), [feed.data])
  // Lent kartında "Səninlə 96% uyğun" göstərmək üçün: istifadəçi adı → faiz
  const percents = useMemo(() => new Map(
    (matches.data?.pages ?? []).flatMap(p => p.items).map(m => [m.user.userName, m.percent] as const)), [matches.data])

  const friendsRow = useMemo(() => {
    const seen = new Set<string>()
    return latest.filter(i => !seen.has(i.title.id) && seen.add(i.title.id)).slice(0, 6)
  }, [latest])

  return (
    <div className="grid gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <header className="-mb-4 text-center lg:col-span-2">
        <h1 className="text-2xl font-light tracking-tight text-muted-foreground sm:text-3xl">
          {user ? (
            <Trans i18nKey="feed.welcomeLine" values={{ name: user.displayName }}
              components={{ name: <Link to={`/u/${user.userName}`} className="text-foreground underline decoration-border underline-offset-8 hover:decoration-foreground" /> }} />
          ) : t('feed.title')}
        </h1>
      </header>

      <section aria-labelledby="friends-new" className="min-w-0 lg:col-span-2">
        <SectionHead id="friends-new" title={t('feed.newFromFriends')}
          action={items.length > 0 && <a href="#activity" className="inline-flex items-center gap-1 hover:text-foreground"><Zap className="size-3.5" aria-hidden />{t('feed.allActivity')}</a>} />
        {feed.isError && <ErrorState message={errorMessage(feed.error, t)} />}
        {feed.isSuccess && items.length === 0 && (
          <div className="flex flex-col items-start gap-4 rounded-2xl border border-border bg-card p-6">
            <Rss className="size-6 text-brand" />
            <p className="max-w-md text-muted-foreground">{t('feed.empty')}</p>
            <Button asChild className="min-h-11"><Link to="/discover">{t('feed.toDiscover')}</Link></Button>
          </div>
        )}
        {friendsRow.length > 0 && (
          <ul className="grid grid-cols-3 gap-x-3.5 gap-y-5 sm:grid-cols-6">
            {friendsRow.map(item => <FriendPoster key={item.logId} item={item} />)}
          </ul>
        )}
      </section>

      <div className="flex min-w-0 flex-col gap-10 lg:col-start-1">
        {items.length > 0 && (
          <section id="activity" aria-labelledby="activity-head" className="scroll-mt-20">
            <SectionHead id="activity-head" title={t('feed.activity')} />
            <div className="divide-y divide-border">
              {items.map(item => <FeedItem key={item.logId} item={item} percent={percents.get(item.user.userName) ?? null} />)}
            </div>
            <Pagination page={pager.page} hasMore={pager.hasMore} disabled={pager.loading} onChange={pager.go} />
          </section>
        )}
      </div>

      <aside className="flex flex-col gap-8 lg:col-start-2">
        <TopMatches />
        <Popular />
      </aside>
    </div>
  )
}

/** Letterboxd üslubunda bölmə başlığı: kiçik böyük hərflər + alt xətt, sağda keçid. */
function SectionHead({ id, title, action }: { id: string; title: string; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3 border-b border-border pb-1.5 text-xs tracking-widest text-muted-foreground uppercase">
      <h2 id={id} className="font-medium">{title}</h2>
      {action}
    </div>
  )
}

/** "Dostlardan yeni": poster, altında dostun avatarı (posterə minir), adı və boz ulduzlar. */
function FriendPoster({ item }: { item: FeedItemDto }) {
  const to = item.review ? `/reviews/${item.logId}` : `/titles/${item.title.id}`
  const isWatched = useWatched()
  return (
    <li className="min-w-0">
      {/* Letterboxd kimi: avatar posterin sol alt küncünə minir */}
      <div className="relative">
        <Link to={to} className="group block" aria-label={`${item.title.name} — ${item.user.displayName}`}>
          <Poster path={item.title.posterPath} name={item.title.name} year={item.title.releaseYear} mediaType={item.title.mediaType} watched={isWatched(item.title)} />
        </Link>
        <Link to={`/u/${item.user.userName}`} tabIndex={-1} aria-hidden
          className="absolute -bottom-1 -left-0.5 block aspect-square w-[23%] max-w-11 min-w-8">
          <PosterAvatar name={item.user.displayName} src={item.user.avatarUrl} />
        </Link>
      </div>
      <Link to={`/u/${item.user.userName}`} className="mt-2 block truncate text-[13px] font-semibold text-muted-foreground hover:text-foreground">{item.user.displayName}</Link>
      <div className="mt-1 flex items-center gap-1.5 text-muted-foreground/80">
        <GreyStars value={item.rating} />
        {item.review && <AlignLeft className="size-3.5" aria-hidden />}
        {item.isRewatch && <Repeat className="size-3.5" aria-hidden />}
      </div>
    </li>
  )
}

/**
 * Poster küncündəki avatar (Letterboxd kimi): dairəvi, tünd kontur + kölgə.
 * Şəkil yoxdursa baş hərf yox, boz insan siluyeti göstərilir.
 */
function PosterAvatar({ name, src }: { name: string; src: string | null }) {
  const [failed, setFailed] = useState(false)
  const ring = 'size-full rounded-full shadow-[0_0_0_1px_rgba(0,0,0,.6),0_1px_4px_rgba(0,0,0,.6)]'
  if (src && !failed) return <img src={src} alt={name} onError={() => setFailed(true)} className={`${ring} object-cover`} />
  return (
    <svg viewBox="0 0 40 40" aria-hidden className={`${ring} overflow-hidden bg-[#445566]`}>
      <circle cx="20" cy="15.5" r="7" fill="#99aabb" />
      <path d="M6 40c0-8.5 6.3-14 14-14s14 5.5 14 14z" fill="#99aabb" />
    </svg>
  )
}

/** ★★★½ — kiçik, boz (Letterboxd-dakı dost sırası kimi). */
function GreyStars({ value }: { value: number | null }) {
  const { t } = useTranslation()
  if (value === null || value === undefined) return null
  const full = Math.floor(value)
  return (
    <span className="text-[15px] leading-none tracking-tight" role="img" aria-label={t('feed.ratingLabel', { value })}>
      {'★'.repeat(full)}{value - full >= 0.5 ? '½' : ''}
    </span>
  )
}

function FeedItem({ item, percent }: { item: FeedItemDto; percent: number | null }) {
  const { t } = useTranslation()
  const [listsOpen, setListsOpen] = useState(false)
  const hasRating = item.rating !== null && item.rating !== undefined
  const verb = item.review ? 'feed.reviewed' : item.isRewatch ? 'feed.rewatch' : hasRating ? 'feed.rated' : 'feed.watched'
  const titleUrl = `/titles/${item.title.id}`
  const isWatched = useWatched()

  return (
    <article className="flex gap-3 py-3">
      <Link to={titleUrl} className="group w-12 shrink-0" tabIndex={-1} aria-hidden>
        <Poster path={item.title.posterPath} name={item.title.name} watched={isWatched(item.title)} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <Avatar name={item.user.displayName} src={item.user.avatarUrl} size="sm" className="size-6 text-xs" />
          <Link to={`/u/${item.user.userName}`} className="font-medium hover:underline">{item.user.displayName}</Link>
          <span className="text-muted-foreground">{t(verb)}</span>
          <time dateTime={item.createdAt} title={new Date(item.createdAt).toLocaleString(currentLocale())}
            className="ml-auto text-xs text-muted-foreground">{relativeTime(item.createdAt)}</time>
        </div>
        <div className="mt-1 flex items-baseline gap-2">
          <Link to={titleUrl} className="truncate text-sm font-semibold hover:underline">{item.title.name}</Link>
          {item.title.releaseYear && <span className="shrink-0 text-xs text-muted-foreground">{item.title.releaseYear}</span>}
        </div>
        {hasRating && <Stars value={item.rating!} />}
        {item.review && <div className="mt-1 line-clamp-3 text-sm"><SpoilerText text={item.review} spoiler={item.containsSpoilers} /></div>}
        {item.review && <Link to={`/reviews/${item.logId}`} className="mt-1 inline-block text-xs text-muted-foreground hover:text-foreground">{t('reviewPage.open')}</Link>}

        <div className="mt-auto flex items-center gap-4 pt-1.5 text-xs text-muted-foreground">
          <button type="button" onClick={() => setListsOpen(true)}
            className="-my-2 inline-flex min-h-9 items-center gap-1.5 rounded-md hover:text-foreground">
            <BookmarkPlus className="size-4" aria-hidden />{t('title.actions.addToList')}
          </button>
          {percent !== null && (
            <Link to={`/u/${item.user.userName}`} className="ml-auto font-medium text-brand hover:underline">
              {t('feed.matchWith', { percent })}
            </Link>
          )}
        </div>
      </div>
      {listsOpen && <AddToListDialog titleId={item.title.id} open={listsOpen} onOpenChange={setListsOpen} />}
    </article>
  )
}

/** Yalnız oxunan 5 ulduz (yarım ulduz da göstərilir) + rəqəm. */
function Stars({ value }: { value: number }) {
  const { t } = useTranslation()
  return (
    <div className="mt-0.5 flex items-center gap-1.5" role="img" aria-label={t('feed.ratingLabel', { value })}>
      <span className="flex gap-0.5" aria-hidden>
        {[1, 2, 3, 4, 5].map(n => {
          const fill = Math.max(0, Math.min(1, value - (n - 1)))
          return (
            <span key={n} className="relative size-3.5">
              <Star className="absolute inset-0 size-3.5 text-muted-foreground/40" />
              {fill > 0 && (
                <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                  <Star className="size-3.5 fill-brand text-brand" />
                </span>
              )}
            </span>
          )
        })}
      </span>
      <span className="text-xs font-medium text-brand tabular-nums" aria-hidden>{value}</span>
    </div>
  )
}

function TopMatches() {
  const { t } = useTranslation()
  const matches = useMatches()
  const top = (matches.data?.pages[0]?.items ?? []).slice(0, 3)
  if (top.length === 0) return null

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-medium tracking-widest text-muted-foreground uppercase">{t('feed.matches')}</h2>
        <Link to="/discover" className="text-xs text-muted-foreground hover:text-foreground">{t('feed.allMatches')}</Link>
      </div>
      <div className="flex flex-col">
        {top.map(m => (
          <PersonCard key={m.user.userName} user={m.user} percent={m.percent} sharedCount={m.sharedCount}
            bio={m.bio} ratedCount={m.ratedCount} followers={m.followers} look={m.look} favorites={m.favorites} />
        ))}
      </div>
    </section>
  )
}

function Popular() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const popular = usePopularTitles()
  const { importer } = useOpenTmdbTitle()
  const items = (popular.data ?? []).slice(0, 6)
  const isWatched = useWatched()
  if (items.length === 0) return null

  return (
    <section>
      <h2 className="mb-3 text-xs font-medium tracking-widest text-muted-foreground uppercase">{t('feed.popular')}</h2>
      <div className="grid grid-cols-3 gap-2">
        {items.map(item => (
          <button key={`${item.mediaType}:${item.tmdbId}`} type="button" className="group" aria-label={item.name} disabled={importer.isPending}
            onClick={() => importer.mutate({ mediaType: item.mediaType, tmdbId: item.tmdbId },
              { onSuccess: title => navigate(`/titles/${title.id}`) })}>
            <Poster path={item.posterPath} name={item.name} watched={isWatched(item)} />
          </button>
        ))}
      </div>
    </section>
  )
}

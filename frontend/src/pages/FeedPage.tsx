import { ArrowLeft, ArrowRight, BookmarkPlus, Dices, Rss, Star } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { useFeed } from '@/api/feed'
import { useMatches } from '@/api/matches'
import { errorMessage } from '@/api/problem'
import { useAuth } from '@/auth/useAuth'
import { useNowPlaying, useOpenTmdbTitle, usePopularTitles } from '@/api/titles'
import type { FeedItemDto } from '@/api/types'
import { Avatar } from '@/components/Avatar'
import { ErrorState } from '@/components/ErrorState'
import { PersonCard } from '@/components/PersonCard'
import { Poster } from '@/components/Poster'
import { SpoilerText } from '@/components/SpoilerText'
import { AddToListDialog } from '@/components/lists/AddToListDialog'
import { Button } from '@/components/ui/button'
import { mergeFeedItems, relativeTime } from '@/lib/feed'

/** Daxil olmuş istifadəçinin ana səhifəsi: izlədiklərinin fəaliyyəti + yanda uyğunluqlar və populyarlar. */
export function FeedPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const feed = useFeed()
  const matches = useMatches()
  const items = useMemo(() => mergeFeedItems(feed.data?.pages.flatMap(p => p.items) ?? []), [feed.data])
  // Lent kartında "Səninlə 96% uyğun" göstərmək üçün: istifadəçi adı → faiz
  const percents = useMemo(() => new Map(
    (matches.data?.pages ?? []).flatMap(p => p.items).map(m => [m.user.userName, m.percent] as const)), [matches.data])

  return (
    <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <header className="flex flex-wrap items-end justify-between gap-4 lg:col-span-2">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            {user ? t('feed.welcome', { name: user.displayName }) : t('feed.title')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('feed.subtitle')}</p>
        </div>
        <Button asChild variant="outline">
          <Link to="/tonight"><Dices className="size-4" aria-hidden />{t('tonight.homeButton')}</Link>
        </Button>
      </header>
      <NewReleases />
      <section className="lg:col-start-1" aria-label={t('feed.activity')}>
        <h2 className="mb-3 border-b border-border pb-1.5 text-xs font-medium tracking-widest text-muted-foreground uppercase">{t('feed.activity')}</h2>
        {feed.isError && <div className="mt-6"><ErrorState message={errorMessage(feed.error, t)} /></div>}
        {feed.isSuccess && items.length === 0 && (
          <div className="mt-6 flex flex-col items-start gap-4 rounded-2xl border border-border bg-card p-6">
            <Rss className="size-6 text-brand" />
            <p className="max-w-md text-muted-foreground">{t('feed.empty')}</p>
            <Button asChild className="min-h-11"><Link to="/discover">{t('feed.toDiscover')}</Link></Button>
          </div>
        )}

        <div className="divide-y divide-border">
          {items.map(item => <FeedItem key={item.logId} item={item} percent={percents.get(item.user.userName) ?? null} />)}
        </div>
        {feed.hasNextPage && (
          <Button variant="ghost" className="mt-4 min-h-11" disabled={feed.isFetchingNextPage}
            onClick={() => void feed.fetchNextPage()}>{t('feed.more')}</Button>
        )}
      </section>

      <aside className="flex flex-col gap-8 lg:col-start-2 lg:row-start-3">
        <TopMatches />
        <Popular />
      </aside>
    </div>
  )
}

function FeedItem({ item, percent }: { item: FeedItemDto; percent: number | null }) {
  const { t } = useTranslation()
  const [listsOpen, setListsOpen] = useState(false)
  const hasRating = item.rating !== null && item.rating !== undefined
  const verb = item.review ? 'feed.reviewed' : item.isRewatch ? 'feed.rewatch' : hasRating ? 'feed.rated' : 'feed.watched'
  const titleUrl = `/titles/${item.title.id}`

  return (
    <article className="flex gap-3 py-3">
      <Link to={titleUrl} className="group w-12 shrink-0" tabIndex={-1} aria-hidden>
        <Poster path={item.title.posterPath} name={item.title.name} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <Avatar name={item.user.displayName} src={item.user.avatarUrl} size="sm" className="size-6 text-xs" />
          <Link to={`/u/${item.user.userName}`} className="font-medium hover:underline">{item.user.displayName}</Link>
          <span className="text-muted-foreground">{t(verb)}</span>
          <time dateTime={item.createdAt} title={new Date(item.createdAt).toLocaleString('az-AZ')}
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

/** Avtomatik növbəti posterə keçmə aralığı (ms). */
const AUTOPLAY_MS = 3500

/**
 * Səhifənin başında hazırda kinoteatrlarda olan filmlərin sırası (karusel).
 * Sol/sağ oxlar bir poster qədər sürüşdürür, sonda əvvələ qayıdır (dövr). Barmaqla/trackpad ilə də sürüşür.
 * Özü də bir neçə saniyədən bir irəli gedir; siçan üzərində, fokusda və "hərəkəti azalt" ayarında dayanır.
 */
function NewReleases() {
  const { t } = useTranslation()
  const nowPlaying = useNowPlaying()
  const { open, busyId } = useOpenTmdbTitle()
  const items = (nowPlaying.data ?? []).slice(0, 16)
  const trackRef = useRef<HTMLUListElement>(null)
  const pausedRef = useRef(false)

  const step = useCallback((dir: 1 | -1) => {
    const track = trackRef.current
    const first = track?.firstElementChild as HTMLElement | null
    if (!track || !first) return
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0
    const max = track.scrollWidth - track.clientWidth
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const behavior: ScrollBehavior = smooth ? 'smooth' : 'auto'
    // Kənardadırsa o biri başa keç — oxlar dövr edir
    if (dir === 1 && track.scrollLeft >= max - 2) track.scrollTo({ left: 0, behavior })
    else if (dir === -1 && track.scrollLeft <= 2) track.scrollTo({ left: max, behavior })
    else track.scrollBy({ left: dir * (first.offsetWidth + gap), behavior })
  }, [])

  useEffect(() => {
    if (items.length === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setInterval(() => {
      if (!pausedRef.current && !document.hidden) step(1)
    }, AUTOPLAY_MS)
    return () => window.clearInterval(id)
  }, [items.length, step])

  if (items.length === 0) return null

  const arrow = 'grid size-8 place-items-center rounded-full border border-border text-muted-foreground transition hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-brand'

  return (
    <section aria-labelledby="new-releases" className="min-w-0 lg:col-span-2">
      <div className="mb-3 flex items-center gap-3 border-b border-border pb-1.5">
        <h2 id="new-releases" className="text-xs font-medium tracking-widest text-muted-foreground uppercase">{t('feed.newReleases')}</h2>
        <span className="hidden text-xs text-muted-foreground sm:inline">· {t('feed.newReleasesHint')}</span>
        <div className="ml-auto flex gap-1.5">
          <button type="button" aria-label={t('feed.prev')} onClick={() => step(-1)} className={arrow}>
            <ArrowLeft className="size-4" />
          </button>
          <button type="button" aria-label={t('feed.next')} onClick={() => step(1)} className={arrow}>
            <ArrowRight className="size-4" />
          </button>
        </div>
      </div>
      <div
        onMouseEnter={() => { pausedRef.current = true }} onMouseLeave={() => { pausedRef.current = false }}
        onFocus={() => { pausedRef.current = true }} onBlur={() => { pausedRef.current = false }}>
        <ul ref={trackRef}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {items.map(item => (
            <li key={item.tmdbId} className="w-28 shrink-0 snap-start sm:w-32">
              <button type="button" onClick={() => open(item)} disabled={busyId === item.tmdbId}
                className="group flex w-full flex-col gap-1.5 text-left disabled:opacity-60">
                <Poster path={item.posterPath} name={item.name} year={item.releaseYear} mediaType="Movie" />
                <span className="line-clamp-2 min-h-[2lh] text-xs leading-snug font-medium" title={item.name}>{item.name}</span>
              </button>
            </li>
          ))}
        </ul>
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
  if (items.length === 0) return null

  return (
    <section>
      <h2 className="mb-3 text-xs font-medium tracking-widest text-muted-foreground uppercase">{t('feed.popular')}</h2>
      <div className="grid grid-cols-3 gap-2">
        {items.map(item => (
          <button key={`${item.mediaType}:${item.tmdbId}`} type="button" className="group" aria-label={item.name} disabled={importer.isPending}
            onClick={() => importer.mutate({ mediaType: item.mediaType, tmdbId: item.tmdbId },
              { onSuccess: title => navigate(`/titles/${title.id}`) })}>
            <Poster path={item.posterPath} name={item.name} />
          </button>
        ))}
      </div>
    </section>
  )
}

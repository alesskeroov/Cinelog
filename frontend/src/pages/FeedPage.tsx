import { ArrowLeft, ArrowRight, Rss } from 'lucide-react'
import { useCallback, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { useFeed } from '@/api/feed'
import { useMatches } from '@/api/matches'
import { errorMessage } from '@/api/problem'
import { useNowPlaying, useOpenTmdbTitle, usePopularTitles } from '@/api/titles'
import type { FeedItemDto } from '@/api/types'
import { Avatar } from '@/components/Avatar'
import { timeAgo } from '@/components/chat/timeAgo'
import { ErrorState } from '@/components/ErrorState'
import { PersonCard } from '@/components/PersonCard'
import { Poster } from '@/components/Poster'
import { RatingBadge } from '@/components/RatingBadge'
import { SpoilerText } from '@/components/SpoilerText'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** Daxil olmuş istifadəçinin ana səhifəsi: izlədiklərinin fəaliyyəti + yanda uyğunluqlar və populyarlar. */
export function FeedPage() {
  const { t } = useTranslation()
  const feed = useFeed()
  const items = feed.data?.pages.flatMap(p => p.items) ?? []

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <NewReleases />
      <section className="lg:col-start-1">
        <h1 className="text-2xl font-semibold">{t('feed.title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('feed.subtitle')}</p>

        {feed.isError && <div className="mt-6"><ErrorState message={errorMessage(feed.error, t)} /></div>}
        {feed.isSuccess && items.length === 0 && (
          <div className="mt-6 flex flex-col items-start gap-4 rounded-2xl border border-border bg-card p-6">
            <Rss className="size-6 text-brand" />
            <p className="max-w-md text-muted-foreground">{t('feed.empty')}</p>
            <Button asChild className="min-h-11"><Link to="/discover">{t('feed.toDiscover')}</Link></Button>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3">
          {items.map(item => <FeedItem key={item.logId} item={item} />)}
        </div>
        {feed.hasNextPage && (
          <Button variant="ghost" className="mt-4 min-h-11" disabled={feed.isFetchingNextPage}
            onClick={() => void feed.fetchNextPage()}>{t('feed.more')}</Button>
        )}
      </section>

      <aside className="flex flex-col gap-8 lg:col-start-2 lg:row-start-2">
        <TopMatches />
        <Popular />
      </aside>
    </div>
  )
}

function FeedItem({ item }: { item: FeedItemDto }) {
  const { t } = useTranslation()
  const verb = item.review ? 'feed.reviewed' : item.isRewatch ? 'feed.rewatch' : 'feed.rated'

  return (
    <article className="flex gap-4 rounded-2xl border border-border bg-card p-4">
      <Link to={`/titles/${item.title.id}`} className="w-16 shrink-0 sm:w-20" tabIndex={-1} aria-hidden>
        <Poster path={item.title.posterPath} name={item.title.name} />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <Avatar name={item.user.displayName} src={item.user.avatarUrl} size="sm" className="size-6 text-xs" />
          <Link to={`/u/${item.user.userName}`} className="font-medium hover:underline">{item.user.displayName}</Link>
          <span className="text-muted-foreground">{t(verb)}</span>
          <span className="ml-auto text-xs text-muted-foreground">{timeAgo(item.createdAt)}</span>
        </div>
        <div className="mt-2 flex items-center gap-3">
          <Link to={`/titles/${item.title.id}`} className="truncate font-semibold hover:underline">{item.title.name}</Link>
          {item.title.releaseYear && <span className="text-xs text-muted-foreground">{item.title.releaseYear}</span>}
          <RatingBadge value={item.rating} />
        </div>
        {item.review && <div className="mt-2"><SpoilerText text={item.review} spoiler={item.containsSpoilers} /></div>}
      </div>
    </article>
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

  const arrow = 'absolute top-[calc(50%-0.75rem)] z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white shadow-md backdrop-blur-sm transition hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-brand'

  return (
    <section aria-labelledby="new-releases" className="min-w-0 lg:col-span-2">
      <div className="mb-3 flex items-baseline justify-between border-b border-border pb-1.5">
        <h2 id="new-releases" className="text-xs font-medium tracking-widest text-muted-foreground uppercase">{t('feed.newReleases')}</h2>
        <span className="text-xs text-muted-foreground">{t('feed.newReleasesHint')}</span>
      </div>
      <div className="relative"
        onMouseEnter={() => { pausedRef.current = true }} onMouseLeave={() => { pausedRef.current = false }}
        onFocus={() => { pausedRef.current = true }} onBlur={() => { pausedRef.current = false }}>
        <ul ref={trackRef}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {items.map(item => (
            <li key={item.tmdbId} className="w-28 shrink-0 snap-start sm:w-32">
              <button type="button" onClick={() => open(item)} disabled={busyId === item.tmdbId}
                className="group flex w-full flex-col gap-1.5 text-left disabled:opacity-60">
                <Poster path={item.posterPath} name={item.name} year={item.releaseYear} mediaType="Movie"
                  className="transition-transform group-hover:scale-[1.03]" />
                <span className="line-clamp-1 text-xs font-medium">{item.name}</span>
              </button>
            </li>
          ))}
        </ul>
        <button type="button" aria-label={t('feed.prev')} onClick={() => step(-1)} className={cn(arrow, 'left-2')}>
          <ArrowLeft className="size-5" />
        </button>
        <button type="button" aria-label={t('feed.next')} onClick={() => step(1)} className={cn(arrow, 'right-2')}>
          <ArrowRight className="size-5" />
        </button>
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
          <button key={`${item.mediaType}:${item.tmdbId}`} type="button" aria-label={item.name} disabled={importer.isPending}
            onClick={() => importer.mutate({ mediaType: item.mediaType, tmdbId: item.tmdbId },
              { onSuccess: title => navigate(`/titles/${title.id}`) })}>
            <Poster path={item.posterPath} name={item.name} />
          </button>
        ))}
      </div>
    </section>
  )
}

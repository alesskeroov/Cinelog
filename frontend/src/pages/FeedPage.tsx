import { AlignLeft, ArrowLeft, ArrowRight, BookmarkPlus, Dices, Repeat, Rss, Star, Zap } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { useFeed } from '@/api/feed'
import { useWatched } from '@/api/logs'
import { useMatches } from '@/api/matches'
import { errorMessage } from '@/api/problem'
import { useAuth } from '@/auth/useAuth'
import { useNowPlaying, useOpenTmdbTitle, usePopularTitles } from '@/api/titles'
import type { FeedItemDto } from '@/api/types'
import { Avatar } from '@/components/Avatar'
import { ErrorState } from '@/components/ErrorState'
import { LikeButton } from '@/components/LikeButton'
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

  const friendsRow = useMemo(() => {
    const seen = new Set<string>()
    return items.filter(i => !seen.has(i.title.id) && seen.add(i.title.id)).slice(0, 6)
  }, [items])
  const reviews = useMemo(() => items.filter(i => i.review).slice(0, 6), [items])

  return (
    <div className="grid gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <header className="flex flex-col items-center gap-4 text-center lg:col-span-2">
        <h1 className="text-2xl font-light tracking-tight text-muted-foreground sm:text-3xl">
          {user ? (
            <Trans i18nKey="feed.welcomeLine" values={{ name: user.displayName }}
              components={{ name: <Link to={`/u/${user.userName}`} className="text-foreground underline decoration-border underline-offset-8 hover:decoration-foreground" /> }} />
          ) : t('feed.title')}
        </h1>
        <Button asChild variant="outline" size="sm">
          <Link to="/tonight"><Dices className="size-4" aria-hidden />{t('tonight.homeButton')}</Link>
        </Button>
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
          <ul className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-6">
            {friendsRow.map(item => <FriendPoster key={item.logId} item={item} />)}
          </ul>
        )}
      </section>

      <NewReleases />

      <div className="flex min-w-0 flex-col gap-10 lg:col-start-1">
        {reviews.length > 0 && (
          <section aria-labelledby="friends-reviews">
            <SectionHead id="friends-reviews" title={t('feed.friendsReviews')} />
            <ul className="grid gap-x-10 sm:grid-cols-2">
              {reviews.map(item => <ReviewCard key={item.logId} item={item} />)}
            </ul>
          </section>
        )}

        {items.length > 0 && (
          <section id="activity" aria-labelledby="activity-head" className="scroll-mt-20">
            <SectionHead id="activity-head" title={t('feed.activity')} />
            <div className="divide-y divide-border">
              {items.map(item => <FeedItem key={item.logId} item={item} percent={percents.get(item.user.userName) ?? null} />)}
            </div>
            {feed.hasNextPage && (
              <Button variant="ghost" className="mt-4 min-h-11" disabled={feed.isFetchingNextPage}
                onClick={() => void feed.fetchNextPage()}>{t('feed.more')}</Button>
            )}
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
      <Link to={to} className="group block" aria-label={`${item.title.name} — ${item.user.displayName}`}>
        <Poster path={item.title.posterPath} name={item.title.name} year={item.title.releaseYear} mediaType={item.title.mediaType} watched={isWatched(item.title)} />
      </Link>
      <Link to={`/u/${item.user.userName}`} className="relative -mt-6 ml-1.5 block w-fit rounded-full ring-2 ring-background">
        <Avatar name={item.user.displayName} src={item.user.avatarUrl} size="md" />
      </Link>
      <Link to={`/u/${item.user.userName}`} className="mt-1 block truncate text-sm font-semibold hover:text-brand">{item.user.displayName}</Link>
      <div className="flex items-center gap-1.5 text-muted-foreground">
        <GreyStars value={item.rating} />
        {item.review && <AlignLeft className="size-3.5" aria-hidden />}
        {item.isRewatch && <Repeat className="size-3.5" aria-hidden />}
      </div>
    </li>
  )
}

/** ★★★½ — kiçik, boz (Letterboxd-dakı dost sırası kimi). */
function GreyStars({ value }: { value: number | null }) {
  const { t } = useTranslation()
  if (value === null || value === undefined) return null
  const full = Math.floor(value)
  return (
    <span className="text-sm leading-none tracking-tight" role="img" aria-label={t('feed.ratingLabel', { value })}>
      {'★'.repeat(full)}{value - full >= 0.5 ? '½' : ''}
    </span>
  )
}

/** Dostun rəyi: poster, avatar+ad, böyük serif başlıq + il, yaşıl ulduzlar, rəy mətni, "Rəyi bəyən N". */
function ReviewCard({ item }: { item: FeedItemDto }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const isWatched = useWatched()
  const own = user?.userName.toLowerCase() === item.user.userName.toLowerCase()
  const hasRating = item.rating !== null && item.rating !== undefined
  const full = hasRating ? Math.floor(item.rating!) : 0
  return (
    <li className="border-b border-border py-5">
      <div className="flex gap-4">
        <Link to={`/titles/${item.title.id}`} className="group w-[70px] shrink-0" tabIndex={-1} aria-hidden>
          <Poster path={item.title.posterPath} name={item.title.name} watched={isWatched(item.title)} />
        </Link>
        <div className="min-w-0">
          <Link to={`/u/${item.user.userName}`} className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
            <Avatar name={item.user.displayName} src={item.user.avatarUrl} size="sm" className="size-6 text-xs" />
            {item.user.displayName}
          </Link>
          <h3 className="mt-1.5 font-serif text-xl leading-snug font-bold">
            <Link to={`/reviews/${item.logId}`} className="hover:text-brand">{item.title.name}</Link>
            {item.title.releaseYear && <span className="ml-2 font-sans text-base font-normal text-muted-foreground">{item.title.releaseYear}</span>}
          </h3>
          {hasRating && (
            <span className="mt-1 block text-[15px] leading-none tracking-tight text-brand" role="img" aria-label={t('feed.ratingLabel', { value: item.rating })}>
              {'★'.repeat(full)}{item.rating! - full >= 0.5 ? '½' : ''}
            </span>
          )}
        </div>
      </div>
      <div className="mt-4 line-clamp-4 font-serif text-[15px] leading-relaxed text-foreground/80">
        <SpoilerText text={item.review!} spoiler={item.containsSpoilers} />
      </div>
      <div className="mt-3">
        <LikeButton kind="reviews" id={item.logId} liked={item.likedByMe} count={item.likeCount} own={own}
          label={t('reviews.likeReview')} className="-ml-1.5" />
      </div>
    </li>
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
  const isWatched = useWatched()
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
                <Poster path={item.posterPath} name={item.name} year={item.releaseYear} mediaType="Movie" watched={isWatched({ tmdbId: item.tmdbId, mediaType: 'Movie' })} />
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

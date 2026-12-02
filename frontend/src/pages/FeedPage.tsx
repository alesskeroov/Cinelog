import { Rss } from 'lucide-react'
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
      <div className="flex flex-col gap-3">
        {top.map(m => (
          <PersonCard key={m.user.userName} user={m.user} percent={m.percent} sharedCount={m.sharedCount}
            bio={m.bio} ratedCount={m.ratedCount} followers={m.followers} look={m.look} favorites={m.favorites} />
        ))}
      </div>
    </section>
  )
}

/**
 * Səhifənin başında soldan sağa fasiləsiz sürüşən sıra: hazırda kinoteatrlarda olan filmlər.
 * Sonsuz dövr üçün siyahı iki dəfə çəkilir (ikinci nüsxə ekran oxuyucudan və Tab-dan gizlidir).
 * Siçan üzərinə gələndə və ya klaviatura ilə fokusda dayanır; "hərəkəti azalt" ayarında adi sürüşən siyahıdır.
 */
function NewReleases() {
  const { t } = useTranslation()
  const nowPlaying = useNowPlaying()
  const { open, busyId } = useOpenTmdbTitle()
  const items = (nowPlaying.data ?? []).slice(0, 16)
  if (items.length === 0) return null

  const list = (copy: boolean) => (
    <ul aria-hidden={copy || undefined} className={cn('flex shrink-0 gap-3 pr-3', copy && 'motion-reduce:hidden')}>
      {items.map(item => (
        <li key={item.tmdbId} className="w-28 shrink-0 sm:w-32">
          <button type="button" onClick={() => open(item)} disabled={busyId === item.tmdbId} tabIndex={copy ? -1 : undefined}
            className="group flex w-full flex-col gap-1.5 text-left disabled:opacity-60">
            <Poster path={item.posterPath} name={item.name} year={item.releaseYear} mediaType="Movie"
              className="transition-transform group-hover:scale-[1.03]" />
            <span className="line-clamp-1 text-xs font-medium">{item.name}</span>
          </button>
        </li>
      ))}
    </ul>
  )

  return (
    <section aria-labelledby="new-releases" className="min-w-0 lg:col-span-2">
      <div className="mb-3 flex items-baseline justify-between border-b border-border pb-1.5">
        <h2 id="new-releases" className="text-xs font-medium tracking-widest text-muted-foreground uppercase">{t('feed.newReleases')}</h2>
        <span className="text-xs text-muted-foreground">{t('feed.newReleasesHint')}</span>
      </div>
      {/* Kənarlarda yumşaq solma: posterlər birdən kəsilmir */}
      <div className="group/marquee overflow-hidden py-1 [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)] motion-reduce:overflow-x-auto">
        <div className="flex w-max animate-marquee-reverse [animation-duration:60s] group-hover/marquee:[animation-play-state:paused] group-focus-within/marquee:[animation-play-state:paused]">
          {list(false)}
          {list(true)}
        </div>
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

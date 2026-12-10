import { ExternalLink, Eye, Heart, Star } from 'lucide-react'
import { Fragment, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import { useMyLogs } from '@/api/logs'
import { errorMessage } from '@/api/problem'
import { useTitle, useTitleDetails, useTitleStats } from '@/api/titles'
import { useAuth } from '@/auth/useAuth'
import type { MyLogDto, TitleDetailsDto, TitleDto } from '@/api/types'
import { ErrorState } from '@/components/ErrorState'
import { LogDialog } from '@/components/LogDialog'
import { TitleReviews } from '@/components/TitleReviews'
import { Poster } from '@/components/Poster'
import { GenreChips, TitleCredits } from '@/components/title/TitleCredits'
import { TitleActions } from '@/components/title/TitleActions'
import { TitleRatings } from '@/components/title/TitleRatings'
import { compactNumber } from '@/lib/displayNames'
import { backdropUrl } from '@/lib/tmdbImage'
import { bleedMask } from '@/lib/bleedMask'
import { useHeroNav } from '@/lib/heroNav'

export function TitlePage() {
  const { id = '' } = useParams()
  const { t } = useTranslation()
  const { status } = useAuth()
  const title = useTitle(id)
  const details = useTitleDetails(id)
  const stats = useTitleStats(id)
  const authenticated = status === 'authenticated'
  const myLogs = useMyLogs(id, authenticated)
  const [dialog, setDialog] = useState<{ open: boolean; existing?: MyLogDto }>({ open: false })
  useHeroNav(Boolean(title.data?.backdropPath))

  if (title.isPending) return <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
  if (title.isError) return <ErrorState message={errorMessage(title.error, t)} />

  const data = title.data
  const extra = details.data
  const backdrop = backdropUrl(data.backdropPath)

  const openLog = (existing?: MyLogDto) => setDialog({ open: true, existing })

  return (
    <article>
      <div className="relative -mx-4 -mt-6 h-56 overflow-hidden bg-card md:-mx-8 md:-mt-10 md:h-[28.5rem]" style={bleedMask}>
        {backdrop && <img src={backdrop} alt="" className="size-full object-cover opacity-60" />}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
      </div>

      {/*
        Telefon: bir sütun (poster → başlıq → panel → bölmələr).
        Planşet: poster | (başlıq, panel, bölmələr). Kompüter: poster | (başlıq, bölmələr) | panel — Letterboxd kimi.
      */}
      <div className="relative grid items-start gap-6 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-x-8 xl:grid-cols-[12rem_minmax(0,1fr)_17rem]">
        <aside className="-mt-24 w-32 md:row-span-3 md:-mt-32 md:w-auto">
          <Poster path={data.posterPath} name={data.name} year={data.releaseYear} mediaType={data.mediaType}
            className="w-full shadow-xl ring-1 ring-border" />
          {stats.data && <PosterStats watched={stats.data.watchedCount} ratings={stats.data.ratingCount} likes={stats.data.likeCount} />}
        </aside>

        <header className="min-w-0 md:col-start-2 md:pt-4">
          <h1 className="text-2xl font-semibold break-words md:text-4xl">{data.name}</h1>
          <MetaLine title={data} details={extra} />
          {extra && extra.directors.length > 0 && <People title={data} details={extra} />}
          {extra && extra.genres.length > 0 && <GenreChips genres={extra.genres} className="mt-3" />}
          {data.overview && <p className="mt-5 max-w-2xl leading-relaxed text-muted-foreground">{data.overview}</p>}
          {extra && <ExternalLinks title={data} details={extra} />}
          {details.isError && <p className="mt-4 text-sm text-muted-foreground">{t('title.detailsError')}</p>}
        </header>

        <div className="flex flex-col gap-6 md:col-start-2 xl:col-start-3 xl:row-span-2 xl:row-start-1 xl:pt-4">
          <TitleActions titleId={data.id} titleName={data.name} year={data.releaseYear} logs={authenticated ? (myLogs.data ?? []) : null} onOpenLog={openLog} />
          <TitleRatings stats={stats.data} imdbId={extra?.imdbId} imdb={extra?.imdb} />
        </div>

        <div className="min-w-0 md:col-start-2 xl:row-start-2">
          {extra && <TitleCredits title={data} details={extra} />}
        </div>
      </div>

      {authenticated && (
        <>
          <LogDialog title={data} existing={dialog.existing} hasLogs={(myLogs.data?.length ?? 0) > 0} open={dialog.open}
            onOpenChange={open => setDialog(open ? { ...dialog, open } : { open: false })} />
        </>
      )}

      <TitleReviews titleId={data.id} />
    </article>
  )
}

/** Posterin altında: neçə nəfər izləyib, neçə qiymət var. */
function PosterStats({ watched, ratings, likes }: { watched: number; ratings: number; likes: number }) {
  const { t } = useTranslation()
  return (
    <div className="mt-3 flex justify-center gap-4 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-1" title={t('title.ratings.watched', { count: watched })}>
        <Eye className="size-3.5 text-brand" aria-hidden />{compactNumber(watched)}
        <span className="sr-only">{t('title.ratings.watched', { count: watched })}</span>
      </span>
      <span className="inline-flex items-center gap-1" title={t('title.ratings.count', { count: ratings })}>
        <Star className="size-3.5 text-brand" aria-hidden />{compactNumber(ratings)}
        <span className="sr-only">{t('title.ratings.count', { count: ratings })}</span>
      </span>
      <span className="inline-flex items-center gap-1" title={t('likes.count', { count: likes })}>
        <Heart className="size-3.5 text-like" aria-hidden />{compactNumber(likes)}
        <span className="sr-only">{t('likes.count', { count: likes })}</span>
      </span>
    </div>
  )
}

/** "2024 · Film · 166 dəq · Anime" — orijinal ad fərqlidirsə, əvvəldə. */
function MetaLine({ title, details }: { title: TitleDto; details: TitleDetailsDto | undefined }) {
  const { t } = useTranslation()
  const parts = [
    title.releaseYear ? String(title.releaseYear) : null,
    t(title.mediaType === 'Movie' ? 'title.movie' : 'title.tvShow'),
    details?.runtimeMinutes ? t('title.minutes', { count: details.runtimeMinutes }) : null,
  ].filter((p): p is string => p !== null)

  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
      {title.originalName && title.originalName !== title.name && <span>{title.originalName}</span>}
      {parts.map((p, i) => (
        <Fragment key={p}>
          {(i > 0 || (title.originalName && title.originalName !== title.name)) && <span aria-hidden>·</span>}
          <span>{p}</span>
        </Fragment>
      ))}
      {title.isAnime && <span className="rounded-full bg-brand/15 px-2 py-0.5 text-xs font-medium text-brand">{t('title.anime')}</span>}
    </div>
  )
}

/** Film: "Rejissor: X"; serial: "Yaradıcılar: X, Y". */
function People({ title, details }: { title: TitleDto; details: TitleDetailsDto }) {
  const { t } = useTranslation()
  const many = details.directors.length > 1
  const label = title.mediaType === 'Movie'
    ? t(many ? 'title.directors' : 'title.director')
    : t(many ? 'title.creators' : 'title.creator')
  return (
    <p className="mt-2 text-sm text-muted-foreground">
      {label}: <span className="font-medium text-foreground">{details.directors.map(d => d.name).join(', ')}</span>
    </p>
  )
}

function ExternalLinks({ title, details }: { title: TitleDto; details: TitleDetailsDto }) {
  const { t } = useTranslation()
  const links = [
    details.imdbId && { label: 'IMDb', href: `https://www.imdb.com/title/${details.imdbId}/` },
    title.tmdbId && { label: 'TMDB', href: `https://www.themoviedb.org/${title.mediaType === 'Movie' ? 'movie' : 'tv'}/${title.tmdbId}` },
  ].filter((l): l is { label: string; href: string } => Boolean(l))
  if (links.length === 0) return null

  return (
    <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
      <span>{t('title.moreAt')}</span>
      {links.map(l => (
        <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer"
          className="inline-flex min-h-8 items-center gap-1 rounded-md px-2 ring-1 ring-border transition-colors hover:text-foreground">
          {l.label}<ExternalLink className="size-3" />
        </a>
      ))}
    </div>
  )
}

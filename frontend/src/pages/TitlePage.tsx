import { ExternalLink, Plus } from 'lucide-react'
import { Fragment, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router'
import { useMyLogs } from '@/api/logs'
import { errorMessage } from '@/api/problem'
import { useTitle, useTitleDetails, useTitleStats } from '@/api/titles'
import { useAuth } from '@/auth/useAuth'
import type { MyLogDto, TitleDetailsDto, TitleDto } from '@/api/types'
import { ErrorState } from '@/components/ErrorState'
import { LogDialog } from '@/components/LogDialog'
import { MyLogsList } from '@/components/MyLogsList'
import { TitleReviews } from '@/components/TitleReviews'
import { Poster } from '@/components/Poster'
import { GenreChips, TitleCredits } from '@/components/title/TitleCredits'
import { RatingHistogram, TitleRatings } from '@/components/title/TitleRatings'
import { Button } from '@/components/ui/button'
import { backdropUrl } from '@/lib/tmdbImage'

export function TitlePage() {
  const { id = '' } = useParams()
  const { t } = useTranslation()
  const { status } = useAuth()
  const navigate = useNavigate()
  const title = useTitle(id)
  const details = useTitleDetails(id)
  const stats = useTitleStats(id)
  const authenticated = status === 'authenticated'
  const myLogs = useMyLogs(id, authenticated)
  const [dialog, setDialog] = useState<{ open: boolean; existing?: MyLogDto }>({ open: false })

  if (title.isPending) return <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
  if (title.isError) return <ErrorState message={errorMessage(title.error, t)} />

  const data = title.data
  const extra = details.data
  const backdrop = backdropUrl(data.backdropPath)

  const onLog = () => {
    if (!authenticated) {
      navigate(`/login?next=${encodeURIComponent(`/titles/${id}`)}`)
      return
    }
    setDialog({ open: true })
  }

  return (
    <article>
      <div className="relative -mx-4 -mt-6 h-48 overflow-hidden bg-card md:-mx-8 md:-mt-10 md:h-72 md:rounded-b-2xl">
        {backdrop && <img src={backdrop} alt="" className="size-full object-cover opacity-60" />}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
      </div>

      <div className="relative -mt-24 grid gap-6 md:-mt-32 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-8">
        {/* Sol sütun: poster və əsas düymə */}
        <aside className="flex gap-4 md:flex-col">
          <Poster path={data.posterPath} name={data.name} year={data.releaseYear} mediaType={data.mediaType}
            className="w-32 shrink-0 shadow-xl md:w-48" />
          <div className="flex flex-1 flex-col justify-end gap-2 md:flex-none">
            <Button onClick={onLog} className="min-h-11 bg-brand text-brand-foreground hover:bg-brand/90">
              <Plus />{t('title.log')}
            </Button>
          </div>
        </aside>

        {/* Sağ sütun: başlıq, meta, reytinqlər, təsvir */}
        <div className="min-w-0 md:pt-36">
          <h1 className="text-2xl font-semibold break-words md:text-4xl">{data.name}</h1>
          <MetaLine title={data} details={extra} />
          {extra && extra.directors.length > 0 && <People title={data} details={extra} />}
          {extra && extra.genres.length > 0 && <GenreChips genres={extra.genres} className="mt-3" />}

          <div className="mt-5">
            <TitleRatings stats={stats.data} imdb={extra?.imdb} myLogs={authenticated ? (myLogs.data ?? []) : null}
              onRate={onLog} />
          </div>

          {data.overview && <p className="mt-6 max-w-2xl leading-relaxed text-muted-foreground">{data.overview}</p>}

          {extra && <ExternalLinks title={data} details={extra} />}
          {details.isError && <p className="mt-4 text-sm text-muted-foreground">{t('title.detailsError')}</p>}
        </div>
      </div>

      <div className="mt-2 grid gap-8 md:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="min-w-0">
          {extra && <TitleCredits title={data} details={extra} />}
        </div>
        {stats.data && stats.data.ratingCount > 0 && (
          <div className="md:mt-8"><RatingHistogram stats={stats.data} /></div>
        )}
      </div>

      {authenticated && (
        <>
          <MyLogsList titleId={data.id} onEdit={log => setDialog({ open: true, existing: log })} />
          <LogDialog title={data} existing={dialog.existing} open={dialog.open}
            onOpenChange={open => setDialog(open ? { ...dialog, open } : { open: false })} />
        </>
      )}

      <TitleReviews titleId={data.id} />
    </article>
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

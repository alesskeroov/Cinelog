import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { apiFetch, type ApiError } from '@/api/client'
import { importTitle, useOpenTmdbTitle } from '@/api/titles'
import type { TonightCandidateDto } from '@/api/types'
import { WATCHLIST } from '@/api/watchlist'
import { Poster } from '@/components/Poster'
import { Button } from '@/components/ui/button'

type Props = { pick: TonightCandidateDto; onAnother: () => void }

/** Populyar pillənin filmi bazada olmaya bilər: əvvəl idxal, sonra Id. */
async function ensureTitleId(c: TonightCandidateDto): Promise<string> {
  return c.titleId ?? (await importTitle(c.mediaType, c.tmdbId!)).id
}

/** Çarxın nəticəsi: poster, ad, "kim bəyənib" (uyğunluq pilləsi), keçid, watchlist, "Başqası". */
export function TonightResult({ pick, onAnother }: Props) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const client = useQueryClient()
  const opener = useOpenTmdbTitle()
  const addToWatchlist = useMutation<void, ApiError>({
    mutationFn: async () => apiFetch(`/api/me/watchlist/${await ensureTitleId(pick)}`, { method: 'PUT' }),
    onSuccess: () => client.invalidateQueries({ queryKey: WATCHLIST }),
  })

  const open = () => pick.titleId
    ? navigate(`/titles/${pick.titleId}`)
    : opener.open({ tmdbId: pick.tmdbId!, mediaType: pick.mediaType, name: pick.name, releaseYear: pick.releaseYear, posterPath: pick.posterPath })
  const kind = t(pick.isAnime ? 'tonight.anime' : pick.mediaType === 'Movie' ? 'tonight.movie' : 'tonight.tv')
  const genre = pick.genreIds[0] != null ? t(`title.genres.${pick.genreIds[0]}`) : null

  return (
    <div className="animate-in fade-in slide-in-from-bottom-2">
      <div className="flex gap-4 sm:gap-6">
      <Poster path={pick.posterPath} name={pick.name} year={pick.releaseYear} mediaType={pick.mediaType}
        className="w-28 shrink-0 shadow-lg sm:w-44" />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold tracking-[0.1em] text-brand uppercase">{t('tonight.pick')}</span>
          {/* Çarx bir neçə mənbədən dolur — bu filmin haradan gəldiyi */}
          <span className="rounded-full bg-card px-2 py-0.5 text-[11px] text-muted-foreground ring-1 ring-border">
            {t(`tonight.sources.${pick.source}`)}
          </span>
        </div>
        <h2 className="mt-2 text-xl leading-tight font-semibold tracking-tight sm:text-3xl">{pick.name}</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {[pick.releaseYear, kind, genre].filter(Boolean).join(' · ')}
        </p>
        {pick.source === 'matches' && pick.matchPercent != null && pick.likedByCount != null && (
          <p className="mt-3 text-sm text-muted-foreground">
            {t('tonight.matchLine', { percent: pick.matchPercent, count: pick.likedByCount })}
          </p>
        )}
      </div>
      </div>
      {/* Telefonda düymələr posterin altında, tam endə (barmaqla rahat basılır) */}
        <div className="mt-5 grid gap-2 sm:ml-50 sm:flex sm:flex-wrap [&>button]:h-11 sm:[&>button]:h-9">
          <Button onClick={open} disabled={opener.importer.isPending}>{t('tonight.open')}</Button>
          {pick.source !== 'watchlist' && (
            <Button variant="secondary" onClick={() => addToWatchlist.mutate()}
              disabled={addToWatchlist.isPending || addToWatchlist.isSuccess}>
              {t(addToWatchlist.isSuccess ? 'tonight.inWatchlist' : 'tonight.addWatchlist')}
            </Button>
          )}
          <Button variant="outline" onClick={onAnother}>{t('tonight.another')}</Button>
        </div>
    </div>
  )
}

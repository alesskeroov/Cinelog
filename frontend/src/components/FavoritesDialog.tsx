import { Loader2 } from 'lucide-react'
import { useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from '@/api/problem'
import { MIN_SEARCH_LENGTH, useImportTitle, useTitleSearch } from '@/api/titles'
import type { TitleRefDto, TitleSummaryDto } from '@/api/types'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type Props = { open: boolean; onOpenChange: (open: boolean) => void; onPick: (title: TitleRefDto) => void }

/**
 * Letterboxd kimi "Sevimli film seç": adı yaz, açılan siyahıdan birini seç (siçan və ya ↑ ↓ Enter).
 * Nəticə TMDB-dəndir: seçiləndə bazaya gətirilir (idxal), sonra onPick.
 */
export function FavoritesDialog({ open, onOpenChange, onPick }: Props) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const search = useTitleSearch(query)
  const importer = useImportTitle()

  const searching = query.trim().length >= MIN_SEARCH_LENGTH
  const results = searching ? (search.data ?? []) : []

  const pick = (r: TitleSummaryDto) => {
    if (importer.isPending) return
    importer.mutate({ mediaType: r.mediaType, tmdbId: r.tmdbId }, {
      onSuccess: title => {
        onPick({ id: title.id, tmdbId: title.tmdbId, mediaType: title.mediaType, name: title.name,
          posterPath: title.posterPath, releaseYear: title.releaseYear })
        onOpenChange(false)
      },
    })
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (results.length === 0) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, results.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)) }
    else if (e.key === 'Enter') { e.preventDefault(); pick(results[Math.min(active, results.length - 1)]) }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[20%] translate-y-0 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-sm font-semibold tracking-widest text-muted-foreground uppercase">
            {t('settings.favoritesPickTitle')}
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="favorite-search" className="text-sm font-medium">{t('settings.favoritesFilmName')}</label>
          <div className="relative">
            <Input id="favorite-search" autoFocus autoComplete="off" value={query} onKeyDown={onKeyDown}
              onChange={e => { setQuery(e.target.value); setActive(0) }}
              className="min-h-11 bg-white text-base text-neutral-900 dark:bg-white" />
            {(search.isFetching || importer.isPending) && (
              <Loader2 className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-neutral-500" />
            )}
          </div>

          {results.length > 0 && (
            <ul className="max-h-72 overflow-y-auto rounded-md border border-border bg-secondary py-1 shadow-lg">
              {results.map((r, i) => (
                <li key={`${r.mediaType}-${r.tmdbId}`}>
                  <button type="button" aria-current={i === active || undefined} disabled={importer.isPending} onMouseEnter={() => setActive(i)} onClick={() => pick(r)}
                    className={cn('w-full px-3 py-2 text-left text-sm disabled:opacity-60',
                      i === active ? 'bg-brand text-brand-foreground' : 'text-foreground')}>
                    <span className="font-medium">{r.name}</span>
                    {r.releaseYear && <span> ({r.releaseYear})</span>}
                    {r.mediaType === 'TvShow' && (
                      <span className={cn('ml-1.5 text-xs', i === active ? 'opacity-80' : 'text-muted-foreground')}>{t('settings.favoritesSeries')}</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {searching && search.isSuccess && results.length === 0 && (
            <p className="text-sm text-muted-foreground">{t('settings.favoritesNoResults')}</p>
          )}
          {importer.isError && <p role="alert" className="text-sm text-destructive">{errorMessage(importer.error, t)}</p>}
        </div>
      </DialogContent>
    </Dialog>
  )
}

import { Loader2, Search } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MIN_SEARCH_LENGTH, useImportTitle, useTitleSearch } from '@/api/titles'
import type { TitleRefDto } from '@/api/types'
import { Poster } from '@/components/Poster'
import { Input } from '@/components/ui/input'

type Props = {
  disabled?: boolean
  onPick: (title: TitleRefDto) => void
}

/**
 * Film axtarışı: TMDB nəticəsinə klik → bazaya gətirilir (idxal) → onPick. Nəticədə yerli id yoxdur,
 * ona görə "artıq siyahıdadır" yoxlaması idxaldan sonra, çağıran tərəfdə olur.
 */
export function TitlePicker({ disabled, onPick }: Props) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const search = useTitleSearch(query)
  const importer = useImportTitle()
  const busyTmdbId = importer.isPending ? importer.variables?.tmdbId : undefined

  const pick = (mediaType: TitleRefDto['mediaType'], tmdbId: number) =>
    importer.mutate({ mediaType, tmdbId }, {
      onSuccess: title => {
        onPick({ id: title.id, tmdbId: title.tmdbId, mediaType: title.mediaType, name: title.name,
          posterPath: title.posterPath, releaseYear: title.releaseYear, backdropPath: title.backdropPath })
        setQuery('')
      },
    })

  const results = query.trim().length >= MIN_SEARCH_LENGTH ? (search.data ?? []) : []

  return (
    <div className="relative">
      <div className="flex">
        <span className="flex shrink-0 items-center rounded-l-md bg-brand px-3.5 text-sm font-bold text-brand-foreground" aria-hidden>
          {t('lists.editor.add')}
        </span>
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={e => setQuery(e.target.value)} disabled={disabled}
            placeholder={t('lists.editor.addFilm')} aria-label={t('lists.editor.addFilm')} className="min-h-10 rounded-l-none pl-9" />
        </div>
      </div>
      {results.length > 0 && (
        <ul className="absolute z-20 mt-1 max-h-80 w-full overflow-y-auto rounded-lg border border-border bg-popover p-1 shadow-lg">
          {results.map(r => {
            const busy = busyTmdbId === r.tmdbId
            return (
              <li key={`${r.mediaType}-${r.tmdbId}`}>
                <button type="button" disabled={importer.isPending} onClick={() => pick(r.mediaType, r.tmdbId)}
                  className="flex w-full items-center gap-3 rounded-md p-2 text-left hover:bg-accent disabled:opacity-60">
                  <Poster path={r.posterPath} name={r.name} className="w-9 shrink-0 rounded" />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-1 text-sm font-medium">{r.name}</span>
                    {r.releaseYear && <span className="text-xs text-muted-foreground">{r.releaseYear}</span>}
                  </span>
                  {busy && <Loader2 className="size-4 animate-spin" />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

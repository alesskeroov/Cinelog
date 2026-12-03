import { Loader2, Search } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from '@/api/problem'
import { MIN_SEARCH_LENGTH, useImportTitle, useTitleSearch } from '@/api/titles'
import type { TitleSummaryDto } from '@/api/types'
import { useUserRatings } from '@/api/users'
import { Poster } from '@/components/Poster'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'

/** Söhbətə əlavə olunacaq film (bazadakı Id ilə). */
export type PickedTitle = { id: string; name: string; releaseYear: number | null; posterPath: string | null }

type Props = {
  userName: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onPick: (title: PickedTitle) => void
}

/**
 * Film seçimi: axtarış boşdursa mənim qiymətləndirdiklərim, yazanda bütün filmlər (TMDB).
 * TMDB nəticəsi seçiləndə əvvəlcə bazaya gətirilir ki, mesaj Id ilə istinad edə bilsin.
 */
export function FilmPickerDialog({ userName, open, onOpenChange, onPick }: Props) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const q = useDebouncedValue(query, 300).trim()
  const searching = q.length >= MIN_SEARCH_LENGTH
  const ratings = useUserRatings(userName, open && !searching)
  const search = useTitleSearch(searching ? q : '')
  const importer = useImportTitle()

  const pick = (title: PickedTitle) => {
    onPick(title)
    setQuery('')
  }

  const pickTmdb = (item: TitleSummaryDto) =>
    importer.mutate({ mediaType: item.mediaType, tmdbId: item.tmdbId }, {
      onSuccess: title => pick({ id: title.id, name: title.name, releaseYear: title.releaseYear, posterPath: title.posterPath }),
    })

  const mine = ratings.data?.pages.flatMap(p => p.items.map(i => i.title)) ?? []
  const busyTmdb = importer.isPending ? importer.variables?.tmdbId : undefined
  const loading = searching ? search.isFetching : ratings.isLoading
  const empty = searching ? search.isSuccess && search.data.length === 0 : ratings.isSuccess && mine.length === 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('messages.shareFilm')}</DialogTitle>
          <DialogDescription>{t('messages.pickerHint')}</DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" autoFocus value={query} onChange={e => setQuery(e.target.value)}
            placeholder={t('messages.pickerSearch')} className="pl-9" />
        </div>

        <p className="text-xs font-medium text-muted-foreground">{searching ? t('messages.pickerResults') : t('messages.pickerMine')}</p>
        {importer.isError && <p role="alert" className="text-sm text-destructive">{errorMessage(importer.error, t)}</p>}
        {(search.isError && searching) && <p role="alert" className="text-sm text-destructive">{errorMessage(search.error, t)}</p>}
        {loading && <Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" />}
        {empty && <p className="text-sm text-muted-foreground">{t('messages.pickerEmpty')}</p>}

        <div className="grid max-h-[50svh] grid-cols-3 gap-3 overflow-y-auto sm:grid-cols-4">
          {searching
            ? search.data?.map(item => (
              <Option key={`${item.mediaType}-${item.tmdbId}`} name={item.name} year={item.releaseYear}
                posterPath={item.posterPath} mediaType={item.mediaType} busy={busyTmdb === item.tmdbId}
                disabled={importer.isPending} onClick={() => pickTmdb(item)} />
            ))
            : mine.map(title => (
              <Option key={title.id} name={title.name} year={title.releaseYear} posterPath={title.posterPath}
                mediaType={title.mediaType} onClick={() => pick(title)} />
            ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}

type OptionProps = {
  name: string; year: number | null; posterPath: string | null; mediaType: TitleSummaryDto['mediaType']
  busy?: boolean; disabled?: boolean; onClick: () => void
}

function Option({ name, year, posterPath, mediaType, busy, disabled, onClick }: OptionProps) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="relative flex flex-col gap-1 text-left disabled:opacity-60">
      <Poster path={posterPath} name={name} year={year} mediaType={mediaType} className="hover:ring-2 hover:ring-brand" />
      {busy && <Loader2 className="absolute top-1/3 left-1/2 size-6 -translate-x-1/2 animate-spin text-brand" />}
      <span className="line-clamp-1 text-xs">{name}{year ? ` (${year})` : ''}</span>
    </button>
  )
}

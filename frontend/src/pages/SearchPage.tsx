import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router'
import { errorMessage } from '@/api/problem'
import { MIN_SEARCH_LENGTH, useImportTitle, useTitleSearch } from '@/api/titles'
import type { TitleSummaryDto } from '@/api/types'
import { ErrorState } from '@/components/ErrorState'
import { TitleCard } from '@/components/TitleCard'
import { Input } from '@/components/ui/input'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'

const SEARCH_DEBOUNCE_MS = 400

export function SearchPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [text, setText] = useState(params.get('q') ?? '')
  const query = useDebouncedValue(text.trim(), SEARCH_DEBOUNCE_MS)
  const search = useTitleSearch(query)
  const importer = useImportTitle()

  // Sorğu URL-də saxlanılır: geri düyməsi nəticələri qaytarır
  useEffect(() => {
    setParams(query ? { q: query } : {}, { replace: true })
  }, [query, setParams])

  const open = (item: TitleSummaryDto) =>
    importer.mutate({ mediaType: item.mediaType, tmdbId: item.tmdbId }, {
      onSuccess: title => navigate(`/titles/${title.id}`),
    })

  const tooShort = query.length < MIN_SEARCH_LENGTH

  return (
    <section>
      <h1 className="text-2xl font-semibold">{t('search.title')}</h1>
      <div className="relative mt-6">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" role="searchbox" aria-label={t('search.label')} placeholder={t('search.placeholder')}
          value={text} onChange={e => setText(e.target.value)} autoFocus className="h-12 pl-10 text-base" />
      </div>

      <div className="mt-8">
        {tooShort && <p className="text-sm text-muted-foreground">{t('search.hint')}</p>}
        {search.isError && <ErrorState message={errorMessage(search.error, t)} />}
        {importer.isError && <ErrorState message={errorMessage(importer.error, t)} />}
        {search.isPending && !tooShort && <p className="text-sm text-muted-foreground">{t('common.loading')}</p>}
        {search.data?.length === 0 && <p className="text-sm text-muted-foreground">{t('search.empty')}</p>}
        {search.data && search.data.length > 0 && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {search.data.map(item => (
              <TitleCard key={`${item.mediaType}:${item.tmdbId}`} item={item} onOpen={() => open(item)}
                busy={importer.isPending && importer.variables?.tmdbId === item.tmdbId} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

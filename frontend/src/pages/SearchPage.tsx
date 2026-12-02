import { Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { errorMessage } from '@/api/problem'
import { MIN_SEARCH_LENGTH, useDiscover, useOpenTmdbTitle, useTitleSearch, type DiscoverFilters, type DiscoverSort } from '@/api/titles'
import type { TitleSummaryDto } from '@/api/types'
import { BrowseFilters } from '@/components/BrowseFilters'
import { ErrorState } from '@/components/ErrorState'
import { TitleCard } from '@/components/TitleCard'
import { Pagination } from '@/components/Pagination'
import { Input } from '@/components/ui/input'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { usePageParam } from '@/hooks/usePageParam'

const SEARCH_DEBOUNCE_MS = 400
const SORTS: DiscoverSort[] = ['popular', 'rating', 'newest']
// Modul yüklənəndə bir dəfə: dövr siyahısı üçün kifayətdir
const CURRENT_YEAR = new Date().getFullYear()

/** URL → süzgəclər. Səhv dəyərlər (əl ilə yazılmış URL) sadəcə nəzərə alınmır. */
function readFilters(params: URLSearchParams): DiscoverFilters {
  const num = (key: string) => {
    const n = Number(params.get(key))
    return Number.isInteger(n) && n > 0 ? n : undefined
  }
  const sort = params.get('sort') as DiscoverSort
  const year = num('year')
  return {
    type: params.get('type') === 'tv' ? 'tv' : 'movie',
    genre: num('genre'),
    year,
    decade: year ? undefined : num('decade'),
    minRating: num('rating'),
    sort: SORTS.includes(sort) ? sort : 'popular',
  }
}

function writeParams(q: string, f: DiscoverFilters) {
  const out: Record<string, string> = {}
  if (q) out.q = q
  if (f.type === 'tv') out.type = 'tv'
  if (f.genre) out.genre = String(f.genre)
  if (f.year) out.year = String(f.year)
  if (f.decade) out.decade = String(f.decade)
  if (f.minRating) out.rating = String(f.minRating)
  if (f.sort !== 'popular') out.sort = f.sort
  return out
}

/**
 * Axtarış + gəzinti. Qutu boşdursa süzgəclərlə TMDB discover (janr, dövr, reytinq, sıralama),
 * mətn yazılıbsa adi ad axtarışı. Hər ikisinin vəziyyəti URL-də saxlanılır (geri düyməsi işləyir).
 */
export function SearchPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const [text, setText] = useState(params.get('q') ?? '')
  const query = useDebouncedValue(text.trim(), SEARCH_DEBOUNCE_MS)
  const searching = query.length >= MIN_SEARCH_LENGTH
  const filters = useMemo(() => readFilters(params), [params])
  const search = useTitleSearch(query)
  const [page, setPage] = usePageParam()
  const discover = useDiscover(filters, page, !searching)
  const gridTop = useRef<HTMLDivElement>(null)
  const { open, importer, busyId } = useOpenTmdbTitle()

  // Sorğu URL-də saxlanılır: geri düyməsi nəticələri qaytarır. Sorğu dəyişməyibsə səhifə nömrəsi qalır.
  useEffect(() => {
    setParams(prev => {
      const out = writeParams(query, readFilters(prev))
      const keptPage = prev.get('page')
      if ((prev.get('q') ?? '') === query && keptPage) out.page = keptPage
      return out
    }, { replace: true })
  }, [query, setParams])

  const setFilters = (next: DiscoverFilters) => setParams(writeParams(query, next), { replace: true })
  const discovered = discover.data?.items ?? []

  // Süzgəc dəyişəndə writeParams səhifəni atır, yəni 1-ci səhifəyə qayıdır
  const goToPage = (next: number) => {
    setPage(next)
    gridTop.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }

  return (
    <section>
      <h1 className="text-2xl font-semibold">{t('search.title')}</h1>
      <div className="relative mt-6">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" role="searchbox" aria-label={t('search.label')} placeholder={t('search.placeholder')}
          value={text} onChange={e => setText(e.target.value)} autoFocus className="h-12 pl-10 text-base" />
      </div>

      {importer.isError && <div className="mt-6"><ErrorState message={errorMessage(importer.error, t)} /></div>}

      {searching ? (
        <div className="mt-8">
          {search.isError && <ErrorState message={errorMessage(search.error, t)} />}
          {search.isPending && <p className="text-sm text-muted-foreground">{t('common.loading')}</p>}
          {search.data?.length === 0 && <p className="text-sm text-muted-foreground">{t('search.empty')}</p>}
          {search.data && search.data.length > 0 && <Grid items={search.data} onOpen={open} busyId={busyId} />}
        </div>
      ) : (
        <div className="mt-6">
          <h2 className="sr-only">{t('browse.heading')}</h2>
          <BrowseFilters value={filters} onChange={setFilters} currentYear={CURRENT_YEAR} />
          <div ref={gridTop} className="mt-6 scroll-mt-6">
            {discover.isError && <ErrorState message={errorMessage(discover.error, t)} />}
            {discover.isPending && <p className="text-sm text-muted-foreground">{t('common.loading')}</p>}
            {discover.isSuccess && discovered.length === 0 && <p className="text-sm text-muted-foreground">{t('browse.empty')}</p>}
            {discovered.length > 0 && (
              <div className={discover.isPlaceholderData ? 'opacity-60 transition-opacity' : undefined}>
                <Grid items={discovered} onOpen={open} busyId={busyId} />
              </div>
            )}
            {discover.data && (
              <Pagination page={page} hasMore={discover.data.hasMore} onChange={goToPage}
                disabled={discover.isPlaceholderData} />
            )}
          </div>
        </div>
      )}
    </section>
  )
}

function Grid({ items, onOpen, busyId }: { items: TitleSummaryDto[]; onOpen: (i: TitleSummaryDto) => void; busyId?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
      {items.map(item => (
        <TitleCard key={`${item.mediaType}:${item.tmdbId}`} item={item} onOpen={() => onOpen(item)}
          busy={busyId === item.tmdbId} />
      ))}
    </div>
  )
}

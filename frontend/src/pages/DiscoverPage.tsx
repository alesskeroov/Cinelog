import { Search, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useMyLogs } from '@/api/logs'
import { useMatches } from '@/api/matches'
import { errorMessage } from '@/api/problem'
import { MIN_USER_SEARCH, useUserSearch } from '@/api/users'
import { ErrorState } from '@/components/ErrorState'
import { PersonCard } from '@/components/PersonCard'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { ONBOARDING_MIN_RATINGS } from '@/onboarding/useOnboardingRatings'
import { Pagination } from '@/components/Pagination'
import { usePager } from '@/lib/usePager'

const SEARCH_DEBOUNCE_MS = 400
const LIST = 'mt-4 max-w-4xl'

export function DiscoverPage() {
  const { t } = useTranslation()
  const [text, setText] = useState('')
  const query = useDebouncedValue(text.trim(), SEARCH_DEBOUNCE_MS)
  const searching = text.trim().length >= MIN_USER_SEARCH

  return (
    <section>
      <h1 className="text-2xl font-semibold">{t('discover.title')}</h1>

      <div className="relative mt-6">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" role="searchbox" aria-label={t('discover.searchLabel')} placeholder={t('discover.searchPlaceholder')}
          value={text} onChange={e => setText(e.target.value)} className="h-12 pl-10 text-base" />
      </div>

      {searching ? <SearchResults query={query} /> : <Matches />}
    </section>
  )
}

/** Axtarış: istifadəçi adı və ya ad üzrə (uyğunluqdan asılı olmayaraq). */
function SearchResults({ query }: { query: string }) {
  const { t } = useTranslation()
  const search = useUserSearch(query)

  return (
    <>
      {search.isError && <div className="mt-6"><ErrorState message={errorMessage(search.error, t)} /></div>}
      {search.isSuccess && search.data.length === 0 && (
        <p className="mt-6 text-sm text-muted-foreground">{t('discover.searchEmpty')}</p>
      )}
      <div className={LIST}>
        {search.data?.map(r => (
          <PersonCard key={r.user.userName} user={r.user} percent={r.percent} sharedCount={r.sharedCount}
            bio={r.bio} ratedCount={r.ratedCount} followers={r.followers} look={r.look} favorites={r.favorites} />
        ))}
      </div>
    </>
  )
}

/** "Səninlə uyğun gələnlər": ən azı 5 reytinqdən sonra. */
function Matches() {
  const { t } = useTranslation()
  const myLogs = useMyLogs()
  const ratedCount = new Set(myLogs.data?.filter(l => l.rating !== null).map(l => l.titleId)).size
  const enoughRatings = ratedCount >= ONBOARDING_MIN_RATINGS
  const matches = useMatches(myLogs.isSuccess && enoughRatings)
  const pager = usePager(matches)
  const items = pager.items

  return (
    <>
      {myLogs.isPending && <p className="mt-6 text-sm text-muted-foreground">{t('common.loading')}</p>}
      {myLogs.isError && <div className="mt-6"><ErrorState message={errorMessage(myLogs.error, t)} /></div>}
      {myLogs.isSuccess && !enoughRatings && <Notice text={t('discover.needRatings', { count: ratedCount })} />}

      {enoughRatings && (
        <>
          {matches.isError && <div className="mt-6"><ErrorState message={errorMessage(matches.error, t)} /></div>}
          {matches.isSuccess && items.length === 0 && (
            // Onboarding artıq bitib (birdəfəlikdir): yeni filmləri axtarışdan tapıb qiymətləndirir
            <Notice text={t('discover.empty')} to="/search" label={t('discover.findFilms')} />
          )}
          <div className={LIST}>
            {items.map(m => (
              <PersonCard key={m.user.userName} user={m.user} percent={m.percent} sharedCount={m.sharedCount}
                bio={m.bio} ratedCount={m.ratedCount} followers={m.followers} look={m.look} favorites={m.favorites} />
            ))}
          </div>
          <Pagination page={pager.page} hasMore={pager.hasMore} disabled={pager.loading} onChange={pager.go} />
        </>
      )}
    </>
  )
}

function Notice({ text, to = '/onboarding', label }: { text: string; to?: string; label?: string }) {
  const { t } = useTranslation()
  return (
    <div className="mt-6 flex flex-col items-start gap-4 rounded-2xl border border-border bg-card p-6">
      <Sparkles className="size-6 text-brand" />
      <p className="max-w-md text-muted-foreground">{text}</p>
      <Button asChild className="min-h-11"><Link to={to}>{label ?? t('discover.rateMore')}</Link></Button>
    </div>
  )
}

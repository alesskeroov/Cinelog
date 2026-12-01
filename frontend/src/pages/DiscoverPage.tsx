import { Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useMyLogs } from '@/api/logs'
import { useMatches } from '@/api/matches'
import { errorMessage } from '@/api/problem'
import { ErrorState } from '@/components/ErrorState'
import { MatchCard } from '@/components/MatchCard'
import { Button } from '@/components/ui/button'
import { ONBOARDING_MIN_RATINGS } from '@/onboarding/useOnboardingRatings'

export function DiscoverPage() {
  const { t } = useTranslation()
  const myLogs = useMyLogs()
  const ratedCount = new Set(myLogs.data?.filter(l => l.rating !== null).map(l => l.titleId)).size
  const enoughRatings = ratedCount >= ONBOARDING_MIN_RATINGS
  const matches = useMatches(myLogs.isSuccess && enoughRatings)
  const items = matches.data?.pages.flatMap(p => p.items) ?? []

  return (
    <section>
      <h1 className="text-2xl font-semibold">{t('discover.title')}</h1>

      {myLogs.isPending && <p className="mt-6 text-sm text-muted-foreground">{t('common.loading')}</p>}
      {myLogs.isError && <div className="mt-6"><ErrorState message={errorMessage(myLogs.error, t)} /></div>}

      {myLogs.isSuccess && !enoughRatings && (
        <Notice text={t('discover.needRatings', { count: ratedCount })} />
      )}

      {enoughRatings && (
        <>
          {matches.isError && <div className="mt-6"><ErrorState message={errorMessage(matches.error, t)} /></div>}
          {matches.isSuccess && items.length === 0 && <Notice text={t('discover.empty')} />}
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map(m => <MatchCard key={m.user.userName} match={m} />)}
          </div>
          {matches.hasNextPage && (
            <Button variant="ghost" className="mt-4 min-h-11" disabled={matches.isFetchingNextPage}
              onClick={() => void matches.fetchNextPage()}>{t('discover.more')}</Button>
          )}
        </>
      )}
    </section>
  )
}

function Notice({ text }: { text: string }) {
  const { t } = useTranslation()
  return (
    <div className="mt-6 flex flex-col items-start gap-4 rounded-2xl border border-border bg-card p-6">
      <Sparkles className="size-6 text-brand" />
      <p className="max-w-md text-muted-foreground">{text}</p>
      <Button asChild className="min-h-11"><Link to="/onboarding">{t('discover.rateMore')}</Link></Button>
    </div>
  )
}

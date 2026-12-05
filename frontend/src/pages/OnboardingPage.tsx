import { CircleCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { useMyLogs } from '@/api/logs'
import { errorMessage } from '@/api/problem'
import { useOnboardingTitles } from '@/api/titles'
import type { MyLogDto, TitleSummaryDto } from '@/api/types'
import { ErrorState } from '@/components/ErrorState'
import { OnboardingCard } from '@/components/OnboardingCard'
import { Button } from '@/components/ui/button'
import { cardKey, ONBOARDING_MIN_RATINGS, useOnboardingRatings } from '@/onboarding/useOnboardingRatings'

export function OnboardingPage() {
  const { t } = useTranslation()
  const popular = useOnboardingTitles()
  const myLogs = useMyLogs()

  if (popular.isError) return <ErrorState message={errorMessage(popular.error, t)} />
  if (myLogs.isError) return <ErrorState message={errorMessage(myLogs.error, t)} />
  if (popular.isPending || myLogs.isPending) return <p className="text-sm text-muted-foreground">{t('common.loading')}</p>

  return <OnboardingGate popular={popular.data} myLogs={myLogs.data} />
}

/**
 * Onboarding birdəfəlik ilk tapşırıqdır: səhifə açılanda istifadəçinin artıq 5+ qiymətləndirilmiş filmi
 * varsa, bir daha göstərilmir — birbaşa Kəşf et-ə yönləndirilir. Yoxlama yalnız girişdə edilir (useState),
 * ona görə səhifədə 5-ci filmi qiymətləndirəndə istifadəçi "Davam et"-i görür, atılmır.
 */
function OnboardingGate({ popular, myLogs }: { popular: TitleSummaryDto[]; myLogs: MyLogDto[] }) {
  const [alreadyDone] = useState(
    () => new Set(myLogs.filter(l => l.rating !== null).map(l => l.titleId)).size >= ONBOARDING_MIN_RATINGS)
  if (alreadyDone) return <Navigate to="/discover" replace />
  return <OnboardingGrid popular={popular} myLogs={myLogs} />
}

function OnboardingGrid({ popular, myLogs }: { popular: TitleSummaryDto[]; myLogs: MyLogDto[] }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { cards, ratedCount, setRating } = useOnboardingRatings(popular, myLogs)
  const ready = ratedCount >= ONBOARDING_MIN_RATINGS
  const anyPending = Object.values(cards).some(card => card.pending)

  return (
    <section>
      <div className="sticky top-0 z-30 -mx-4 flex flex-col gap-4 border-b border-border bg-background/95 px-4 py-4 backdrop-blur md:-mx-8 md:px-8">
        <div>
          <h1 className="text-2xl font-semibold">{t('onboarding.title')}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t('onboarding.subtitle')}</p>
        </div>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-2 text-sm font-medium tabular-nums" aria-live="polite">
            {ready && <><CircleCheck className="size-4 text-brand" /><span className="text-brand">{t('onboarding.ready')}</span></>}
            <span>{t('onboarding.progress', { count: ratedCount, min: ONBOARDING_MIN_RATINGS })}</span>
          </span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-accent">
            <div className="h-full rounded-full bg-brand transition-all"
              style={{ width: `${Math.min(100, (ratedCount / ONBOARDING_MIN_RATINGS) * 100)}%` }} />
          </div>
          {!ready && <Link to="/discover" className="text-sm text-muted-foreground hover:text-foreground">{t('onboarding.later')}</Link>}
          <Button disabled={!ready || anyPending} onClick={() => navigate('/discover', { replace: true })}
            className="min-h-11 bg-brand text-brand-foreground hover:bg-brand/90">
            {t('onboarding.continue')}
          </Button>
        </div>
        {ready && <p className="text-xs text-muted-foreground">{t('onboarding.readyHint')}</p>}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-4 lg:grid-cols-5">
        {popular.map(item => {
          const key = cardKey(item)
          // 5 film tamamlanıb: qiymətləndirilməmiş kartlar kilidlənir (qiymətləndirilmişləri dəyişmək olar)
          const locked = ready && cards[key].rating === null
          return <OnboardingCard key={key} item={item} state={cards[key]} locked={locked}
            onRate={rating => void setRating(item, rating)} />
        })}
      </div>
    </section>
  )
}

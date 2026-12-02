import { useTranslation } from 'react-i18next'
import { errorMessage } from '@/api/problem'
import type { TitleSummaryDto } from '@/api/types'
import type { CardState } from '@/onboarding/useOnboardingRatings'
import { cn } from '@/lib/utils'
import { Poster } from './Poster'
import { StarRating } from './StarRating'

type Props = {
  item: TitleSummaryDto
  state: CardState
  onRate: (rating: number | null) => void
  /** Limit dolub və bu kart qiymətləndirilməyib: solğun görünür, toxunmaq olmur. */
  locked?: boolean
}

export function OnboardingCard({ item, state, onRate, locked = false }: Props) {
  const { t } = useTranslation()
  const rated = state.rating !== null

  return (
    <div role="group" aria-label={item.name} aria-disabled={locked || undefined}
      className={cn('flex flex-col gap-2 transition-opacity', locked && 'pointer-events-none opacity-30 grayscale')}>
      <div className="relative">
        <Poster path={item.posterPath} name={item.name} year={item.releaseYear} mediaType={item.mediaType}
          className={cn('transition-opacity', rated && 'ring-2 ring-brand', state.pending && 'opacity-60')} />
      </div>
      <p className="line-clamp-1 text-sm font-medium">{item.name}</p>
      <StarRating value={state.rating} onChange={onRate} size="sm" disabled={state.pending || locked} label={item.name} />
      {rated && (
        <button type="button" onClick={() => onRate(null)} disabled={state.pending}
          className="min-h-9 self-start text-xs text-muted-foreground hover:text-foreground">
          {t('onboarding.notSeen')}
        </button>
      )}
      {state.error != null && <p role="alert" className="text-xs text-destructive">{errorMessage(state.error, t)}</p>}
    </div>
  )
}

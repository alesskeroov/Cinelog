import { Star } from 'lucide-react'
import type { KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

type Props = {
  value: number | null
  onChange: (value: number | null) => void
  disabled?: boolean
  size?: 'sm' | 'md' | 'lg'
  label?: string
}

const STARS = [1, 2, 3, 4, 5]
const STEP = 0.5
const SIZES = { sm: 'size-5', md: 'size-7', lg: 'size-9' }

/**
 * 0.5 addımlı ulduz reytinqi. Ulduzun sol yarısı = x.5, sağ yarısı = x.
 * Eyni dəyərə təkrar klik reytinqi silir. Klaviatura: ←/→ ±0.5, Home = sil, End = 5.
 */
export function StarRating({ value, onChange, disabled, size = 'md', label }: Props) {
  const { t } = useTranslation()
  const current = value ?? 0

  const select = (next: number) => onChange(next === value ? null : next)

  const onKeyDown = (e: KeyboardEvent) => {
    const keys: Record<string, number | null> = {
      ArrowRight: Math.min(5, current + STEP),
      ArrowUp: Math.min(5, current + STEP),
      ArrowLeft: current - STEP,
      ArrowDown: current - STEP,
      Home: null,
      End: 5,
    }
    if (!(e.key in keys)) return
    e.preventDefault()
    const next = keys[e.key]
    onChange(next !== null && next < STEP ? null : next)
  }

  return (
    <div role="slider" tabIndex={disabled ? -1 : 0} aria-label={label ?? t('log.rating')}
      aria-valuemin={0} aria-valuemax={5} aria-valuenow={current}
      aria-valuetext={value === null ? t('log.noRating') : t('log.star', { value })}
      aria-disabled={disabled || undefined} onKeyDown={disabled ? undefined : onKeyDown}
      className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
      {STARS.map(star => {
        const fill = current >= star ? 100 : current >= star - STEP ? 50 : 0
        return (
          <span key={star} className="relative p-0.5">
            <Star className={cn(SIZES[size], 'text-muted-foreground/40')} />
            <span className="absolute inset-0.5 overflow-hidden" style={{ width: `${fill}%` }} aria-hidden>
              <Star className={cn(SIZES[size], 'fill-brand text-brand')} />
            </span>
            {/* İki görünməz yarım: sol = star - 0.5, sağ = star */}
            {[star - STEP, star].map((half, i) => (
              <button key={half} type="button" tabIndex={-1} disabled={disabled}
                aria-label={t('log.star', { value: half })} onClick={() => select(half)}
                className={cn('absolute inset-y-0 w-1/2 cursor-pointer disabled:cursor-default', i === 0 ? 'left-0' : 'right-0')} />
            ))}
          </span>
        )
      })}
    </div>
  )
}

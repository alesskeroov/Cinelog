import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

type Props = {
  page: number
  /** Serverdən: bundan sonra səhifə varmı. Ümumi say bilinmir, ona görə nömrələr bilinən səhifələrə qədərdir. */
  hasMore: boolean
  onChange: (page: number) => void
  disabled?: boolean
  className?: string
}

/** Hazırkı səhifənin ətrafında neçə nömrə göstərilir. */
const AROUND = 2

/**
 * Səhifələmə: ‹ 1 … 4 5 [6] 7 ›
 * Ümumi səhifə sayı API-dən gəlmir, ona görə sağda yalnız növbəti (varsa) göstərilir.
 */
export function Pagination({ page, hasMore, onChange, disabled, className }: Props) {
  const { t } = useTranslation()
  if (page === 1 && !hasMore) return null

  const last = hasMore ? page + 1 : page
  const start = Math.max(1, page - AROUND)
  const numbers: (number | 'gap')[] = []
  if (start > 1) numbers.push(1)
  if (start > 2) numbers.push('gap')
  for (let n = start; n <= last; n++) numbers.push(n)
  if (hasMore) numbers.push('gap')   // daha çox səhifə var, sayı bilinmir

  const item = 'grid h-10 min-w-10 place-items-center rounded-lg px-2 text-sm font-medium transition-colors'
  const button = cn(item, 'hover:bg-muted disabled:pointer-events-none disabled:opacity-40')

  return (
    <nav aria-label={t('pagination.label')} className={cn('mt-8 flex items-center justify-center gap-1', className)}>
      <button type="button" className={button} disabled={disabled || page === 1}
        onClick={() => onChange(page - 1)} aria-label={t('pagination.prev')}>
        <ChevronLeft className="size-5" />
      </button>
      {numbers.map((n, i) => n === 'gap'
        ? <span key={`gap-${i}`} aria-hidden className={cn(item, 'text-muted-foreground')}>…</span>
        : (
          <button key={n} type="button" disabled={disabled && n !== page}
            aria-current={n === page ? 'page' : undefined} aria-label={t('pagination.page', { page: n })}
            onClick={() => n !== page && onChange(n)}
            className={cn(button, n === page && 'bg-brand text-white hover:bg-brand')}>
            {n}
          </button>
        ))}
      <button type="button" className={button} disabled={disabled || !hasMore}
        onClick={() => onChange(page + 1)} aria-label={t('pagination.next')}>
        <ChevronRight className="size-5" />
      </button>
    </nav>
  )
}

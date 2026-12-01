import { Star } from 'lucide-react'

/** Yalnız oxunan reytinq: "★ 4.5" (slider deyil — ekran oxuyucu üçün sadə mətn). */
export function RatingBadge({ value }: { value: number | null | undefined }) {
  if (value === null || value === undefined) return null
  return (
    <span className="inline-flex items-center gap-1 text-sm font-medium text-brand">
      <Star className="size-3.5 fill-brand" aria-hidden />
      {value}
    </span>
  )
}

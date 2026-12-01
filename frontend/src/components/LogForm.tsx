import { AlertTriangle, CalendarDays, PenLine, RotateCcw, type LucideIcon } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from '@/api/problem'
import type { MyLogDto, UpdateLogRequest } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { StarRating } from './StarRating'

const REVIEW_MAX = 5000
const today = () => new Date().toLocaleDateString('en-CA')   // yerli tarix, YYYY-MM-DD

type Props = {
  existing?: MyLogDto
  pending: boolean
  error: unknown
  onSubmit: (body: UpdateLogRequest) => void
  onCancel: () => void
}

/**
 * Yığcam qeyd forması: əvvəl yalnız ulduzlar, qalan hər şey düymə arxasındadır.
 * Həmişə BÜTÜN sahələri qaytarır (PUT tam əvəzləmədir). Gizlədilmiş rəy/tarix göndərilmir.
 */
export function LogForm({ existing, pending, error, onSubmit, onCancel }: Props) {
  const { t } = useTranslation()
  const [rating, setRating] = useState<number | null>(existing?.rating ?? null)
  const [showReview, setShowReview] = useState(Boolean(existing?.review))
  const [review, setReview] = useState(existing?.review ?? '')
  const [showDate, setShowDate] = useState(Boolean(existing?.watchedOn))
  const [watchedOn, setWatchedOn] = useState(existing?.watchedOn ?? today())
  const [containsSpoilers, setContainsSpoilers] = useState(existing?.containsSpoilers ?? false)
  const [isRewatch, setIsRewatch] = useState(existing?.isRewatch ?? false)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (pending) return   // iki dəfə klik → bir sorğu
    const text = review.trim()
    onSubmit({
      watchedOn: showDate && watchedOn ? watchedOn : null,
      rating,
      review: showReview && text ? text : null,
      containsSpoilers,
      isRewatch,
    })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      {error != null && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{errorMessage(error, t)}</p>}

      <div className="flex flex-col items-center gap-1">
        <StarRating value={rating} onChange={setRating} size="lg" disabled={pending} />
        <span className="text-sm text-muted-foreground tabular-nums">
          {rating === null ? t('log.pickStars') : t('log.ratingValue', { value: rating })}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Chip icon={PenLine} label={t('log.addReview')} active={showReview} onClick={() => setShowReview(v => !v)} />
        <Chip icon={CalendarDays} label={t('log.date')} active={showDate} onClick={() => setShowDate(v => !v)} />
        <Chip icon={RotateCcw} label={t('log.rewatchChip')} active={isRewatch} onClick={() => setIsRewatch(v => !v)} />
        <Chip icon={AlertTriangle} label={t('log.spoilerChip')} active={containsSpoilers} onClick={() => setContainsSpoilers(v => !v)} />
      </div>

      {showReview && (
        <div className="flex flex-col gap-2">
          <Label htmlFor="review">{t('log.review')}</Label>
          <Textarea id="review" value={review} maxLength={REVIEW_MAX} rows={4} autoFocus={!existing?.review}
            placeholder={t('log.reviewPlaceholder')} onChange={e => setReview(e.target.value)} />
        </div>
      )}

      {showDate && (
        <div className="flex flex-col gap-2">
          <Label htmlFor="watchedOn">{t('log.watchedOn')}</Label>
          <Input id="watchedOn" type="date" max={today()} value={watchedOn}
            onChange={e => setWatchedOn(e.target.value)} className="h-11" />
        </div>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" className="min-h-11" onClick={onCancel}>{t('log.cancel')}</Button>
        <Button type="submit" disabled={pending} className="min-h-11 bg-brand text-brand-foreground hover:bg-brand/90 sm:min-w-32">
          {t('log.save')}
        </Button>
      </div>
    </form>
  )
}

/** Açıb-bağlanan seçim düyməsi (aria-pressed ilə ekran oxuyucuya vəziyyətini bildirir). */
function Chip({ icon: Icon, label, active, onClick }: { icon: LucideIcon; label: string; active: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick}
      className={cn(
        'flex min-h-11 items-center justify-center gap-2 rounded-lg border px-3 text-sm transition-colors',
        active ? 'border-brand/50 bg-brand/15 text-brand' : 'border-transparent bg-accent text-foreground hover:bg-accent/70',
      )}>
      <Icon className="size-4" />
      {label}
    </button>
  )
}

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from '@/api/problem'
import type { MyLogDto, UpdateLogRequest } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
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

/** Qeyd forması. Həmişə BÜTÜN sahələri qaytarır (PUT tam əvəzləmədir). */
export function LogForm({ existing, pending, error, onSubmit, onCancel }: Props) {
  const { t } = useTranslation()
  const [rating, setRating] = useState<number | null>(existing?.rating ?? null)
  const [unknownDate, setUnknownDate] = useState(!existing?.watchedOn)
  const [watchedOn, setWatchedOn] = useState(existing?.watchedOn ?? today())
  const [review, setReview] = useState(existing?.review ?? '')
  const [containsSpoilers, setContainsSpoilers] = useState(existing?.containsSpoilers ?? false)
  const [isRewatch, setIsRewatch] = useState(existing?.isRewatch ?? false)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (pending) return   // iki dəfə klik → bir sorğu
    onSubmit({
      watchedOn: unknownDate ? null : watchedOn,
      rating,
      review: review.trim() ? review.trim() : null,
      containsSpoilers,
      isRewatch,
    })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      {error != null && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{errorMessage(error, t)}</p>}

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">{t('log.rating')}</span>
        <StarRating value={rating} onChange={setRating} size="lg" disabled={pending} />
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Checkbox id="unknownDate" checked={unknownDate} onCheckedChange={v => setUnknownDate(v === true)} />
          <Label htmlFor="unknownDate">{t('log.unknownDate')}</Label>
        </div>
        {!unknownDate && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="watchedOn">{t('log.watchedOn')}</Label>
            <Input id="watchedOn" type="date" max={today()} value={watchedOn} onChange={e => setWatchedOn(e.target.value)} className="h-11" />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="review">{t('log.review')}</Label>
        <Textarea id="review" value={review} maxLength={REVIEW_MAX} rows={4} placeholder={t('log.reviewPlaceholder')}
          onChange={e => setReview(e.target.value)} />
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <div className="flex items-center gap-2">
          <Checkbox id="spoilers" checked={containsSpoilers} onCheckedChange={v => setContainsSpoilers(v === true)} />
          <Label htmlFor="spoilers">{t('log.spoilers')}</Label>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id="rewatch" checked={isRewatch} onCheckedChange={v => setIsRewatch(v === true)} />
          <Label htmlFor="rewatch">{t('log.rewatch')}</Label>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" className="min-h-11" onClick={onCancel}>{t('log.cancel')}</Button>
        <Button type="submit" disabled={pending} className="min-h-11 bg-brand text-brand-foreground hover:bg-brand/90">
          {t('log.save')}
        </Button>
      </div>
    </form>
  )
}

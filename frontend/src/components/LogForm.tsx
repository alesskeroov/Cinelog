import { Heart } from 'lucide-react'
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from '@/api/problem'
import type { MyLogDto, UpdateLogRequest } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { Poster } from './Poster'
import { StarRating } from './StarRating'

const REVIEW_MAX = 5000

/** Yerli saatla bugünkü tarix: "2026-12-05" (toISOString UTC verir, gecə yarısı səhv gün olar). */
const today = () => new Date().toLocaleDateString('sv-SE')

export type LogFormTitle = { name: string; posterPath: string | null; releaseYear?: number | null }

type Props = {
  title: LogFormTitle
  existing?: MyLogDto
  /** Bu filmin artıq qeydi var: yeni qeyddə "əvvəl də izləmişəm" avtomatik seçilir */
  hasLogs?: boolean
  /** Filmi bəyənmisən? undefined = hələ bilinmir (ürək söndürülür) */
  liked: boolean | undefined
  pending: boolean
  error: unknown
  onSubmit: (body: UpdateLogRequest, liked: boolean | undefined) => void
}

/**
 * Letterboxd-un "I watched…" forması: poster | ad + il, izləmə tarixi, əvvəl izləmişəm,
 * rəy (+ spoiler), reytinq, bəyən; altda "Yadda saxla".
 * Həmişə BÜTÜN sahələri qaytarır (PUT tam əvəzləmədir).
 */
export function LogForm({ title, existing, hasLogs, liked: initialLiked, pending, error, onSubmit }: Props) {
  const { t } = useTranslation()
  const id = useId()
  const [rating, setRating] = useState<number | null>(existing?.rating ?? null)
  const [review, setReview] = useState(existing?.review ?? '')
  const [containsSpoilers, setContainsSpoilers] = useState(existing?.containsSpoilers ?? false)
  const [isRewatch, setIsRewatch] = useState(existing ? existing.isRewatch : Boolean(hasLogs))
  const [dated, setDated] = useState(existing ? existing.watchedOn !== null : true)
  const [date, setDate] = useState(existing?.watchedOn ?? today())
  const [liked, setLiked] = useState<boolean | undefined>(undefined)
  const shownLiked = liked ?? initialLiked

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (pending) return   // iki dəfə klik → bir sorğu
    const text = review.trim()
    onSubmit({
      watchedOn: dated && date ? date : null,
      rating,
      review: text || null,
      containsSpoilers: text ? containsSpoilers : false,
      isRewatch,
    }, liked)
  }

  return (
    <form onSubmit={submit} className="flex flex-col">
      <div className="flex gap-8 sm:px-8 sm:py-7">
        <Poster path={title.posterPath} name={title.name} year={title.releaseYear ?? undefined}
          className="hidden w-40 shrink-0 self-start shadow-lg ring-1 ring-border sm:block" />

        <div className="flex min-w-0 flex-1 flex-col gap-5">
          {error != null && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{errorMessage(error, t)}</p>}

          <h3 className="font-serif text-2xl leading-tight font-bold break-words">
            {title.name}
            {title.releaseYear && <span className="ml-2 font-sans text-lg font-normal text-muted-foreground">{title.releaseYear}</span>}
          </h3>

          <div className="flex flex-wrap items-center gap-x-10 gap-y-3 text-sm">
            <div className="flex items-center gap-3">
              <Check id={`${id}-dated`} checked={dated} onChange={setDated} disabled={pending}>{t('log.watchedOn')}</Check>
              <input type="date" aria-label={t('log.watchedOn')} value={date} max={today()} disabled={pending || !dated}
                onChange={e => { setDate(e.target.value); if (e.target.value) setDated(true) }}
                className="min-h-9 rounded-md bg-accent px-2 text-sm tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 dark:[color-scheme:dark]" />
            </div>
            <Check id={`${id}-rewatch`} checked={isRewatch} onChange={setIsRewatch} disabled={pending}>{t('log.watchedBefore')}</Check>
          </div>

          <div className="flex flex-col gap-2">
            <Textarea aria-label={t('log.review')} value={review} maxLength={REVIEW_MAX} rows={5}
              placeholder={t('log.addReviewPlaceholder')} disabled={pending}
              onChange={e => setReview(e.target.value)} className="min-h-36 resize-y" />
            {review.trim() && (
              <Check id={`${id}-spoiler`} checked={containsSpoilers} onChange={setContainsSpoilers} disabled={pending}>
                {t('log.containsSpoilers')}
              </Check>
            )}
          </div>

          <div className="flex items-end justify-between gap-6">
            <div className="flex flex-col gap-1">
              <div className="flex items-baseline gap-4 text-sm">
                <span className="font-medium">{t('log.rating')}</span>
                <span className="text-muted-foreground tabular-nums">{t('log.ratingValue', { value: rating ?? 0 })}</span>
              </div>
              <StarRating value={rating} onChange={setRating} size="md" disabled={pending} />
            </div>

            <div className="flex flex-col items-center gap-1">
              <span className="text-sm font-medium">{t('log.like')}</span>
              <button type="button" aria-pressed={Boolean(shownLiked)} disabled={pending || shownLiked === undefined}
                onClick={() => setLiked(!shownLiked)} title={t(shownLiked ? 'likes.unlike' : 'likes.like')}
                aria-label={t(shownLiked ? 'likes.unlike' : 'likes.like')}
                className={cn('rounded-md p-1 transition-colors disabled:opacity-50',
                  shownLiked ? 'text-rose-500' : 'text-muted-foreground/60 hover:text-muted-foreground')}>
                <Heart className="size-8 fill-current" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 flex justify-end border-t border-border bg-muted/40 sm:mt-0 sm:px-8 sm:py-4 max-sm:-mx-4 max-sm:px-4 max-sm:pt-4">
        <Button type="submit" disabled={pending}
          className="min-h-10 rounded-full bg-brand px-6 font-semibold text-brand-foreground hover:bg-brand/90">
          {t('log.save')}
        </Button>
      </div>
    </form>
  )
}

function Check({ id, checked, onChange, disabled, children }: {
  id: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; children: ReactNode
}) {
  return (
    <div className="flex items-center gap-2.5">
      <Checkbox id={id} checked={checked} disabled={disabled} onCheckedChange={v => onChange(v === true)} className="size-5" />
      <label htmlFor={id} className="cursor-pointer select-none">{children}</label>
    </div>
  )
}

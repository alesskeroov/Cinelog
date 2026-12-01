import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createLog, deleteLog, updateLog } from '@/api/logs'
import { importTitle } from '@/api/titles'
import type { MyLogDto, TitleSummaryDto, UpdateLogRequest } from '@/api/types'
import type { ApiMediaType } from '@/lib/mediaType'

export const ONBOARDING_MIN_RATINGS = 5

export type CardKey = `${ApiMediaType}:${number}`
type LogFields = Omit<UpdateLogRequest, 'rating'>
export type CardState = {
  rating: number | null
  logId: string | null
  titleId: string | null
  pending: boolean
  error: unknown
  /** Qeydin qalan sahələri: reytinq dəyişəndə PUT bunları silməsin (PUT tam əvəzləmədir). */
  fields: LogFields
}

const DEFAULT_FIELDS: LogFields = { watchedOn: null, review: null, containsSpoilers: false, isRewatch: false }
const EMPTY: CardState = { rating: null, logId: null, titleId: null, pending: false, error: null, fields: DEFAULT_FIELDS }

/** Onboarding-dən kənarda əlavə olunmuş məlumat varmı (silinsə itər)? */
const hasDetails = (fields: LogFields) =>
  fields.watchedOn !== null || fields.review !== null || fields.containsSpoilers || fields.isRewatch

export const cardKey = (item: { mediaType: ApiMediaType; tmdbId: number }): CardKey => `${item.mediaType}:${item.tmdbId}`

/**
 * Onboarding kartlarının vəziyyəti və yazma qaydası (dublikatsız):
 *  ilk reytinq → idxal + POST; dəyişiklik → PUT; silmə → DELETE.
 * Açılanda mövcud qeydlərdən (ən sonuncusu) doldurulur.
 */
export function useOnboardingRatings(popular: TitleSummaryDto[], myLogs: MyLogDto[]) {
  const queryClient = useQueryClient()
  const [overrides, setOverrides] = useState<Partial<Record<CardKey, CardState>>>({})
  const pending = useRef(new Set<CardKey>())

  // Mövcud qeydlərdən başlanğıc vəziyyət (myLogs yenidən köhnəyə sıralanıb → ilk rast gələn = ən son)
  const initial = useMemo(() => {
    const keys = new Set(popular.map(cardKey))
    const result: Partial<Record<CardKey, CardState>> = {}
    for (const log of myLogs) {
      if (log.tmdbId === null) continue
      const key = cardKey({ mediaType: log.mediaType, tmdbId: log.tmdbId })
      if (!keys.has(key) || result[key]) continue
      result[key] = {
        ...EMPTY, rating: log.rating, logId: log.id, titleId: log.titleId,
        fields: { watchedOn: log.watchedOn, review: log.review, containsSpoilers: log.containsSpoilers, isRewatch: log.isRewatch },
      }
    }
    return result
  }, [popular, myLogs])

  const cards = useMemo(() => {
    const result = {} as Record<CardKey, CardState>
    for (const item of popular) {
      const key = cardKey(item)
      result[key] = overrides[key] ?? initial[key] ?? EMPTY
    }
    return result
  }, [popular, overrides, initial])

  // Asinxron setRating köhnə render-in dəyərini görməsin deyə ən son vəziyyət ref-də saxlanılır
  const cardsRef = useRef(cards)
  useLayoutEffect(() => {
    cardsRef.current = cards
  }, [cards])

  const patch = useCallback((key: CardKey, change: Partial<CardState>) => {
    setOverrides(prev => ({ ...prev, [key]: { ...(prev[key] ?? cardsRef.current[key] ?? EMPTY), ...change } }))
  }, [])

  const setRating = useCallback(async (item: TitleSummaryDto, rating: number | null) => {
    const key = cardKey(item)
    if (pending.current.has(key)) return   // eyni kartda sorğu gedir: ikinci klik nəzərə alınmır
    pending.current.add(key)

    const before = cardsRef.current[key] ?? EMPTY
    patch(key, { rating, pending: true, error: null })   // dərhal göstər (optimistic)
    try {
      if (rating === null && before.logId && hasDetails(before.fields)) {
        // Qeydin rəyi və ya tarixi var (film səhifəsində yazılıb): silmirik, yalnız reytinqi götürürük
        await updateLog(before.logId, { ...before.fields, rating: null })
        patch(key, { pending: false })
      } else if (rating === null) {
        if (before.logId) await deleteLog(before.logId)
        patch(key, { logId: null, fields: DEFAULT_FIELDS, pending: false })
      } else if (before.logId) {
        await updateLog(before.logId, { ...before.fields, rating })
        patch(key, { pending: false })
      } else {
        const titleId = before.titleId ?? (await importTitle(item.mediaType, item.tmdbId)).id
        const created = await createLog({ titleId, ...before.fields, rating })
        patch(key, { logId: created.id, titleId, pending: false })
      }
      void queryClient.invalidateQueries({ queryKey: ['logs', 'me'] })
    } catch (error) {
      patch(key, { ...before, pending: false, error })   // geri qaytar və xətanı göstər
    } finally {
      pending.current.delete(key)
    }
  }, [patch, queryClient])

  const ratedCount = Object.values(cards).filter(card => card.rating !== null).length

  return { cards, ratedCount, setRating }
}

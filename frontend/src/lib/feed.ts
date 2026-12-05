import type { FeedItemDto } from '@/api/types'
import i18n, { currentLocale } from '@/i18n'

/** Eyni insanın eyni filmə bu müddət ərzində etdiyi qeydlər lentdə bir kart kimi görünür. */
const MERGE_WINDOW_MS = 6 * 60 * 60 * 1000

/** Hansı qeyd daha "dolğundur": rəy > reytinq > boş. */
const weight = (i: FeedItemDto) => (i.review ? 2 : 0) + (i.rating !== null && i.rating !== undefined ? 1 : 0)

/**
 * Lentdəki təkrarları birləşdirir: eyni istifadəçi + eyni film + qısa vaxt aralığı → bir element.
 * Ən dolğun qeyd saxlanılır (rəyi və ya reytinqi olan), vaxt isə ən sonuncunun vaxtıdır.
 * Siyahı yeni → köhnə sıralanmış gəlir, sıra qorunur.
 */
export function mergeFeedItems(items: FeedItemDto[]): FeedItemDto[] {
  const result: FeedItemDto[] = []
  for (const item of items) {
    const at = new Date(item.createdAt).getTime()
    const idx = result.findIndex(r =>
      r.user.userName === item.user.userName && r.title.id === item.title.id
      && Math.abs(new Date(r.createdAt).getTime() - at) <= MERGE_WINDOW_MS)
    if (idx === -1) { result.push(item); continue }
    const kept = result[idx]
    if (weight(item) > weight(kept)) result[idx] = { ...item, createdAt: kept.createdAt, logId: kept.logId }
  }
  return result
}

/** "indi", "5 dəq əvvəl", "2 saat əvvəl", "dünən", "3 gün əvvəl", sonra tarix. */
export function relativeTime(iso: string, now = new Date()): string {
  const diff = Math.max(0, now.getTime() - new Date(iso).getTime())
  const min = Math.floor(diff / 60000)
  if (min < 1) return i18n.t('time.now')
  if (min < 60) return i18n.t('time.minutes', { count: min })
  const hours = Math.floor(min / 60)
  if (hours < 24) return i18n.t('time.hours', { count: hours })
  const days = Math.floor(hours / 24)
  if (days === 1) return i18n.t('time.yesterday')
  if (days < 7) return i18n.t('time.days', { count: days })
  return new Date(iso).toLocaleDateString(currentLocale(), { day: 'numeric', month: 'short' })
}

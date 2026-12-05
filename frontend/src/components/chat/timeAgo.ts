import { currentLocale } from '@/i18n'
/** Qısa vaxt: bu gün → "14:05", əks halda → "2 dek". */
export function timeAgo(iso: string): string {
  const date = new Date(iso)
  const now = new Date()
  const sameDay = date.toDateString() === now.toDateString()
  return sameDay
    ? date.toLocaleTimeString(currentLocale(), { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString(currentLocale(), { day: 'numeric', month: 'short' })
}

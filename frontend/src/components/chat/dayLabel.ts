import i18n, { currentLocale } from '@/i18n'

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
const DAY_MS = 86_400_000

/** İki an istifadəçinin yerli təqvimində eyni gündədirmi. */
export function sameDay(a: string, b: string): boolean {
  return startOfDay(new Date(a)) === startOfDay(new Date(b))
}

const capitalize = (s: string) => s.charAt(0).toLocaleUpperCase(currentLocale()) + s.slice(1)

/** Tarix ayırıcısı: "Bu gün", "Dünən", həftə günü (son 7 gün), sonra "12 noyabr" (başqa ildə ili ilə). */
export function dayLabel(iso: string, now: Date = new Date()): string {
  const date = new Date(iso)
  const days = Math.round((startOfDay(now) - startOfDay(date)) / DAY_MS)
  if (days <= 0) return i18n.t('messages.today')
  if (days === 1) return i18n.t('messages.yesterday')
  if (days < 7) return capitalize(new Intl.DateTimeFormat(currentLocale(), { weekday: 'long' }).format(date))
  const withYear = date.getFullYear() !== now.getFullYear()
  return new Intl.DateTimeFormat(currentLocale(), { day: 'numeric', month: 'long', ...(withYear && { year: 'numeric' }) }).format(date)
}

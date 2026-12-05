import { currentLanguage } from '@/i18n'

// Ölkə (ISO 3166-1) və dil (ISO 639-1) kodlarını interfeys dilində ada çevirir: "US" → "Amerika Birləşmiş Ştatları".
// Bəzi brauzerlərdə (yığcam ICU) az məlumatı olmur və kodun özü qayıdır ("en") — onda ingiliscəyə düşürük.
type Kind = 'region' | 'language'
const cache = new Map<string, Intl.DisplayNames>()
const dn = (lng: string, type: Kind) => {
  const key = `${lng}:${type}`
  if (!cache.has(key)) cache.set(key, new Intl.DisplayNames(lng, { type }))
  return cache.get(key)!
}

function lookup(type: Kind, code: string): string | undefined {
  const name = dn(currentLanguage(), type).of(code)
  return name && name.toLowerCase() !== code.toLowerCase() ? name : dn('en', type).of(code)
}

const capitalize = (s: string) => s.charAt(0).toLocaleUpperCase(currentLanguage()) + s.slice(1)

function safe(fn: () => string | undefined, fallback: string) {
  try { return fn() ?? fallback } catch { return fallback }   // səhv kod RangeError atır
}

export const countryName = (code: string) => safe(() => lookup('region', code), code)
export const languageName = (code: string) => capitalize(safe(() => lookup('language', code), code))

/** 640123 → "640K" */
export const compactNumber = (n: number) => new Intl.NumberFormat(currentLanguage(), { notation: 'compact' }).format(n)

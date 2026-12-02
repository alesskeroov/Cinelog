// Ölkə (ISO 3166-1) və dil (ISO 639-1) kodlarını Azərbaycan dilində ada çevirir: "US" → "Amerika Birləşmiş Ştatları".
// Bəzi brauzerlərdə (yığcam ICU) az məlumatı olmur və kodun özü qayıdır ("en") — onda ingiliscəyə düşürük.
const names = (type: 'region' | 'language') =>
  [new Intl.DisplayNames('az', { type }), new Intl.DisplayNames('en', { type })]
const regions = names('region')
const languages = names('language')

function lookup([az, en]: Intl.DisplayNames[], code: string): string | undefined {
  const name = az.of(code)
  return name && name.toLowerCase() !== code.toLowerCase() ? name : en.of(code)
}

const capitalize = (s: string) => s.charAt(0).toLocaleUpperCase('az') + s.slice(1)

function safe(fn: () => string | undefined, fallback: string) {
  try { return fn() ?? fallback } catch { return fallback }   // səhv kod RangeError atır
}

export const countryName = (code: string) => safe(() => lookup(regions, code), code)
export const languageName = (code: string) => capitalize(safe(() => lookup(languages, code), code))

const compact = new Intl.NumberFormat('az', { notation: 'compact' })
/** 640123 → "640K" */
export const compactNumber = (n: number) => compact.format(n)

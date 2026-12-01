/**
 * Girişdən sonra qayıdılacaq ünvan. Yalnız öz saytımızın daxili yolları qəbul olunur:
 * "//evil.com" və "https://..." kimi ünvanlar istifadəçini başqa sayta apara bilər (open redirect).
 */
export function safeNext(next: string | null | undefined, fallback = '/'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback
  return next
}

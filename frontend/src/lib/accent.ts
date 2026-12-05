/**
 * Profil rəngləri (backend User.AccentColors ilə eyni açarlar). Hər rəng həm qaranlıq, həm işıqlı
 * temada oxunan orta çalardır; açıq/tünd variantları color-mix ilə bundan alınır.
 */
export const ACCENTS = {
  teal: '#14b8a6',
  violet: '#8b5cf6',
  rose: '#f43f5e',
  amber: '#f59e0b',
  sky: '#0ea5e9',
  emerald: '#10b981',
  orange: '#f97316',
  slate: '#64748b',
} as const

export type AccentKey = keyof typeof ACCENTS
export const ACCENT_KEYS = Object.keys(ACCENTS) as AccentKey[]

/** İstifadəçi rəng istəmir: avatar çərçivəsi/nöqtəsi gizlənir, banner fonu brand rəngində qalır. */
export const NO_ACCENT = 'none'

/** Avatarın ətrafında rəngli çərçivə göstərilsinmi. */
export function showsAccent(key: string | null | undefined): boolean {
  return key !== NO_ACCENT
}

/** Seçilməyibsə, "none"dursa və ya tanınmırsa — tətbiqin öz brand rəngi. */
export function accentColor(key: string | null | undefined): string {
  return key && key in ACCENTS ? ACCENTS[key as AccentKey] : 'var(--brand)'
}

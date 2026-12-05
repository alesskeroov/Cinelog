import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import az from './az.json'
import en from './en.json'
import ru from './ru.json'

export const LANGUAGES = ['az', 'en', 'ru'] as const
export type Language = (typeof LANGUAGES)[number]

/** Dil adı həmişə öz dilində göstərilir — seçicidə istifadəçi öz dilini tanısın. */
export const LANGUAGE_NAMES: Record<Language, string> = { az: 'Azərbaycanca', en: 'English', ru: 'Русский' }

const STORAGE_KEY = 'cinelog-lang'
const isLanguage = (v: unknown): v is Language => LANGUAGES.includes(v as Language)

/** Saxlanmış seçim; yoxdursa — Azərbaycan dili (brauzer dilinə baxmırıq: sayt əsasən az auditoriya üçündür). */
function initialLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return isLanguage(saved) ? saved : 'az'
  } catch { return 'az' }
}

void i18n.use(initReactI18next).init({
  resources: { az: { translation: az }, en: { translation: en }, ru: { translation: ru } },
  lng: initialLanguage(),
  fallbackLng: 'az',        // tərcüməsi olmayan açar az mətnə düşür
  interpolation: { escapeValue: false },   // React özü XSS-dən qoruyur
})

const syncHtmlLang = (lng: string) => { document.documentElement.lang = lng }
syncHtmlLang(i18n.language)
i18n.on('languageChanged', syncHtmlLang)

/** Hazırkı dil (həmişə dəstəklənən dillərdən biri). */
export const currentLanguage = (): Language => (isLanguage(i18n.language) ? i18n.language : 'az')

/** Intl/Date üçün BCP 47 kodu: "az-AZ", "en-GB", "ru-RU". */
export const currentLocale = (): string => ({ az: 'az-AZ', en: 'en-GB', ru: 'ru-RU' })[currentLanguage()]

export function setLanguage(lng: Language): void {
  try { localStorage.setItem(STORAGE_KEY, lng) } catch { /* gizli rejim */ }
  void i18n.changeLanguage(lng)
}

export default i18n

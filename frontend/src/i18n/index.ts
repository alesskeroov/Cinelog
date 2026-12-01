import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import az from './az.json'

// Hələlik yalnız Azərbaycan dili. İngilis dili sonra en.json ilə əlavə olunur.
void i18n.use(initReactI18next).init({
  resources: { az: { translation: az } },
  lng: 'az',
  fallbackLng: 'az',
  interpolation: { escapeValue: false },   // React özü XSS-dən qoruyur
})

export default i18n

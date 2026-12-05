import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LANGUAGE_NAMES, LANGUAGES, setLanguage } from '@/i18n'
import { LanguageFlag } from '@/components/LanguageFlag'
import { cn } from '@/lib/utils'

/** Ayarlar → "Görünüş": interfeys dili. Seçim dərhal tətbiq olunur və brauzerdə yadda saxlanır. */
export function LanguageSection() {
  const { t, i18n } = useTranslation()

  return (
    <section aria-labelledby="settings-language" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
      <div>
        <h2 id="settings-language" className="text-lg font-semibold">{t('language.title')}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t('language.hint')}</p>
      </div>
      <div role="radiogroup" aria-labelledby="settings-language" className="grid gap-3 sm:grid-cols-3">
        {LANGUAGES.map(lng => {
          const selected = i18n.language === lng
          return (
            <button key={lng} type="button" role="radio" aria-checked={selected} lang={lng} onClick={() => setLanguage(lng)}
              className={cn('flex min-h-11 items-center gap-2 rounded-xl px-3 text-left ring-1 ring-border transition outline-none hover:ring-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50',
                selected && 'ring-2 ring-brand hover:ring-brand')}>
              <LanguageFlag lang={lng} className="h-5 w-[30px]" />
              <span className="flex-1 text-sm font-medium">{LANGUAGE_NAMES[lng]}</span>
              <span className={cn('flex size-5 items-center justify-center rounded-full ring-1 ring-border',
                selected && 'bg-brand text-brand-foreground ring-brand')}>
                {selected && <Check className="size-3.5" aria-hidden />}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

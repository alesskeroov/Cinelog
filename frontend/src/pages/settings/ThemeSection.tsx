import { Check, Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/hooks/useTheme'
import type { Theme } from '@/lib/theme'
import { cn } from '@/lib/utils'

const OPTIONS: { key: Theme; Icon: typeof Sun; bg: string; bar: string; card: string }[] = [
  { key: 'light', Icon: Sun, bg: 'bg-zinc-100', bar: 'bg-zinc-300', card: 'bg-white' },
  { key: 'dark', Icon: Moon, bg: 'bg-zinc-900', bar: 'bg-zinc-700', card: 'bg-zinc-800' },
]

/**
 * Ayarlar → "Görünüş": işıqlı / qaranlıq tema. Seçim dərhal tətbiq olunur və
 * brauzerdə yadda saxlanır (hesaba bağlı deyil).
 */
export function ThemeSection() {
  const { t } = useTranslation()
  const [theme, setTheme] = useTheme()

  return (
    <section aria-labelledby="settings-theme" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
      <div>
        <h2 id="settings-theme" className="text-lg font-semibold">{t('settings.theme.title')}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t('settings.theme.hint')}</p>
      </div>
      <div role="radiogroup" aria-labelledby="settings-theme" className="grid grid-cols-2 gap-3">
        {OPTIONS.map(({ key, Icon, bg, bar, card }) => {
          const selected = theme === key
          return (
            <button key={key} type="button" role="radio" aria-checked={selected} onClick={() => setTheme(key)}
              className={cn('flex flex-col gap-3 rounded-xl p-2 text-left ring-1 ring-border transition outline-none hover:ring-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50',
                selected && 'ring-2 ring-brand hover:ring-brand')}>
              {/* Kiçik önizləmə: başlıq zolağı və iki kart */}
              <div aria-hidden className={cn('flex aspect-[16/9] flex-col gap-1.5 rounded-lg p-2', bg)}>
                <div className={cn('h-2 w-1/2 rounded-full', bar)} />
                <div className="flex flex-1 gap-1.5">
                  <div className={cn('flex-1 rounded-md', card)} />
                  <div className={cn('flex-1 rounded-md', card)} />
                </div>
              </div>
              <div className="flex items-center gap-2 px-1 pb-1">
                <Icon className="size-4" aria-hidden />
                <span className="flex-1 text-sm font-medium">{t(`settings.theme.${key}`)}</span>
                <span className={cn('flex size-5 items-center justify-center rounded-full ring-1 ring-border',
                  selected && 'bg-brand text-brand-foreground ring-brand')}>
                  {selected && <Check className="size-3.5" aria-hidden />}
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </section>
  )
}

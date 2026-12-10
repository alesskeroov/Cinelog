import { Check, ChevronDown, Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useTheme } from '@/hooks/useTheme'
import { currentLanguage, LANGUAGE_NAMES, LANGUAGES, setLanguage } from '@/i18n'
import { GLASS } from '@/lib/heroNav'
import type { Theme } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { LanguageFlag } from './LanguageFlag'

const THEMES: { key: Theme; Icon: typeof Sun }[] = [
  { key: 'light', Icon: Sun },
  { key: 'dark', Icon: Moon },
]

/**
 * Görünüş menyusu (qonaqlar üçün): dil və tema bir yerdə.
 * Düymə həmişə görünür (telefonda da) — bayraq + dil kodu + tema ikonu; açılanda
 * dillər siyahısı və "İşıqlı / Qaranlıq" seçimi. Seçim dərhal tətbiq olunur, menyu açıq qalır.
 */
export function PreferencesMenu({ className, transparent }: { className?: string; transparent?: boolean }) {
  const { t } = useTranslation()
  const [theme, setTheme] = useTheme()
  const current = currentLanguage()
  const ThemeIcon = theme === 'dark' ? Moon : Sun

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger aria-label={t('prefs.label')}
        className={cn('group flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-2.5 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:px-3',
          // Şəkil üstündə çərçivə xətti çəkilmir — yalnız üzərinə gələndə yarımşəffaf fon
          transparent ? 'border-transparent hover:bg-white/10 data-[state=open]:bg-white/10' : 'border-border hover:bg-card data-[state=open]:bg-card',
          className)}>
        <LanguageFlag lang={current} />
        <span className="hidden uppercase sm:inline">{current}</span>
        <span aria-hidden className={cn('h-4 w-px', transparent ? 'bg-white/25' : 'bg-border')} />
        <ThemeIcon className="size-4 text-muted-foreground" aria-hidden />
        <ChevronDown className="size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className={cn('w-60 rounded-xl p-1.5', transparent && GLASS)}>
        <DropdownMenuLabel className="px-2.5 pt-1 pb-1.5 text-xs font-medium text-muted-foreground">{t('prefs.language')}</DropdownMenuLabel>
        {LANGUAGES.map(lng => (
          <DropdownMenuItem key={lng} lang={lng} onSelect={e => { e.preventDefault(); setLanguage(lng) }}
            className="min-h-10 gap-2.5 rounded-lg px-2.5 text-sm">
            <LanguageFlag lang={lng} />
            <span className="flex-1">{LANGUAGE_NAMES[lng]}</span>
            {lng === current && <Check className="size-4 text-brand" aria-hidden />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator className="my-1.5" />
        <DropdownMenuLabel className="px-2.5 pt-1 pb-1.5 text-xs font-medium text-muted-foreground">{t('prefs.theme')}</DropdownMenuLabel>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-foreground/[0.04] p-1">
          {THEMES.map(({ key, Icon }) => (
            <DropdownMenuItem key={key} role="menuitemradio" aria-checked={theme === key}
              onSelect={e => { e.preventDefault(); setTheme(key) }}
              className={cn('min-h-9 justify-center gap-1.5 rounded-md text-sm font-medium',
                theme === key ? 'bg-background text-foreground shadow-sm ring-1 ring-border focus:bg-background' : 'text-muted-foreground')}>
              <Icon aria-hidden />{t(`settings.theme.${key}`)}
            </DropdownMenuItem>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

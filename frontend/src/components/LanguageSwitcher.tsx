import { ChevronDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { currentLanguage, LANGUAGE_NAMES, LANGUAGES, setLanguage } from '@/i18n'
import { cn } from '@/lib/utils'
import { LanguageFlag } from './LanguageFlag'

/**
 * Yığcam dil seçicisi: bayraq + "AZ" + ox. Açılanda yalnız digər dillər (bayraq + kod) görünür.
 * compact: yuxarı menyuda (orada yer azdır) "AZ" yazısı yalnız geniş ekranda (xl) görünür.
 */
export function LanguageSwitcher({ className, compact }: { className?: string; compact?: boolean }) {
  const { t } = useTranslation()
  const current = currentLanguage()
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger aria-label={`${t('language.label')}: ${LANGUAGE_NAMES[current]}`}
        className={cn('group flex min-h-10 shrink-0 items-center rounded-full border border-border text-sm font-semibold outline-none hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=open]:bg-card',
          compact ? 'gap-1.5 px-2.5' : 'gap-2 px-3', className)}>
        <LanguageFlag lang={current} />
        <span className={cn('uppercase', compact && 'hidden xl:inline')}>{current}</span>
        <ChevronDown className="size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-0 rounded-xl p-1">
        {LANGUAGES.filter(lng => lng !== current).map(lng => (
          <DropdownMenuItem key={lng} lang={lng} aria-label={LANGUAGE_NAMES[lng]} onSelect={() => setLanguage(lng)}
            className="gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold">
            <LanguageFlag lang={lng} />
            <span className="uppercase">{lng}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

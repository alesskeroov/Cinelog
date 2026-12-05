import { Globe } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { LANGUAGE_NAMES, LANGUAGES, setLanguage, type Language } from '@/i18n'
import { cn } from '@/lib/utils'

/** Yığcam dil seçicisi: qlobus + "AZ" düyməsi, açılanda üç dil. Daxil olmamış səhifələr və başlıq üçün. */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { t, i18n } = useTranslation()
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger aria-label={t('language.label')}
        className={cn('flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50', className)}>
        <Globe className="size-4" aria-hidden />
        <span className="uppercase">{i18n.language}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuRadioGroup value={i18n.language} onValueChange={v => setLanguage(v as Language)}>
          {LANGUAGES.map(lng => (
            <DropdownMenuRadioItem key={lng} value={lng} lang={lng}>{LANGUAGE_NAMES[lng]}</DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

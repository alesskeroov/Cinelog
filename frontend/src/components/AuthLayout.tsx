import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { CinemaPanel } from './CinemaPanel'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Logo } from './Logo'

/**
 * Giriş/qeydiyyat: solda forma (yuxarıda "← Ana səhifə"), sağda imkan slaydları (mobildə gizlənir).
 * Sahələrin hündürlüyü, yumru küncü və yaşıl fokus halqası buradan verilir — FormField başqa yerlərdə dəyişmir.
 */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <div className="min-h-svh lg:grid lg:grid-cols-2">
      <div className="flex min-h-svh flex-col px-6 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ChevronLeft className="size-4" aria-hidden />{t('auth.backHome')}
          </Link>
          <LanguageSwitcher />
        </div>
        <div className="mx-auto my-auto w-full max-w-md py-10">
          <Logo className="text-2xl" />
          <h1 className="mt-6 text-4xl font-bold tracking-[-0.04em]">{title}</h1>
          <p className="mt-2 mb-8 text-muted-foreground">{subtitle}</p>
          <div className="[&_input]:h-12 [&_input]:rounded-[12px] [&_input]:px-4 [&_input]:text-[15px] [&_input:focus-visible]:border-brand/60 [&_input:focus-visible]:ring-4 [&_input:focus-visible]:ring-brand/15 [&_input[aria-invalid=true]]:border-destructive [&_label]:text-sm">
            {children}
          </div>
        </div>
        <p className="text-center text-xs text-muted-foreground">{t('tmdb.attribution')}</p>
      </div>
      <CinemaPanel className="sticky top-0 hidden h-svh lg:block lg:rounded-l-[28px]" />
    </div>
  )
}

/** Giriş/qeydiyyat göndər düyməsi: tam en, tünd temada ağ, açıq temada qara */
export const authSubmitClass = 'mt-3 h-12 w-full rounded-[12px] bg-foreground text-[15px] font-semibold text-background hover:bg-foreground/90'

/** Formanın altındakı "Hesabın yoxdur? / Artıq hesabın var?" sətri */
export const authSwitchClass = 'mt-8 border-t border-border pt-6 text-center text-sm text-muted-foreground'

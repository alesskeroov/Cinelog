import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { CinemaPanel } from './CinemaPanel'
import { Logo } from './Logo'

/**
 * Giriş/qeydiyyat: solda sadə forma, sağda "kino kadrı" paneli (mobildə gizlənir).
 * Forma sahələrinin yumru küncü və yaşıl fokus halqası buradan verilir — FormField başqa yerlərdə dəyişmir.
 */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <div className="min-h-svh md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex min-h-svh flex-col px-6 py-6 md:px-12">
        <Link to="/" className="min-h-11 self-start content-center"><Logo className="text-xl" /></Link>
        <div className="my-auto w-full max-w-sm self-center py-10 md:self-start">
          <h1 className="text-3xl font-semibold tracking-[-0.04em]">{title}</h1>
          <p className="mt-2 mb-7 text-sm text-muted-foreground">{subtitle}</p>
          <div className="[&_input]:rounded-[12px] [&_input]:bg-foreground/[0.02] [&_input:focus-visible]:border-brand/60 [&_input:focus-visible]:ring-4 [&_input:focus-visible]:ring-brand/15">
            {children}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">{t('tmdb.attribution')}</p>
      </div>
      <CinemaPanel className="sticky top-3 m-3 hidden h-[calc(100svh-1.5rem)] rounded-[22px] md:block" />
    </div>
  )
}

/** Giriş/qeydiyyat göndər düyməsi: tünd temada ağ, açıq temada qara, yumru */
export const authSubmitClass = 'mt-2 min-h-11 rounded-full bg-foreground text-background hover:bg-foreground/90'

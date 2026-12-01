import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Logo } from './Logo'

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-svh flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <Logo />
          <h1 className="mt-6 text-2xl font-semibold">{title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-6">{children}</div>
      </div>
      <p className="mt-10 max-w-sm text-center text-xs text-muted-foreground">{t('tmdb.attribution')}</p>
    </div>
  )
}

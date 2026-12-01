import { useTranslation } from 'react-i18next'

export function ComingSoonPage({ titleKey }: { titleKey: string }) {
  const { t } = useTranslation()
  return (
    <section>
      <h1 className="text-2xl font-semibold">{t(titleKey)}</h1>
      <div className="mt-6 rounded-2xl border border-border bg-card p-6">
        <p className="font-medium">{t('common.comingSoon')}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t('common.comingSoonText')}</p>
      </div>
    </section>
  )
}

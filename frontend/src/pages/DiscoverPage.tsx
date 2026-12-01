import { Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

/** Dilim 2-də uyğunluq siyahısı ilə əvəz olunacaq. */
export function DiscoverPage() {
  const { t } = useTranslation()
  return (
    <section>
      <h1 className="text-2xl font-semibold">{t('discover.title')}</h1>
      <div className="mt-6 flex flex-col items-start gap-4 rounded-2xl border border-border bg-card p-6">
        <Sparkles className="size-6 text-brand" />
        <p className="max-w-md text-muted-foreground">{t('discover.soon')}</p>
        <Button asChild className="min-h-11"><Link to="/onboarding">{t('discover.rateMore')}</Link></Button>
      </div>
    </section>
  )
}

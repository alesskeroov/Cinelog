import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Logo } from '@/components/Logo'
import { primaryCta } from './Hero'
import { container, SectionTitle } from './HowItWorks'

/** Son çağırış (arxada nəfəs alan işıq) + footer. */
export function ClosingCta() {
  const { t } = useTranslation()
  return (
    <>
      <section className="relative overflow-hidden border-t border-foreground/5 px-4 py-24 text-center">
        <div aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 h-72 w-[36rem] max-w-full -translate-x-1/2 -translate-y-1/2">
          <div className="size-full animate-glow rounded-full bg-[radial-gradient(ellipse,color-mix(in_oklab,var(--brand)_14%,transparent),transparent_65%)]" />
        </div>
        <div className="relative">
          <SectionTitle className="mx-auto">{t('landing.closing.title')}</SectionTitle>
          <p className="mx-auto mt-4 mb-8 max-w-md text-muted-foreground">{t('landing.closing.text')}</p>
          <Link to="/register" className={primaryCta}>{t('landing.cta')}<span aria-hidden className="ml-1.5">→</span></Link>
        </div>
      </section>

      <footer className="border-t border-foreground/5">
        <div className={`${container} flex flex-col gap-3 py-6 text-xs text-muted-foreground md:flex-row md:items-center md:justify-between`}>
          <p><Logo className="text-sm text-foreground" /> · {t('landing.closing.madeBy')}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <a href="#about" className="hover:text-foreground">{t('landing.navAbout')}</a>
            <a href="#how" className="hover:text-foreground">{t('landing.navHow')}</a>
            <a href="#app" className="hover:text-foreground">{t('landing.navApp')}</a>
          </div>
        </div>
      </footer>
    </>
  )
}

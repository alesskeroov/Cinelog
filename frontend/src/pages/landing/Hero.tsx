import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { HeroChat } from './HeroChat'

/** Əsas düymə: tünd temada ağ, açıq temada qara (yaşıl yalnız vurğudur) */
export const primaryCta =
  'inline-flex min-h-12 items-center rounded-full bg-foreground px-6 text-[15px] font-semibold text-background transition-opacity hover:opacity-90'

/** İki sütun: mətn və söhbət heç vaxt üst-üstə düşmür; dar ekranda söhbət mətnin altına keçir. */
export function Hero() {
  const { t } = useTranslation()
  return (
    <section className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-12 px-4 pt-10 pb-20 md:min-h-[calc(100svh-5.5rem)] md:grid-cols-[minmax(0,1fr)_340px] md:px-8 md:pb-16">
      <div>
        <p className="mb-5 flex items-center gap-2 text-xs text-muted-foreground">
          <i aria-hidden className="size-1.5 animate-live-dot rounded-full bg-brand shadow-[0_0_0_4px_color-mix(in_oklab,var(--brand)_20%,transparent)]" />
          {t('landing.eyebrow')}
        </p>
        <h1 className="max-w-[30rem] text-[clamp(2.4rem,6vw,3.6rem)] leading-[1.03] font-semibold tracking-[-0.045em] text-balance">
          {t('landing.titleStart')} <span className="text-muted-foreground">{t('landing.titleAccent')}</span> {t('landing.titleEnd')}
          <span className="text-brand">.</span>
        </h1>
        <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-muted-foreground">{t('landing.subtitle')}</p>
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <Link to="/register" className={primaryCta}>{t('landing.cta')}<span aria-hidden className="ml-1.5">→</span></Link>
          <Link to="/login" className="inline-flex min-h-12 items-center px-4 text-[15px] font-medium">{t('landing.login')}</Link>
        </div>
      </div>
      <HeroChat className="justify-self-center md:justify-self-end" />
    </section>
  )
}

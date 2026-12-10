import { useTranslation } from 'react-i18next'
import { container, Kicker, SectionTitle } from './HowItWorks'

/** Tez-tez verilən suallar: yerli <details> — açıb-bağlamaq üçün əlavə kod lazım deyil. */
export function FaqSection() {
  const { t } = useTranslation()
  const items = [1, 2, 3, 4, 5].map(n => ({ q: t(`landing.faq.q${n}`), a: t(`landing.faq.a${n}`) }))

  return (
    <section id="faq" className={`${container} grid scroll-mt-24 gap-10 py-20 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-16`}>
      <div>
        <Kicker>{t('landing.faq.kicker')}</Kicker>
        <SectionTitle>{t('landing.faq.title')}</SectionTitle>
      </div>
      <div>
        {items.map(({ q, a }, i) => (
          <details key={i} open={i === 0} className="group border-b border-foreground/10">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-[15px] [&::-webkit-details-marker]:hidden">
              {q}
              <span aria-hidden className="text-lg text-muted-foreground">
                <span className="group-open:hidden">+</span><span className="hidden group-open:inline">−</span>
              </span>
            </summary>
            <p className="max-w-2xl pb-4 text-sm leading-relaxed text-muted-foreground">{a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

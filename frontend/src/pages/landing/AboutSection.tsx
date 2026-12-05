import { Bell, Dices, ListVideo, Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useInView } from '@/hooks/useInView'
import { cn } from '@/lib/utils'
import { ABOUT_LINKS } from './content'
import { container, Kicker, SectionTitle } from './HowItWorks'

const linkClass = 'inline-flex min-h-11 items-center rounded-full border border-foreground/15 px-4 text-sm font-medium hover:bg-foreground/5'

/**
 * "Haqqında": Cinelog nədir, nə üçündür və nələr edə bilir.
 * Solda təqdimat mətni, sağda əsas imkanlar; altda qurucudan qısa qeyd və (doluysa) linklər.
 */
export function AboutSection({ links = ABOUT_LINKS }: { links?: { github: string; contact: string } }) {
  const { t } = useTranslation()
  const { ref, visible } = useInView<HTMLElement>()
  const features = [
    { icon: Star, title: t('landing.about.f1'), text: t('landing.about.f1Text') },
    { icon: ListVideo, title: t('landing.about.f2'), text: t('landing.about.f2Text') },
    { icon: Dices, title: t('landing.about.f3'), text: t('landing.about.f3Text') },
    { icon: Bell, title: t('landing.about.f4'), text: t('landing.about.f4Text') },
  ]

  return (
    <section id="about" ref={ref}
      className={cn(container, 'grid scroll-mt-24 gap-12 py-20 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:gap-16 md:py-28')}>
      <div className={cn(visible ? 'animate-rise' : 'motion-safe:opacity-0')}>
        <Kicker>{t('landing.about.kicker')}</Kicker>
        <SectionTitle className="mb-5">{t('landing.about.title')}</SectionTitle>
        <div className="max-w-xl space-y-3.5 text-[17px] leading-relaxed text-foreground/80">
          <p>{t('landing.about.p1')}</p>
          <p>{t('landing.about.p2')}</p>
        </div>
        <p className="mt-6 max-w-xl border-l-2 border-brand/50 pl-4 text-sm leading-relaxed text-muted-foreground">
          {t('landing.about.note')}
        </p>
        {(links.github || links.contact) && (
          <div className="mt-6 flex flex-wrap gap-2">
            {links.github && <a href={links.github} target="_blank" rel="noreferrer" className={linkClass}>{t('landing.about.github')}</a>}
            {links.contact && <a href={links.contact} className={linkClass}>{t('landing.about.contact')}</a>}
          </div>
        )}
      </div>

      <ul className="grid content-start gap-3 sm:grid-cols-2">
        {features.map(({ icon: Icon, title, text }, i) => (
          <li key={i} style={{ animationDelay: `${150 + i * 100}ms` }}
            className={cn('rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-5', visible ? 'animate-rise' : 'motion-safe:opacity-0')}>
            <span className="grid size-10 place-items-center rounded-full bg-brand/10 text-brand">
              <Icon className="size-5" aria-hidden />
            </span>
            <h3 className="mt-4 font-semibold tracking-tight">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

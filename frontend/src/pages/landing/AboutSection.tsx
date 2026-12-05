import { useTranslation } from 'react-i18next'
import { useInView } from '@/hooks/useInView'
import { posterUrl } from '@/lib/tmdbImage'
import { cn } from '@/lib/utils'
import { ABOUT_LINKS, ABOUT_PHOTO_URL, FAVORITE_FILMS } from './content'
import { container, Kicker, SectionTitle } from './HowItWorks'

const linkClass = 'inline-flex min-h-11 items-center rounded-full border border-foreground/15 px-4 text-sm font-medium hover:bg-foreground/5'

/** Səmimi, birinci şəxsdə "Haqqımda". Mətn i18n-dən, linklər/foto content.ts-dən (boş link göstərilmir). */
export function AboutSection({ links = ABOUT_LINKS }: { links?: { github: string; contact: string } }) {
  const { t } = useTranslation()
  const { ref, visible } = useInView<HTMLElement>()

  return (
    <section id="about" ref={ref}
      className={cn(container, 'grid scroll-mt-24 items-center gap-12 py-20 md:grid-cols-[240px_minmax(0,1fr)] md:gap-16 md:py-28', visible ? 'animate-rise' : 'motion-safe:opacity-0')}>
      <div className="relative mx-auto aspect-[4/5] w-48 -rotate-3 rounded-3xl border border-foreground/10 bg-gradient-to-br from-foreground/10 to-foreground/[0.02] shadow-2xl md:w-[220px]">
        {ABOUT_PHOTO_URL
          ? <img src={ABOUT_PHOTO_URL} alt="" className="size-full rounded-3xl object-cover" />
          : <span aria-hidden className="grid size-full place-items-center text-6xl">👋</span>}
        <span className="absolute -right-4 -bottom-3.5 rotate-6 rounded-full border border-foreground/10 bg-card px-3 py-1.5 text-xs shadow-lg">
          {t('landing.about.hello')}
        </span>
      </div>

      <div>
        <Kicker>{t('landing.about.kicker')}</Kicker>
        <SectionTitle className="mb-5">{t('landing.about.title')}</SectionTitle>
        <div className="max-w-xl space-y-3.5 text-[17px] leading-relaxed text-foreground/80">
          <p>{t('landing.about.p1')}</p>
          <p>{t('landing.about.p2')}</p>
        </div>
        <div className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
          {t('landing.about.favorites')}:
          {FAVORITE_FILMS.map(f => (
            <img key={f.name} src={posterUrl(f.posterPath) ?? undefined} alt={f.name} loading="lazy"
              className="aspect-[2/3] w-8 rounded object-cover" />
          ))}
        </div>
        {(links.github || links.contact) && (
          <div className="mt-6 flex flex-wrap gap-2">
            {links.github && <a href={links.github} target="_blank" rel="noreferrer" className={linkClass}>{t('landing.about.github')}</a>}
            {links.contact && <a href={links.contact} className={linkClass}>{t('landing.about.contact')}</a>}
          </div>
        )}
      </div>
    </section>
  )
}

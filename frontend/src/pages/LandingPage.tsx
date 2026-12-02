import { MessageCircle, Sparkles, Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { usePopularTitles } from '@/api/titles'
import { Logo } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Button } from '@/components/ui/button'
import { useInView } from '@/hooks/useInView'
import { cn } from '@/lib/utils'
import { PosterMarquee } from './landing/PosterMarquee'
import { TryDemo } from './landing/TryDemo'

/** Qonaqlar üçün ana səhifə: hərəkətli hero (A) → "Özün sına" demosu (B) → necə işləyir → çağırış. */
export function LandingPage() {
  const { t } = useTranslation()
  const popular = usePopularTitles()
  const titles = popular.data ?? []

  return (
    <div className="min-h-svh overflow-x-hidden">
      <header className="absolute inset-x-0 top-0 z-20 mx-auto flex max-w-6xl items-center justify-between px-4 py-5 md:px-8">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button asChild variant="ghost" className="min-h-11"><Link to="/login">{t('landing.login')}</Link></Button>
          <Button asChild className="min-h-11 bg-brand text-brand-foreground hover:bg-brand/90"><Link to="/register">{t('landing.register')}</Link></Button>
        </div>
      </header>

      {/* A — kino lenti */}
      <section className="relative flex min-h-svh items-center justify-center overflow-hidden">
        <PosterMarquee titles={titles} />
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,color-mix(in_oklab,var(--background)_55%,transparent)_0%,color-mix(in_oklab,var(--background)_92%,transparent)_55%,var(--background)_100%)]" />

        <FloatingChip className="top-[22%] left-[8%]" letter="L" name="Leyla" value="96%" />
        <FloatingChip className="right-[8%] bottom-[22%] [animation-delay:1.5s]" letter="K" name="Kamal" value="90%" />
        <FloatingChip className="top-[30%] right-[12%] hidden [animation-delay:3s] md:flex" letter="🍿" name={t('landing.sharedFilms', { count: 9 })} />

        <div className="relative z-10 flex max-w-3xl flex-col items-center px-4 text-center">
          <h1 className="text-5xl leading-[1.05] font-semibold tracking-tight md:text-7xl">
            {t('landing.titleStart')}{' '}
            <span className="animate-shine bg-[linear-gradient(90deg,var(--brand),#a7f3d0,var(--brand))] bg-[length:200%_auto] bg-clip-text text-transparent">
              {t('landing.titleAccent')}
            </span>{' '}
            {t('landing.titleEnd')}<span className="text-brand">.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">{t('landing.tagline')}</p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="min-h-12 animate-breathe bg-brand px-7 text-brand-foreground hover:bg-brand/90">
              <Link to="/register">{t('landing.register')}</Link>
            </Button>
            <Button asChild size="lg" variant="secondary" className="min-h-12 px-7"><Link to="/login">{t('landing.login')}</Link></Button>
          </div>
        </div>
      </section>

      {/* B — özün sına */}
      <TryDemo titles={titles} />

      <HowItWorks />

      <footer className="px-4 py-8 text-center text-xs text-muted-foreground">{t('tmdb.attribution')}</footer>
    </div>
  )
}

function FloatingChip({ className, letter, name, value }: { className: string; letter: string; name: string; value?: string }) {
  return (
    <div aria-hidden className={cn(
      'absolute z-10 flex animate-float items-center gap-2 rounded-2xl border border-border bg-card/90 px-3 py-2 text-sm shadow-xl backdrop-blur',
      className)}>
      <span className="flex size-7 items-center justify-center rounded-full bg-accent text-xs font-semibold">{letter}</span>
      {name}
      {value && <b className="text-brand">{value}</b>}
    </div>
  )
}

function HowItWorks() {
  const { t } = useTranslation()
  const { ref, visible } = useInView<HTMLOListElement>()
  const steps = [
    { icon: Star, title: t('landing.step1'), text: t('landing.step1Text') },
    { icon: Sparkles, title: t('landing.step2'), text: t('landing.step2Text') },
    { icon: MessageCircle, title: t('landing.step3'), text: t('landing.step3Text') },
  ]

  return (
    <section className="mx-auto max-w-5xl px-4 py-20 md:px-8">
      <h2 className="text-center text-3xl font-semibold">{t('landing.howTitle')}</h2>
      <ol ref={ref} className="mt-12 grid gap-4 md:grid-cols-3">
        {steps.map(({ icon: Icon, title, text }, i) => (
          <li key={title} style={{ transitionDelay: `${i * 150}ms` }}
            className={cn('rounded-2xl border border-border bg-card p-6 transition-all duration-700',
              visible ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0')}>
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-full bg-brand/15 text-sm font-semibold text-brand">{i + 1}</span>
              <Icon className="size-5 text-brand" />
            </div>
            <h3 className="mt-4 font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{text}</p>
          </li>
        ))}
      </ol>
      <div className="mt-14 flex flex-col items-center gap-4 text-center">
        <p className="text-muted-foreground">{t('landing.cta')}</p>
        <Button asChild size="lg" className="min-h-12 bg-brand px-7 text-brand-foreground hover:bg-brand/90">
          <Link to="/register">{t('landing.register')}</Link>
        </Button>
      </div>
    </section>
  )
}

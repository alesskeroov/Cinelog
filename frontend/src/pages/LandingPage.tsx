import { MessageCircle, Sparkles, Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { usePopularTitles } from '@/api/titles'
import { Logo } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Button } from '@/components/ui/button'
import { posterUrl } from '@/lib/tmdbImage'

/** Qonaqlar üçün ana səhifə: Cinelog nədir, necə işləyir, qeydiyyat. */
export function LandingPage() {
  const { t } = useTranslation()
  const popular = usePopularTitles()
  const posters = (popular.data ?? []).map(p => posterUrl(p.posterPath)).filter((u): u is string => u !== null).slice(0, 12)
  const steps = [
    { icon: Star, title: t('landing.step1'), text: t('landing.step1Text') },
    { icon: Sparkles, title: t('landing.step2'), text: t('landing.step2Text') },
    { icon: MessageCircle, title: t('landing.step3'), text: t('landing.step3Text') },
  ]

  return (
    <div className="min-h-svh">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 md:px-8">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button asChild variant="ghost" className="min-h-11"><Link to="/login">{t('landing.login')}</Link></Button>
          <Button asChild className="min-h-11 bg-brand text-brand-foreground hover:bg-brand/90"><Link to="/register">{t('landing.register')}</Link></Button>
        </div>
      </header>

      <section className="relative overflow-hidden">
        {/* Arxa fonda populyar plakatlar — film hissi, amma mətnə mane olmur */}
        <div aria-hidden className="pointer-events-none absolute inset-0 grid grid-cols-4 gap-3 p-3 opacity-20 blur-[2px] sm:grid-cols-6">
          {posters.map(src => <img key={src} src={src} alt="" className="aspect-[2/3] w-full rounded-lg object-cover" />)}
        </div>
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/85 to-background" />

        <div className="relative mx-auto flex max-w-3xl flex-col items-center px-4 py-24 text-center md:py-32">
          <h1 className="text-4xl font-semibold tracking-tight md:text-6xl">
            {t('landing.title')}<span className="text-brand">.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">{t('landing.subtitle')}</p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="min-h-12 bg-brand px-6 text-brand-foreground hover:bg-brand/90">
              <Link to="/register">{t('landing.register')}</Link>
            </Button>
            <Button asChild size="lg" variant="secondary" className="min-h-12 px-6"><Link to="/login">{t('landing.login')}</Link></Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16 md:px-8">
        <h2 className="text-center text-2xl font-semibold">{t('landing.howTitle')}</h2>
        <ol className="mt-10 grid gap-4 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="rounded-2xl border border-border bg-card p-6">
              <div className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-brand/15 text-sm font-semibold text-brand">{i + 1}</span>
                <Icon className="size-5 text-brand" />
              </div>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-12 flex flex-col items-center gap-4 text-center">
          <p className="text-muted-foreground">{t('landing.cta')}</p>
          <Button asChild size="lg" className="min-h-12 bg-brand px-6 text-brand-foreground hover:bg-brand/90">
            <Link to="/register">{t('landing.register')}</Link>
          </Button>
        </div>
      </section>

      <footer className="px-4 py-8 text-center text-xs text-muted-foreground">{t('tmdb.attribution')}</footer>
    </div>
  )
}

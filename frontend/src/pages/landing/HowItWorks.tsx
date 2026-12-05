import { MessageCircle, Star, Users } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useInView } from '@/hooks/useInView'
import { cn } from '@/lib/utils'

/** Bölmə başlığının üstündəki kiçik yaşıl yazı */
export function Kicker({ children }: { children: ReactNode }) {
  return <p className="text-xs font-semibold tracking-widest text-brand uppercase">{children}</p>
}

/** Bölmə başlığı (sonunda yaşıl nöqtə) */
export function SectionTitle({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <h2 className={cn('mt-2.5 max-w-2xl text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.04em] text-balance', className)}>
      {children}<span className="text-brand">.</span>
    </h2>
  )
}

/** Bölmələrin ortaq eni (hero ilə eyni) */
export const container = 'mx-auto w-full max-w-[110rem] px-5 sm:px-8 lg:px-16'

/** Xəttin bir hissəsinin dolma müddəti (ms) — dairənin yanma gecikməsi də budur */
const SEGMENT_MS = 900

/**
 * Bölmə görünəndən sonra neçə hissənin dolduğu (0 → 1 → 2). Xətt addım-addım dolur,
 * çatdığı dairə yanır. "Hərəkəti azalt" açıqdırsa dərhal dolu göstərilir.
 */
function useStepProgress(visible: boolean, segments: number) {
  const [filled, setFilled] = useState(0)

  useEffect(() => {
    if (!visible) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setFilled(segments)
      return
    }
    // addımlar qalxdıqdan sonra başla, hər hissə arasında qısa fasilə
    const timers = Array.from({ length: segments }, (_, i) =>
      window.setTimeout(() => setFilled(i + 1), 700 + i * (SEGMENT_MS + 250)))
    return () => timers.forEach(clearTimeout)
  }, [visible, segments])

  return filled
}

/**
 * Üç addım: kart yox — ikon, nömrə, başlıq, mətn; addımlar xətlə birləşir.
 * Bölmə ekrana girəndə addımlar ardıcıl qalxır, sonra xətt soldan sağa hissə-hissə dolur
 * və çatdığı addımın dairəsi yaşıl yanır.
 */
export function HowItWorks() {
  const { t } = useTranslation()
  const { ref, visible } = useInView<HTMLElement>()
  const filled = useStepProgress(visible, 2)
  const steps = [
    { icon: Star, title: t('landing.how.step1'), text: t('landing.how.step1Text') },
    { icon: Users, title: t('landing.how.step2'), text: t('landing.how.step2Text') },
    { icon: MessageCircle, title: t('landing.how.step3'), text: t('landing.how.step3Text') },
  ]

  return (
    <section id="how" ref={ref} className={cn(container, 'scroll-mt-24 py-20 md:py-28')}>
      <Kicker>{t('landing.how.kicker')}</Kicker>
      <SectionTitle>{t('landing.how.title')}</SectionTitle>
      <ol className="relative mt-14 grid gap-12 md:grid-cols-3 md:gap-10">
        {/* addımları birləşdirən xətt (yalnız geniş ekranda): sönük iz + üstündə dolan yaşıl hissə */}
        <span aria-hidden className="absolute top-7 right-[16%] left-[16%] hidden h-0.5 -translate-y-1/2 overflow-hidden rounded-full bg-foreground/10 md:block">
          <span data-testid="how-line-fill" className="absolute inset-0 origin-left rounded-full bg-gradient-to-r from-brand/70 to-brand ease-in-out motion-safe:transition-transform"
            style={{ transform: `scaleX(${filled / 2})`, transitionDuration: `${SEGMENT_MS}ms` }} />
        </span>
        {steps.map(({ icon: Icon, title, text }, i) => {
          const lit = visible && i <= filled
          return (
          <li key={i} style={{ animationDelay: `${i * 150}ms` }}
            className={cn('relative flex flex-col items-start md:items-center md:text-center', visible ? 'animate-rise' : 'motion-safe:opacity-0')}>
            {/* dairə xətt ona çatanda yanır (ilk dairə dərhal) */}
            <span style={{ transitionDelay: lit && i > 0 ? `${SEGMENT_MS - 150}ms` : '0ms' }}
              className={cn('relative grid size-14 place-items-center rounded-full border bg-background transition-[color,border-color,box-shadow] duration-500',
                lit ? 'border-brand/60 text-brand shadow-[0_0_0_6px_color-mix(in_oklab,var(--color-brand)_12%,transparent)]' : 'border-foreground/15 text-foreground')}>
              <Icon className="size-6" aria-hidden />
            </span>
            <p className="mt-5 text-xs text-muted-foreground tabular-nums">0{i + 1}</p>
            <h3 className="mt-1 text-xl font-semibold tracking-tight">{title}</h3>
            <p className="mt-2 max-w-xs leading-relaxed text-muted-foreground">{text}</p>
          </li>
          )
        })}
      </ol>
    </section>
  )
}

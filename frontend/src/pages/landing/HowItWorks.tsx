import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useInView } from '@/hooks/useInView'
import { posterUrl } from '@/lib/tmdbImage'
import { cn } from '@/lib/utils'
import { HERO_FILM } from './content'

/** Bölmə başlığının üstündəki kiçik yaşıl yazı */
export function Kicker({ children }: { children: ReactNode }) {
  return <p className="text-xs font-semibold tracking-widest text-brand uppercase">{children}</p>
}

/** Bölmə başlığı (sonunda yaşıl nöqtə) */
export function SectionTitle({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <h2 className={cn('mt-2.5 max-w-xl text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.08] font-semibold tracking-[-0.04em] text-balance', className)}>
      {children}<span className="text-brand">.</span>
    </h2>
  )
}

/**
 * Üç addım. Bölmə ekrana girəndə kartlar ardıcıl qalxır və mini səhnələr canlanır.
 * Animasiya başlamasa da (baza stil) hər şey son vəziyyətdə görünür.
 */
export function HowItWorks() {
  const { t } = useTranslation()
  const { ref, visible } = useInView<HTMLElement>()
  const steps = [
    { title: t('landing.how.step1'), text: t('landing.how.step1Text'), stage: <RateStage animate={visible} /> },
    { title: t('landing.how.step2'), text: t('landing.how.step2Text'), stage: <MatchStage animate={visible} /> },
    { title: t('landing.how.step3'), text: t('landing.how.step3Text'), stage: <ChatStage animate={visible} /> },
  ]

  return (
    <section id="how" ref={ref} className="mx-auto max-w-6xl scroll-mt-24 px-4 py-20 md:px-8 md:py-28">
      <Kicker>{t('landing.how.kicker')}</Kicker>
      <SectionTitle>{t('landing.how.title')}</SectionTitle>
      <ol className="mt-10 grid gap-4 md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={i} style={{ animationDelay: `${i * 150}ms` }}
            className={cn('rounded-[20px] border border-foreground/10 bg-foreground/[0.025] p-4', visible && 'animate-rise')}>
            <div aria-hidden className="grid h-36 place-items-center overflow-hidden rounded-[14px] border border-foreground/5 bg-background">
              {s.stage}
            </div>
            <p className="mt-4 text-xs text-muted-foreground tabular-nums">0{i + 1}</p>
            <h3 className="mt-1 text-[17px] font-semibold tracking-tight">{s.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

function RateStage({ animate }: { animate: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <img src={posterUrl(HERO_FILM.posterPath) ?? undefined} alt="" loading="lazy"
        className="aspect-[2/3] w-14 rounded-md object-cover shadow-xl" />
      <div className="flex gap-0.5 text-xl text-brand">
        {[0, 1, 2, 3, 4].map(i => (
          <span key={i} style={{ animationDelay: `${i * 0.2}s` }} className={cn('inline-block', animate && 'animate-star-fill')}>★</span>
        ))}
      </div>
    </div>
  )
}

function MatchStage({ animate }: { animate: boolean }) {
  const avatars = [['F', 'from-[#ff9fb8] to-[#c4568a]'], ['K', 'from-[#8aa8ff] to-[#5b6bff]'], ['N', 'from-[#f3c27a] to-[#c4702a]']]
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center gap-2.5">
      <div className={cn('grid size-24 place-items-center rounded-full', animate && 'animate-ring-fill')}
        style={{ background: 'conic-gradient(var(--brand) calc(var(--p) * 1%), color-mix(in oklab, var(--foreground) 8%, transparent) 0)' }}>
        <div className="grid size-20 place-items-center rounded-full bg-background text-xl font-semibold tracking-tight">92%</div>
      </div>
      <div className="flex">
        {avatars.map(([l, g]) => (
          <span key={l} className={cn('-ml-1.5 grid size-6 place-items-center rounded-full border-2 border-background bg-gradient-to-br text-[9px] font-bold text-white first:ml-0', g)}>{l}</span>
        ))}
      </div>
    </div>
  )
}

function ChatStage({ animate }: { animate: boolean }) {
  const { t } = useTranslation()
  const bubbles = [
    { text: `🎬 ${HERO_FILM.name} · ★5`, out: false },
    { text: t('landing.how.miniReply'), out: true },
    { text: t('landing.how.miniAsk'), out: false },
  ]
  return (
    <div className="flex w-4/5 flex-col gap-1.5">
      {bubbles.map((b, i) => (
        <span key={i} style={{ animationDelay: `${i * 0.9}s` }}
          className={cn('rounded-2xl px-2.5 py-1.5 text-[11px]', animate && 'animate-chat-pop',
            b.out ? 'self-end border border-brand/20 bg-brand/12' : 'self-start bg-foreground/5')}>
          {b.text}
        </span>
      ))}
    </div>
  )
}

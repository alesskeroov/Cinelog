import { CheckCircle2, Compass, Globe, Download, EllipsisVertical, Share, SquarePlus, Smartphone } from 'lucide-react'
import { useState, type ComponentType } from 'react'
import { useTranslation } from 'react-i18next'
import { useInView } from '@/hooks/useInView'
import { guessPlatform, isStandalone, useInstallPrompt } from '@/lib/installPrompt'
import { cn } from '@/lib/utils'
import { primaryCta } from './Hero'
import { container, Kicker, SectionTitle } from './HowItWorks'

type Platform = 'ios' | 'android'

const STEPS: Record<Platform, ComponentType<{ className?: string }>[]> = {
  ios: [Compass, Share, SquarePlus],
  android: [Globe, EllipsisVertical, SquarePlus],
}

/**
 * "Telefonuna əlavə et": mağazada tətbiq hələ yoxdur (tezliklə), o vaxta qədər sayt
 * ana ekrana əlavə olunur (PWA). iPhone və Android üçün 3 addımlıq təlimat; brauzer
 * quraşdırma təklifi verirsə (Android Chrome) — bir düymə ilə quraşdırılır.
 */
export function InstallSection() {
  const { t } = useTranslation()
  const { ref, visible } = useInView<HTMLElement>()
  const [platform, setPlatform] = useState<Platform>(guessPlatform)
  const install = useInstallPrompt()
  const installed = isStandalone()

  return (
    <section id="app" ref={ref}
      className={cn(container, 'grid scroll-mt-24 items-center gap-12 py-20 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-16 md:py-28')}>
      <div className={cn(visible ? 'animate-rise' : 'motion-safe:opacity-0')}>
        <Kicker>{t('landing.install.kicker')}</Kicker>
        <SectionTitle className="mb-5">{t('landing.install.title')}</SectionTitle>
        <p className="max-w-xl text-[17px] leading-relaxed text-foreground/80">{t('landing.install.text')}</p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          {installed ? (
            <p className="inline-flex min-h-12 items-center gap-2 text-[15px] font-medium text-brand">
              <CheckCircle2 className="size-5" aria-hidden />{t('landing.install.installed')}
            </p>
          ) : install && (
            <button type="button" onClick={() => void install()} className={primaryCta}>
              <Download className="mr-2 size-4" aria-hidden />{t('landing.install.button')}
            </button>
          )}
        </div>

        {/* Mağazalar — tezliklə */}
        <div className="mt-8">
          <p className="mb-3 text-xs font-semibold tracking-widest text-muted-foreground uppercase">{t('landing.install.soon')}</p>
          <ul className="flex flex-wrap gap-2.5">
            {['App Store', 'Google Play'].map(store => (
              <li key={store} className="flex min-h-12 items-center gap-2.5 rounded-xl border border-dashed border-foreground/20 px-4 text-muted-foreground">
                <Smartphone className="size-5" aria-hidden />
                <span className="text-sm font-semibold text-foreground/80" lang="en">{store}</span>
                <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-semibold text-brand">{t('landing.install.soonBadge')}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Təlimat kartı */}
      <div style={{ animationDelay: '150ms' }}
        className={cn('rounded-3xl border border-foreground/10 bg-foreground/[0.02] p-5 sm:p-7', visible ? 'animate-rise' : 'motion-safe:opacity-0')}>
        <div role="tablist" aria-label={t('landing.install.platform')} className="grid grid-cols-2 gap-1 rounded-full bg-foreground/[0.05] p-1">
          {(['ios', 'android'] as const).map(p => (
            <button key={p} type="button" role="tab" id={`install-tab-${p}`} aria-selected={platform === p} aria-controls="install-steps"
              onClick={() => setPlatform(p)}
              className={cn('min-h-10 rounded-full text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                platform === p ? 'bg-background text-foreground shadow-sm ring-1 ring-border' : 'text-muted-foreground hover:text-foreground')}>
              {t(`landing.install.${p}`)}
            </button>
          ))}
        </div>

        <ol id="install-steps" role="tabpanel" aria-labelledby={`install-tab-${platform}`} className="mt-6 flex flex-col gap-5">
          {STEPS[platform].map((Icon, i) => (
            <li key={`${platform}-${i}`} className="flex items-start gap-4">
              <span className="relative grid size-11 shrink-0 place-items-center rounded-2xl bg-brand/10 text-brand">
                <Icon className="size-5" aria-hidden />
                <span aria-hidden className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-foreground text-[11px] font-bold text-background">{i + 1}</span>
              </span>
              <div className="pt-0.5">
                <h3 className="font-semibold tracking-tight">{t(`landing.install.${platform}Step${i + 1}`)}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t(`landing.install.${platform}Step${i + 1}Text`, { host: window.location.host })}</p>
              </div>
            </li>
          ))}
        </ol>

        <p className="mt-6 border-t border-foreground/10 pt-4 text-sm leading-relaxed text-muted-foreground">{t('landing.install.result')}</p>
      </div>
    </section>
  )
}

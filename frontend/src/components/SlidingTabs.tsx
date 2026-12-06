import { useState } from 'react'
import { Link } from 'react-router'
import { cn } from '@/lib/utils'

export type SlidingTab = { to: string; label: string }

type Props = {
  tabs: readonly SlidingTab[]
  /** URL-ə görə seçili tab (-1 = heç biri) */
  active: number
  label: string
  className?: string
}

/**
 * Letterboxd kimi kiçik seqment tablar: seçili fon ("pill") tablar arasında yumşaq sürüşür.
 *
 * Pill toxunan kimi yerini dəyişir, yeni səhifənin render olunmasını gözləmir: URL yalnız
 * yeni səhifə hazır olandan sonra dəyişir və səhifə ilk dəfə açılanda bu yubanır — pill o vaxt
 * gecikib sıçrayırdı. `will-change` onu əvvəlcədən GPU qatına qaldırır, animasiya əsas axın
 * məşğul olanda da səlis qalır.
 */
export function SlidingTabs({ tabs, active, label, className }: Props) {
  // Toxunulan tab; URL həmin taba çatanda (və ya başqa yerə gedəndə) öz-özünə köhnəlir
  const [tap, setTap] = useState<{ index: number; from: number } | null>(null)
  const shown = tap && tap.from === active ? tap.index : active

  return (
    <nav aria-label={label} className={className}>
      <div className="relative flex h-8 rounded-[9px] bg-card p-0.5">
        {shown >= 0 && (
          <span aria-hidden
            className="absolute inset-y-0.5 left-0.5 rounded-[7px] bg-accent shadow-sm transition-transform duration-300 ease-[cubic-bezier(.3,.7,.2,1)] will-change-transform motion-reduce:transition-none"
            style={{ width: `calc((100% - 4px) / ${tabs.length})`, transform: `translateX(${shown * 100}%)` }} />
        )}
        {tabs.map((tab, i) => (
          <Link key={tab.to} to={tab.to} aria-current={i === active ? 'page' : undefined}
            onClick={e => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && i !== active) setTap({ index: i, from: active }) }}
            className={cn(
              'relative z-10 flex min-w-0 flex-1 items-center justify-center truncate px-1 text-[13px] font-semibold tracking-tight transition-colors duration-300',
              i === shown ? 'text-foreground' : 'text-muted-foreground active:text-foreground',
            )}>
            {tab.label}
          </Link>
        ))}
      </div>
    </nav>
  )
}

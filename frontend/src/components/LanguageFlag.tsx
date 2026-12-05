import { useId } from 'react'
import type { Language } from '@/i18n'
import { cn } from '@/lib/utils'

/**
 * Dil bayrağı (SVG). Emoji bayraqlar Windows-da görünmür ("AZ" hərfləri çıxır), ona görə öz şəkil.
 * İngilis dili üçün Böyük Britaniya bayrağı. Ölçü className ilə (default 3:2 nisbət).
 */
export function LanguageFlag({ lang, className }: { lang: Language; className?: string }) {
  return (
    <span aria-hidden className={cn('inline-block h-4 w-6 shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/10', className)}>
      {lang === 'az' ? <Az /> : lang === 'ru' ? <Ru /> : <Gb />}
    </span>
  )
}

const svg = { className: 'block size-full', preserveAspectRatio: 'xMidYMid slice', xmlns: 'http://www.w3.org/2000/svg' }

function Az() {
  return (
    <svg viewBox="0 0 1200 600" {...svg}>
      <rect width="1200" height="200" fill="#00B5E2" />
      <rect y="200" width="1200" height="200" fill="#EF3340" />
      <rect y="400" width="1200" height="200" fill="#509E2F" />
      <circle cx="580" cy="300" r="90" fill="#fff" />
      <circle cx="603" cy="300" r="75" fill="#EF3340" />
      <polygon fill="#fff"
        points="680,250 672.3,281.5 644.6,264.6 661.5,292.3 630,300 661.5,307.7 644.6,335.4 672.3,318.5 680,350 687.7,318.5 715.4,335.4 698.5,307.7 730,300 698.5,292.3 715.4,264.6 687.7,281.5" />
    </svg>
  )
}

function Ru() {
  return (
    <svg viewBox="0 0 9 6" {...svg}>
      <rect width="9" height="2" fill="#fff" />
      <rect y="2" width="9" height="2" fill="#0039A6" />
      <rect y="4" width="9" height="2" fill="#D52B1E" />
    </svg>
  )
}

function Gb() {
  // clipPath id-ləri səhifədə unikal olmalıdır — eyni bayraq bir neçə yerdə göstərilir
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 60 30" {...svg}>
      <clipPath id={`${id}s`}><path d="M0,0 v30 h60 v-30 z" /></clipPath>
      <clipPath id={`${id}t`}><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" /></clipPath>
      <g clipPath={`url(#${id}s)`}>
        <path d="M0,0 v30 h60 v-30 z" fill="#012169" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
        <path d="M0,0 L60,30 M60,0 L0,30" clipPath={`url(#${id}t)`} stroke="#C8102E" strokeWidth="4" />
        <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
        <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
      </g>
    </svg>
  )
}

import { AlignLeft, ChevronDown, Heart } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink } from 'react-router'
import type { TitleRefDto } from '@/api/types'
import { useWatched } from '@/api/logs'
import { Poster } from '@/components/Poster'
import { SelectMenu } from '@/components/ui/select-menu'
import { cn } from '@/lib/utils'
import { currentLanguage, currentLocale } from '@/i18n'

/** 3.5 → "★★★½". Yalnız oxunur; ekran oxuyucu üçün rəqəm aria-label-dədir. */
export function Stars({ value, className }: { value: number | null | undefined; className?: string }) {
  const { t } = useTranslation()
  if (value === null || value === undefined) return null
  const full = Math.floor(value)
  const half = value - full >= 0.5
  return (
    <span className={cn('tracking-[-0.05em] whitespace-nowrap', className)}
      role="img" aria-label={t('profile.starsLabel', { value })}>
      {'★'.repeat(full)}{half && '½'}
    </span>
  )
}

/** Bölmə başlığı: kiçik böyük hərflər, altında xətt, sağda istəyə görə keçid/düymə. */
export function SectionHeading({ children, action, className }: { children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('mb-3 flex items-end justify-between gap-3 border-b border-border pb-1.5', className)}>
      <h2 className="text-[13px] tracking-[0.12em] text-muted-foreground uppercase">{children}</h2>
      {action}
    </div>
  )
}

/** Başlığın sağındakı "HAMISI" kimi kiçik keçid. */
export function HeadingLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="text-[11px] tracking-[0.12em] text-muted-foreground uppercase hover:text-foreground">{children}</Link>
  )
}

/** Tab daxilində alt-seçim: "İZLƏDİKLƏRİ  İZLƏYİCİLƏRİ" — aktiv ağ, digərləri brend rəngində. */
export function SubTabs({ items, label }: { items: { to: string; label: string }[]; label: string }) {
  return (
    <nav aria-label={label} className="flex gap-4 text-[13px] tracking-[0.1em] uppercase">
      {items.map(i => (
        <NavLink key={i.to} to={i.to} end className={({ isActive }) => cn(
          '-mb-[7px] border-b pb-1.5 transition-colors',
          isActive ? 'border-foreground text-foreground' : 'border-transparent text-brand hover:text-foreground')}>
          {i.label}
        </NavLink>
      ))}
    </nav>
  )
}

/**
 * Sıx plakat şəbəkəsi (Filmlər, İzləyəcəyəm, Bəyəndikləri): adı üzərinə gələndə görünür,
 * altında boz ulduzlar, bəyənmə ürəyi və rəy işarəsi.
 */
export function PosterGrid({ children, dim }: { children: ReactNode; dim?: boolean }) {
  return (
    <div className={cn('grid grid-cols-4 gap-x-2 gap-y-3 sm:grid-cols-6 lg:grid-cols-8', dim && 'opacity-60')}>
      {children}
    </div>
  )
}

export function PosterTile({ title, rating, liked, hasReview, showMeta = true }: {
  title: TitleRefDto
  rating?: number | null
  liked?: boolean
  hasReview?: boolean
  /** false → altda sətir yoxdur (İzləyəcəyəm) */
  showMeta?: boolean
}) {
  const isWatched = useWatched()
  const label = title.releaseYear ? `${title.name} (${title.releaseYear})` : title.name
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <Link to={`/titles/${title.id}`} title={label} aria-label={label}
        className="group block rounded-[4px] outline-none">
        <Poster path={title.posterPath} name={title.name} year={title.releaseYear} mediaType={title.mediaType} watched={isWatched(title)} className="shadow-md" />
      </Link>
      {showMeta && (
        <span className="flex h-4 items-center gap-1 text-[11px] text-muted-foreground">
          <Stars value={rating} />
          {liked && <Heart className="size-3 fill-current" aria-hidden />}
          {hasReview && <AlignLeft className="size-3" aria-hidden />}
        </span>
      )}
    </div>
  )
}

/** "2026-12-03" → yerli tarix (saat qurşağı sürüşməsin deyə gün ortası kimi oxunur). */
export const diaryDate = (iso: string) => new Date(`${iso}T12:00:00`)

// Brauzerlərin çoxunda az-AZ ay adları yoxdur ("M12" çıxır), ona görə əl ilə
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr']
const MONTHS_SHORT = ['YAN', 'FEV', 'MAR', 'APR', 'MAY', 'İYN', 'İYL', 'AVQ', 'SEN', 'OKT', 'NOY', 'DEK']
const WEEKDAYS = ['bazar', 'bazar ertəsi', 'çərşənbə axşamı', 'çərşənbə', 'cümə axşamı', 'cümə', 'şənbə']

/** "şənbə, 5 dekabr 2026" (az — əl ilə); başqa dillərdə brauzerin Intl-i. */
export function longDate(d: Date) {
  if (currentLanguage() !== 'az')
    return new Intl.DateTimeFormat(currentLocale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d)
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

/** Gündəlikdə ayın ilk sətrindəki kiçik təqvim vərəqi: "NOY / 2026". */
export function CalendarBadge({ iso, small }: { iso: string; small?: boolean }) {
  const d = diaryDate(iso)
  const month = currentLanguage() === 'az'
    ? MONTHS_SHORT[d.getMonth()]
    : new Intl.DateTimeFormat(currentLocale(), { month: 'short' }).format(d).replace('.', '').toLocaleUpperCase(currentLocale())
  return (
    <span className={cn('relative inline-flex flex-col items-center justify-center rounded-[3px] bg-secondary text-secondary-foreground',
      'shadow-[0_3px_0_-1px_var(--border)] before:absolute before:inset-x-2 before:-top-1 before:h-1.5 before:border-x-2 before:border-muted-foreground/50',
      small ? 'h-8 w-10' : 'h-12 w-[4.5rem]')}>
      <span className={cn('leading-none font-medium tracking-wide', small ? 'text-[11px]' : 'text-base')}>{month}</span>
      {!small && <span className="mt-0.5 text-[10px] leading-none text-muted-foreground">{d.getFullYear()}</span>}
    </span>
  )
}

/** Başlıq xəttinin sağındakı yığcam seçim: "Sırala SON ƏLAVƏ OLUNAN ⌄" (çərçivəsiz). */
export function InlineSelect({ label, value, onChange, children }: {
  label: string; value: string; onChange: (value: string) => void; children: ReactNode
}) {
  return (
    <SelectMenu value={value} onChange={onChange} aria-label={label} align="end"
      triggerClassName="inline-flex cursor-pointer items-center gap-1 rounded-sm text-[12px] text-muted-foreground hover:text-foreground"
      trigger={selected => <>
        <span>{label}</span>
        <span className="tracking-[0.08em] text-foreground/80 uppercase group-hover/select:text-foreground">{selected}</span>
        <ChevronDown className="size-3.5 transition-transform group-data-[state=open]/select:rotate-180" aria-hidden />
      </>}>
      {children}
    </SelectMenu>
  )
}

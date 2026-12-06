import { ChevronDown, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { DiscoverFilters, DiscoverSort } from '@/api/titles'
import { genreOptions, isGenreOf } from '@/lib/genres'
import { cn } from '@/lib/utils'

const SORTS: DiscoverSort[] = ['popular', 'rating', 'newest']
const RATINGS = [6, 7, 8]
const RECENT_YEARS = 6
const FIRST_DECADE = 1920

type Props = { value: DiscoverFilters; onChange: (next: DiscoverFilters) => void; currentYear: number }

/** Letterboxd-dakı "Browse by" zolağı: növ, janr, dövr (il və ya onillik), minimum reytinq, sıralama. */
export function BrowseFilters({ value, onChange, currentYear }: Props) {
  const { t } = useTranslation()
  const set = (patch: Partial<DiscoverFilters>) => onChange({ ...value, ...patch })

  const years = Array.from({ length: RECENT_YEARS }, (_, i) => currentYear - i)
  const decades: number[] = []
  for (let d = Math.floor(currentYear / 10) * 10; d >= FIRST_DECADE; d -= 10) decades.push(d)

  const period = value.year ? `y${value.year}` : value.decade ? `d${value.decade}` : ''
  const setPeriod = (v: string) => set({
    year: v.startsWith('y') ? Number(v.slice(1)) : undefined,
    decade: v.startsWith('d') ? Number(v.slice(1)) : undefined,
  })
  const filtered = Boolean(value.genre || value.year || value.decade || value.minRating || value.sort !== 'popular')

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div role="radiogroup" aria-label={t('browse.type')} className="flex rounded-md bg-card p-0.5 ring-1 ring-border">
        {(['movie', 'tv'] as const).map(type => (
          <button key={type} type="button" role="radio" aria-checked={value.type === type}
            // Janr yeni növdə yoxdursa sıfırlanır (məs. filmdəki "Döyüş" serialda "Döyüş və macəra"dır)
            onClick={() => set({ type, genre: value.genre && isGenreOf(type, value.genre) ? value.genre : undefined })}
            className={cn('min-h-9 rounded-[5px] px-3 text-sm transition-colors',
              value.type === type ? 'bg-brand text-brand-foreground' : 'text-muted-foreground hover:text-foreground')}>
            {t(type === 'movie' ? 'browse.movies' : 'browse.tv')}
          </button>
        ))}
      </div>

      <Select label={t('browse.genre')} value={value.genre ?? ''} onChange={v => set({ genre: v ? Number(v) : undefined })}>
        <option value="">{t('browse.anyGenre')}</option>
        {genreOptions(value.type, t).map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
      </Select>

      <Select label={t('browse.period')} value={period} onChange={setPeriod}>
        <option value="">{t('browse.anyPeriod')}</option>
        <optgroup label={t('browse.years')}>
          {years.map(y => <option key={y} value={`y${y}`}>{y}</option>)}
        </optgroup>
        <optgroup label={t('browse.decades')}>
          {decades.map(d => <option key={d} value={`d${d}`}>{t('browse.decade', { value: d })}</option>)}
        </optgroup>
      </Select>

      <Select label={t('browse.rating')} value={value.minRating ?? ''} onChange={v => set({ minRating: v ? Number(v) : undefined })}>
        <option value="">{t('browse.anyRating')}</option>
        {RATINGS.map(r => <option key={r} value={r}>{t('browse.minRating', { value: r })}</option>)}
      </Select>

      <Select label={t('browse.sort')} value={value.sort} onChange={v => set({ sort: v as DiscoverSort })}>
        {SORTS.map(s => <option key={s} value={s}>{t(`browse.sorts.${s}`)}</option>)}
      </Select>

      {filtered && (
        <button type="button" onClick={() => onChange({ type: value.type, sort: 'popular' })}
          className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-sm text-muted-foreground hover:text-foreground">
          <X className="size-4" />{t('browse.reset')}
        </button>
      )}
    </div>
  )
}

/** Yığcam native select: etiket yuxarıda kiçik, dəyər seçilibsə vurğulanır. */
/** stacked: telefonda başlıq üstdə, dəyər altda — dar sütuna (3 filtr yan-yana) sığır. */
export function Select({ label, value, onChange, children, stacked }: {
  label: string; value: string | number; onChange: (value: string) => void; children: ReactNode; stacked?: boolean
}) {
  const active = value !== '' && value !== 'popular' && value !== 'recent'
  return (
    <label className={cn('relative inline-flex min-h-9 items-center rounded-md bg-card ring-1 transition-colors',
      active ? 'ring-brand/60' : 'ring-border hover:ring-foreground/30',
      stacked && 'max-md:flex max-md:min-w-0 max-md:flex-col max-md:items-stretch max-md:py-1.5')}>
      <span className={cn('pointer-events-none pl-3 text-xs tracking-wider text-muted-foreground uppercase',
        stacked && 'max-md:truncate max-md:pl-2.5 max-md:text-[10px] max-md:leading-4')}>{label}</span>
      <select value={value} onChange={e => onChange(e.target.value)} aria-label={label}
        // Açılan siyahının rəngi seçilmiş vəziyyətdən asılı olmasın: hər seçim həmişə kartın rəngində
        className={cn('min-h-9 cursor-pointer appearance-none bg-transparent py-1 pr-8 pl-2 text-sm outline-none',
          '[&_optgroup]:bg-card [&_optgroup]:text-muted-foreground [&_option]:bg-card [&_option]:text-foreground',
          active ? 'text-foreground' : 'text-muted-foreground',
          stacked && 'max-md:min-h-0 max-md:w-full max-md:truncate max-md:py-0 max-md:pr-6 max-md:pl-2.5 max-md:text-[13px] max-md:leading-5')}>
        {children}
      </select>
      <ChevronDown className={cn('pointer-events-none absolute right-2 size-4 text-muted-foreground',
        stacked && 'max-md:right-1.5 max-md:bottom-2 max-md:size-3.5')} aria-hidden />
    </label>
  )
}

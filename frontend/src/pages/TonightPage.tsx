import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from '@/api/problem'
import { exclusionKey, MAX_EXCLUDE, useTonight, type TonightFilters, type TonightRating, type TonightType } from '@/api/tonight'
import type { TonightCandidateDto } from '@/api/types'
import { Select } from '@/components/BrowseFilters'
import { ErrorState } from '@/components/ErrorState'
import { TonightResult } from '@/components/tonight/TonightResult'
import { Wheel } from '@/components/tonight/Wheel'
import { candidateKey, targetRotation } from '@/components/tonight/wheelMath'
import { Button } from '@/components/ui/button'
import { genreOptions } from '@/lib/genres'
import { cn } from '@/lib/utils'

const TYPES: TonightType[] = ['all', 'movie', 'tv', 'anime']
const IMDB_MINS = [6, 7, 8, 9]
const CINELOG_MINS = [3, 3.5, 4, 4.5]
/** Seçimdə "imdb:8" / "cinelog:4" kimi saxlanır — bir siyahıda iki mənbə. */
const ratingValue = (r: TonightRating | null | undefined) => (r ? `${r.source}:${r.min}` : '')
const parseRating = (v: string): TonightRating | null => {
  const [source, min] = v.split(':')
  return source === 'imdb' || source === 'cinelog' ? { source, min: Number(min) } : null
}
const FIRST_DECADE = 1920
const MIN_ITEMS = 2
/** CSS keçidindən (4.4 san) bir az uzun: transitionend itsə də nəticə göstərilsin. */
const SETTLE_FALLBACK_MS = 4700
/** Bu onillikdən 1920-ci illərə qədər (səhifə açıq olarkən onillik dəyişmir). */
const DECADES = Array.from({ length: Math.floor(new Date().getFullYear() / 10) - FIRST_DECADE / 10 + 1 },
  (_, i) => (Math.floor(new Date().getFullYear() / 10) - i) * 10)

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true

/** "Bu gün nə izləyim?" — filtrlər, posterli çarx və nəticə. Qalibi brauzer seçir, "Başqası" yalnız bu səhifənin state-idir. */
export function TonightPage() {
  const { t } = useTranslation()
  const [filters, setFilters] = useState<TonightFilters>({ type: 'all', genre: null, decade: null })
  // "Yeni çarx": bu filtrdə artıq göstərilmiş filmlər — server onları bir daha gətirmir
  const [exclude, setExclude] = useState<string[]>([])
  const tonight = useTonight(filters, exclude)

  const [removed, setRemoved] = useState<string[]>([])
  const [rotation, setRotation] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [pending, setPending] = useState<TonightCandidateDto | null>(null)
  const [pick, setPick] = useState<TonightCandidateDto | null>(null)

  const source = tonight.data?.source ?? 'none'
  const fallback = source === 'matches' || source === 'popular' || source === 'community'
  const visible = useMemo(
    () => (tonight.data?.items ?? []).filter(c => !removed.includes(candidateKey(c))),
    [tonight.data, removed])

  const reset = () => { setRemoved([]); setPick(null); setPending(null); setSpinning(false) }
  const changeFilters = (next: TonightFilters) => { reset(); setExclude([]); setFilters(next) }

  const shown = tonight.data?.items ?? []
  const newWheel = () => {
    if (spinning) return
    reset()
    setExclude(prev => [...new Set([...prev, ...shown.map(exclusionKey).filter(Boolean)])].slice(-MAX_EXCLUDE))
  }
  const startOver = () => { reset(); setExclude([]) }
  // Bütün hovuz göstərilib: istisnalarla server 2 film tapa bilmir
  const exhausted = tonight.isSuccess && exclude.length > 0 && shown.length < MIN_ITEMS

  const spin = (items: TonightCandidateDto[] = visible) => {
    if (spinning || items.length < MIN_ITEMS) return
    const reduced = prefersReducedMotion()
    const index = Math.floor(Math.random() * items.length)
    const next = targetRotation(rotation, index, items.length, (Math.random() - 0.5) * 0.6, reduced ? 0 : 5)
    setRotation(next)
    // Azaldılmış hərəkətdə qlobal CSS keçidləri söndürür — transitionend gəlmir, nəticə dərhal göstərilir
    if (reduced) { setPending(null); setPick(items[index]); return }
    setPick(null)
    setPending(items[index])
    setSpinning(true)
  }

  // Telefonda nəticə çarxın altındadır — görünmürsə ora sürüşdürülür
  const resultRef = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!pick || window.matchMedia?.('(min-width: 768px)').matches) return
    const el = resultRef.current
    if (el && el.getBoundingClientRect().top > window.innerHeight * 0.6)
      el.scrollIntoView?.({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  }, [pick])

  const settle = () => { setSpinning(false); setPick(pending) }

  // Ehtiyat: keçid hadisəsi itərsə (fon tab, brauzer xüsusiyyəti), çarx "Fırlanır…"da ilişib qalmasın
  useEffect(() => {
    if (!spinning) return
    const timer = setTimeout(() => { setSpinning(false); setPick(pending) }, SETTLE_FALLBACK_MS)
    return () => clearTimeout(timer)
  }, [spinning, pending])

  const another = () => {
    if (!pick) return
    const key = candidateKey(pick)
    setRemoved(r => [...r, key])
    setPick(null)
    spin(visible.filter(c => candidateKey(c) !== key))
  }

  const genreType = filters.type === 'tv' || filters.type === 'anime' ? 'tv' : 'movie'

  return (
    <div className="pb-6 md:pb-16">
      <header className="flex flex-col gap-4 pt-1 pb-5 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-6 md:pt-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{t('tonight.title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t(fallback ? 'tonight.subFallback' : 'tonight.subWatchlist')}
          </p>
        </div>
        <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center">
          <div role="radiogroup" aria-label={t('tonight.type')} className="flex rounded-md bg-card p-0.5 ring-1 ring-border">
            {TYPES.map(type => (
              <button key={type} type="button" role="radio" aria-checked={filters.type === type}
                // Janr id-ləri film və serialda fərqlidir — növ dəyişəndə janr sıfırlanır
                onClick={() => filters.type !== type && changeFilters({ ...filters, type, genre: null })}
                className={cn('min-h-10 flex-1 rounded-[5px] px-3 text-sm transition-colors md:min-h-9 md:flex-none',
                  filters.type === type ? 'bg-brand text-brand-foreground' : 'text-muted-foreground hover:text-foreground')}>
                {t(`tonight.types.${type}`)}
              </button>
            ))}
          </div>
          {/* Telefonda filtrlər bir sırada yana sürüşür */}
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] *:shrink-0 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
          <Select label={t('browse.genre')} value={filters.genre ?? ''}
            onChange={v => changeFilters({ ...filters, genre: v ? Number(v) : null })}>
            <option value="">{t('browse.anyGenre')}</option>
            {genreOptions(genreType, t).map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
          </Select>
          <Select label={t('browse.period')} value={filters.decade ?? ''}
            onChange={v => changeFilters({ ...filters, decade: v ? Number(v) : null })}>
            <option value="">{t('tonight.anyDecade')}</option>
            {DECADES.map(d => <option key={d} value={d}>{t('browse.decade', { value: d })}</option>)}
          </Select>
          <Select label={t('tonight.rating')} value={ratingValue(filters.rating)}
            onChange={v => changeFilters({ ...filters, rating: parseRating(v) })}>
            <option value="">{t('tonight.anyRating')}</option>
            <optgroup label={t('tonight.ratingImdbGroup')}>
              {IMDB_MINS.map(m => <option key={m} value={`imdb:${m}`}>{t('tonight.ratingImdb', { value: m })}</option>)}
            </optgroup>
            <optgroup label={t('tonight.ratingCinelogGroup')}>
              {CINELOG_MINS.map(m => <option key={m} value={`cinelog:${m}`}>{t('tonight.ratingCinelog', { value: m })}</option>)}
            </optgroup>
          </Select>
          </div>
        </div>
      </header>

      {tonight.isError ? <ErrorState message={errorMessage(tonight.error, t)} /> : (
        <div className="grid items-center gap-8 md:grid-cols-[minmax(0,480px)_minmax(0,1fr)] md:gap-12">
          <Wheel items={visible} rotation={rotation} spinning={spinning} reducedMotion={prefersReducedMotion()}
            onSpin={() => spin()} onSettled={settle} />

          <section ref={resultRef} aria-live="polite" className="scroll-mt-20 md:min-h-[320px]">
            {spinning ? (
              <Idle title={t('tonight.spinning')} hint={t('tonight.spinningHint')} />
            ) : pick ? (
              <TonightResult key={candidateKey(pick)} pick={pick} onAnother={another} />
            ) : exhausted ? (
              <Idle title={t('tonight.exhaustedTitle')} hint={t('tonight.exhaustedHint')}>
                <Button variant="outline" className="mt-4" onClick={startOver}>{t('tonight.startOver')}</Button>
              </Idle>
            ) : tonight.isSuccess && visible.length === 0 && removed.length > 0 ? (
              <Idle title={t('tonight.allRemovedTitle')} hint={t('tonight.allRemovedHint')}>
                <Button className="mt-4" onClick={newWheel}>{t('tonight.newWheel')}</Button>
              </Idle>
            ) : tonight.isSuccess && visible.length < MIN_ITEMS ? (
              <Idle title={t(visible.length === 0 ? 'tonight.noneTitle' : 'tonight.oneTitle')} hint={t('tonight.emptyHint')}>
                {visible.length === 1 && (
                  <Button variant="outline" className="mt-4" onClick={() => setPick(visible[0])}>
                    {t('tonight.openOne', { name: visible[0].name })}
                  </Button>
                )}
              </Idle>
            ) : tonight.isSuccess ? (
              <Idle title={t('tonight.count', { count: visible.length })} hint={t('tonight.countHint')} />
            ) : null}

            {/* Çarxdakı filmlərin heç biri xoşa gəlmirsə: əvvəlkilər olmadan təzə dəst */}
            {tonight.isSuccess && !spinning && !exhausted && shown.length >= MIN_ITEMS && visible.length > 0 && (
              <div className="mt-6">
                <Button variant="outline" onClick={newWheel}>{t('tonight.newWheel')}</Button>
                <p className="mt-2 text-xs text-muted-foreground">{t('tonight.newWheelHint')}</p>
              </div>
            )}

            {removed.length > 0 && !spinning && (
              <div className="mt-5 flex flex-wrap items-center gap-1.5 border-t border-border pt-4 text-sm text-muted-foreground">
                <span>
                  {t('tonight.removed')}{' '}
                  {(tonight.data?.items ?? []).filter(c => removed.includes(candidateKey(c))).map(c => c.name).join(', ')}
                </span>
                <button type="button" onClick={() => { setRemoved([]); setPick(null) }}
                  className="underline underline-offset-4 hover:text-foreground">
                  {t('tonight.restore')}
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

function Idle({ title, hint, children }: { title: string; hint: string; children?: React.ReactNode }) {
  return (
    <div className="text-muted-foreground">
      <div className="mb-1.5 text-xl font-semibold tracking-tight text-foreground">{title}</div>
      <p className="text-sm">{hint}</p>
      {children}
    </div>
  )
}

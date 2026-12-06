import { Star, X } from 'lucide-react'
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

type Props = {
  value: number | null
  onChange: (value: number | null) => void
  disabled?: boolean
  size?: 'sm' | 'md' | 'lg'
  label?: string
}

const STARS = [1, 2, 3, 4, 5]
const STEP = 0.5
const SIZES = { sm: 'size-5', md: 'size-7', lg: 'size-9' }
const XSIZES = { sm: 'size-3.5', md: 'size-4', lg: 'size-5' }

/**
 * 0.5 addımlı ulduz reytinqi. Ulduzun sol yarısı = x.5, sağ yarısı = x.
 * Hover ulduzları kursora qədər doldurur; soldakı X reytinqi silir.
 * Eyni dəyərə təkrar klik reytinqi silir. Klaviatura: ←/→ ±0.5, Home = sil, End = 5.
 * Telefonda (Letterboxd kimi): barmağı ulduzların üstündə sola/sağa sürüşdür — ulduzlar dolur/boşalır,
 * buraxanda həmin dəyər seçilir. Sadə toxunuş isə klik kimi işləyir.
 */
export function StarRating({ value, onChange, disabled, size = 'md', label }: Props) {
  const { t } = useTranslation()
  const current = value ?? 0
  const [hover, setHover] = useState<number | null>(null)

  const select = (next: number) => {
    // Toxunuşu pointer hadisələri artıq emal edib — ardınca gələn klik ikinci dəfə seçməsin
    if (Date.now() - touchAt.current < 600) return
    onChange(next === value ? null : next)
  }

  // Barmaqla sürüşdürmə
  const starsRef = useRef<HTMLDivElement>(null)
  const swipe = useRef<{ id: number; x: number; moved: boolean } | null>(null)
  const touchAt = useRef(0)
  const valueAt = (x: number) => {
    const rect = starsRef.current!.getBoundingClientRect()
    const v = Math.ceil(((x - rect.left) / rect.width) * 5 / STEP) * STEP
    return Math.min(5, Math.max(STEP, v))
  }
  const onPointerDown = (e: PointerEvent) => {
    if (disabled || e.pointerType === 'mouse') return
    swipe.current = { id: e.pointerId, x: e.clientX, moved: false }
    setHover(valueAt(e.clientX))
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* barmaq artıq qalxıb */ }
  }
  const onPointerMove = (e: PointerEvent) => {
    const s = swipe.current
    if (!s || s.id !== e.pointerId) return
    if (Math.abs(e.clientX - s.x) > 4) s.moved = true
    setHover(valueAt(e.clientX))
  }
  const onPointerUp = (e: PointerEvent) => {
    const s = swipe.current
    if (!s || s.id !== e.pointerId) return
    swipe.current = null
    setHover(null)
    const next = valueAt(e.clientX)
    touchAt.current = Date.now()
    // Sürüşdürmə həmişə dəyəri qoyur; sadə toxunuş eyni dəyərə basılıbsa silir (klik kimi)
    onChange(s.moved ? next : next === value ? null : next)
  }
  const onPointerCancel = () => { swipe.current = null; setHover(null) }

  const onKeyDown = (e: KeyboardEvent) => {
    const keys: Record<string, number | null> = {
      ArrowRight: Math.min(5, current + STEP),
      ArrowUp: Math.min(5, current + STEP),
      ArrowLeft: current - STEP,
      ArrowDown: current - STEP,
      Home: null,
      End: 5,
    }
    if (!(e.key in keys)) return
    e.preventDefault()
    const next = keys[e.key]
    onChange(next !== null && next < STEP ? null : next)
  }

  // Hover zamanı ulduzlar kursora qədər dolur (Letterboxd kimi); kursor çıxanda real dəyərə qayıdır.
  const shown = !disabled && hover !== null ? hover : current
  const canClear = value !== null && !disabled

  return (
    <div className="inline-flex items-center gap-1">
      {/* X — reytinqi tam silir. Reytinq yoxdursa yer saxlanılır ki, ulduzlar sürüşməsin. */}
      <button type="button" onClick={() => onChange(null)} disabled={!canClear}
        aria-label={t('log.clearRating')} aria-hidden={!canClear || undefined} tabIndex={canClear ? 0 : -1}
        className={cn('rounded-sm p-0.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          !canClear && 'invisible')}>
        <X className={XSIZES[size]} />
      </button>
      <div role="slider" tabIndex={disabled ? -1 : 0} aria-label={label ?? t('log.rating')}
        aria-valuemin={0} aria-valuemax={5} aria-valuenow={current}
        aria-valuetext={value === null ? t('log.noRating') : t('log.star', { value })}
        aria-disabled={disabled || undefined} onKeyDown={disabled ? undefined : onKeyDown}
        onMouseLeave={() => setHover(null)}
        ref={starsRef} data-vaul-no-drag
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerCancel}
        className="inline-flex touch-pan-y rounded-md outline-none select-none focus-visible:ring-2 focus-visible:ring-ring">
        {STARS.map(star => {
          const fill = shown >= star ? 100 : shown >= star - STEP ? 50 : 0
          return (
            <span key={star} className="relative p-0.5">
              <Star className={cn(SIZES[size], 'text-muted-foreground/40')} />
              <span className="absolute inset-0.5 overflow-hidden" style={{ width: `${fill}%` }} aria-hidden>
                <Star className={cn(SIZES[size], 'fill-brand text-brand')} />
              </span>
              {/* İki görünməz yarım: sol = star - 0.5, sağ = star */}
              {[star - STEP, star].map((half, i) => (
                <button key={half} type="button" tabIndex={-1} disabled={disabled}
                  aria-label={t('log.star', { value: half })} onClick={() => select(half)}
                  onMouseEnter={() => { if (Date.now() - touchAt.current > 600) setHover(half) }}
                  className={cn('absolute inset-y-0 w-1/2 cursor-pointer disabled:cursor-default', i === 0 ? 'left-0' : 'right-0')} />
              ))}
            </span>
          )
        })}
      </div>
    </div>
  )
}

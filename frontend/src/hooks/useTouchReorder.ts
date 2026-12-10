import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

type Options = {
  /** Barmağı buraxanda: `from` yerindəki element `to` yerinə keçir. */
  onMove: (from: number, to: number) => void
  disabled?: boolean
  /** Elementlər bu qrup adı ilə işarələnir ki, başqa siyahıya "düşməsin". */
  group: string
}

export type ReorderSlot = { 'data-reorder-group': string; 'data-reorder-index': number }
/** Qaldırılmış elementin barmaqla birgə hərəkəti üçün: barmağın yeri və elementdə tutulduğu nöqtə. */
export type ReorderDrag = { x: number; y: number; offsetX: number; offsetY: number; width: number; height: number }
export type ReorderBind = {
  onPointerDown: (e: ReactPointerEvent) => void
  onContextMenu: (e: { preventDefault: () => void }) => void
}

const LONG_PRESS_MS = 280
const SLOP_PX = 8

/**
 * Telefonda sürüklə-burax (HTML5 drag mobil brauzerlərdə işləmir).
 * Siçan üçün heç nə etmir — orada köhnə draggable işləyir.
 *  - `slot(i)` — buraxıla biləcək yer (data atributları);
 *  - `bind(i)` — element barmaqla basılıb saxlananda (long-press) qalxır, sonra sürüşdürülür;
 *  - `bind(i, { handle: true })` — tutacaq: dərhal qalxır (onun özünə `touch-none` verin).
 * Sürükləmə gedərkən səhifə sürüşmür, buraxanda gələn "click" udulur.
 */
export function useTouchReorder({ onMove, disabled, group }: Options) {
  const [from, setFrom] = useState<number | null>(null)
  const [over, setOver] = useState<number | null>(null)
  const [drag, setDrag] = useState<ReorderDrag | null>(null)
  const state = useRef<{ from: number; over: number } | null>(null)
  const cleanup = useRef<(() => void) | null>(null)
  const onMoveRef = useRef(onMove)
  onMoveRef.current = onMove

  useEffect(() => () => cleanup.current?.(), [])

  const begin = (e: ReactPointerEvent, index: number, handle: boolean) => {
    if (disabled || e.pointerType === 'mouse' || e.button !== 0) return
    cleanup.current?.()
    const startX = e.clientX, startY = e.clientY
    const rect = (e.currentTarget as Element).getBoundingClientRect()
    let lifted = false
    let timer: number | undefined

    const lift = () => {
      lifted = true
      state.current = { from: index, over: index }
      setFrom(index); setOver(index)
      setDrag({ x: startX, y: startY, offsetX: startX - rect.left, offsetY: startY - rect.top, width: rect.width, height: rect.height })
      navigator.vibrate?.(10)
    }

    const targetAt = (x: number, y: number) => {
      const el = document.elementFromPoint(x, y)?.closest<HTMLElement>(`[data-reorder-group="${group}"]`)
      const i = el?.dataset.reorderIndex
      return i === undefined ? null : Number(i)
    }

    const onPointerMove = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return
      if (!lifted) {
        // Basıb saxlamadan əvvəl barmaq yerindən oynadısa — bu sürüşdürmədir (scroll), sürükləmə yox
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > SLOP_PX) finish(false)
        return
      }
      setDrag(d => d && { ...d, x: ev.clientX, y: ev.clientY })
      const i = targetAt(ev.clientX, ev.clientY)
      if (i !== null && state.current && state.current.over !== i) {
        state.current.over = i
        setOver(i)
      }
    }
    // Qalxandan sonra səhifənin sürüşməsinin qarşısını alırıq
    const onTouchMove = (ev: TouchEvent) => { if (lifted && ev.cancelable) ev.preventDefault() }
    const swallowClick = (ev: MouseEvent) => { ev.stopPropagation(); ev.preventDefault() }

    const finish = (commit: boolean) => {
      window.clearTimeout(timer)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
      window.removeEventListener('touchmove', onTouchMove)
      cleanup.current = null
      const s = state.current
      state.current = null
      if (!lifted) return
      setFrom(null); setOver(null); setDrag(null)
      if (commit && s && s.from !== s.over) onMoveRef.current(s.from, s.over)
      // Buraxandan sonra gələn klik plakatı "açmasın"
      window.addEventListener('click', swallowClick, { capture: true, once: true })
      window.setTimeout(() => window.removeEventListener('click', swallowClick, { capture: true }), 400)
    }
    const onUp = (ev: PointerEvent) => { if (ev.pointerId === e.pointerId) finish(true) }
    const onCancel = (ev: PointerEvent) => { if (ev.pointerId === e.pointerId) finish(false) }

    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    cleanup.current = () => finish(false)

    if (handle) {
      (e.currentTarget as Element).releasePointerCapture?.(e.pointerId)
      lift()
    } else timer = window.setTimeout(lift, LONG_PRESS_MS)
  }

  const slot = (index: number): ReorderSlot => ({ 'data-reorder-group': group, 'data-reorder-index': index })
  const bind = (index: number, opts?: { handle?: boolean }): ReorderBind => ({
    onPointerDown: e => begin(e, index, !!opts?.handle),
    // Uzun basma telefonda kontekst menyusunu / şəkli saxla pəncərəsini açmasın
    onContextMenu: e => { if (state.current || cleanup.current) e.preventDefault() },
  })

  return { from, over, drag, slot, bind }
}

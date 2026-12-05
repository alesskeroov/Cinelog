import { useCallback, useLayoutEffect, useRef, useState } from 'react'

/** Aşağıya bu qədər yaxındırsa, "aşağıdadır" sayılır. */
const BOTTOM_SLACK_PX = 80

/**
 * Söhbətin sürüşdürülməsi:
 * - ilk açılışda və öz mesajımda → aşağı;
 * - qarşı tərəfin mesajı gələndə yalnız istifadəçi artıq aşağıdadırsa aşağı, yoxsa "↓ Yeni mesaj" düyməsi;
 * - yuxarıya köhnə mesajlar əlavə olunanda ekrandakı yer saxlanılır (sıçramır).
 */
export function useChatScroll(firstId?: string, lastId?: string, lastIsMine?: boolean) {
  const ref = useRef<HTMLDivElement | null>(null)
  const atBottom = useRef(true)
  const prev = useRef<{ firstId?: string; lastId?: string; height: number }>({ height: 0 })
  const [hasNew, setHasNew] = useState(false)

  const scrollToBottom = useCallback(() => {
    const el = ref.current
    if (el) el.scrollTop = el.scrollHeight
    atBottom.current = true
    setHasNew(false)
  }, [])

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const p = prev.current
    if (p.firstId && firstId !== p.firstId && lastId === p.lastId) {
      el.scrollTop += el.scrollHeight - p.height             // köhnələr yuxarıya əlavə olundu
    } else if (lastId && lastId !== p.lastId) {
      if (!p.lastId || lastIsMine || atBottom.current) scrollToBottom()
      else setHasNew(true)
    }
    prev.current = { firstId, lastId, height: el.scrollHeight }
  }, [firstId, lastId, lastIsMine, scrollToBottom])

  const onScroll = useCallback(() => {
    const el = ref.current
    if (!el) return
    atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < BOTTOM_SLACK_PX
    if (atBottom.current) setHasNew(false)
  }, [])

  return { ref, onScroll, hasNew, scrollToBottom }
}

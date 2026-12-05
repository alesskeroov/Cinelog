import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useChatScroll } from './useChatScroll'

type Props = { firstId?: string; lastId?: string; lastIsMine?: boolean }

/** jsdom-da layout yoxdur: ölçüləri əl ilə veririk. */
function fakeScroller(scrollHeight: number, clientHeight = 500) {
  const el = document.createElement('div')
  let top = 0
  Object.defineProperty(el, 'scrollHeight', { configurable: true, get: () => scrollHeight })
  Object.defineProperty(el, 'clientHeight', { configurable: true, get: () => clientHeight })
  Object.defineProperty(el, 'scrollTop', { configurable: true, get: () => top, set: v => { top = v } })
  return { el, setHeight: (h: number) => { scrollHeight = h } }
}

describe('useChatScroll', () => {
  it('shows_new_message_button_when_scrolled_up', () => {
    const { el } = fakeScroller(2000)
    const { result, rerender } = renderHook((p: Props) => useChatScroll(p.firstId, p.lastId, p.lastIsMine), { initialProps: {} })
    result.current.ref.current = el

    rerender({ firstId: 'm1', lastId: 'm5', lastIsMine: false })   // ilk yükləmə → aşağı
    expect(el.scrollTop).toBe(2000)

    el.scrollTop = 100                                              // istifadəçi yuxarı sürüşdü
    act(() => result.current.onScroll())
    rerender({ firstId: 'm1', lastId: 'm6', lastIsMine: false })   // yeni mesaj gəldi

    expect(el.scrollTop).toBe(100)                                  // ekran sıçramadı
    expect(result.current.hasNew).toBe(true)

    act(() => result.current.scrollToBottom())
    expect(result.current.hasNew).toBe(false)
  })

  it('my own message always scrolls down', () => {
    const { el } = fakeScroller(2000)
    const { result, rerender } = renderHook((p: Props) => useChatScroll(p.firstId, p.lastId, p.lastIsMine), { initialProps: {} })
    result.current.ref.current = el
    rerender({ firstId: 'm1', lastId: 'm5' })
    el.scrollTop = 100
    act(() => result.current.onScroll())

    rerender({ firstId: 'm1', lastId: 'm6', lastIsMine: true })
    expect(el.scrollTop).toBe(2000)
    expect(result.current.hasNew).toBe(false)
  })

  it('keeps position when older messages are prepended', () => {
    const { el, setHeight } = fakeScroller(2000)
    const { result, rerender } = renderHook((p: Props) => useChatScroll(p.firstId, p.lastId, p.lastIsMine), { initialProps: {} })
    result.current.ref.current = el
    rerender({ firstId: 'm50', lastId: 'm99' })
    el.scrollTop = 0
    act(() => result.current.onScroll())

    setHeight(3500)                                                 // yuxarıya 1500px köhnə mesaj əlavə olundu
    rerender({ firstId: 'm0', lastId: 'm99' })
    expect(el.scrollTop).toBe(1500)
  })
})

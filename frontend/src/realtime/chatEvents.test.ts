import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createTypingThrottle, resetChatEvents, setOnline, setTyping, useIsOnline, useIsTyping } from './chatEvents'

describe('chatEvents', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => { resetChatEvents(); vi.useRealTimers() })

  it('typing clears after 5s', () => {
    const { result } = renderHook(() => useIsTyping('c1'))
    act(() => setTyping('c1'))
    expect(result.current).toBe(true)
    act(() => vi.advanceTimersByTime(4900))
    expect(result.current).toBe(true)
    act(() => vi.advanceTimersByTime(200))
    expect(result.current).toBe(false)
  })

  it('online event overrides server value', () => {
    const { result } = renderHook(() => useIsOnline('nigar', true))
    expect(result.current).toBe(true)
    act(() => setOnline('nigar', false))
    expect(result.current).toBe(false)
  })

  it('notifyTyping throttles to once per 3s', () => {
    let now = 0
    const send = vi.fn()
    const notify = createTypingThrottle(send, () => now)

    notify('c1'); notify('c1')
    now = 2900; notify('c1')
    expect(send).toHaveBeenCalledTimes(1)
    notify('c2')                       // başqa söhbət ayrıca sayılır
    now = 3000; notify('c1')
    expect(send.mock.calls).toEqual([['c1'], ['c2'], ['c1']])
  })
})

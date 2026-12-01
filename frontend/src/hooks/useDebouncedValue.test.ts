import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useDebouncedValue } from './useDebouncedValue'

describe('useDebouncedValue', () => {
  afterEach(() => vi.useRealTimers())

  it('updates only after the delay', () => {
    vi.useFakeTimers()
    const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value, 400), { initialProps: { value: 'n' } })

    rerender({ value: 'nar' })
    act(() => { vi.advanceTimersByTime(399) })
    expect(result.current).toBe('n')

    act(() => { vi.advanceTimersByTime(1) })
    expect(result.current).toBe('nar')
  })
})

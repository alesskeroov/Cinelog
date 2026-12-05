import { act, render, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HeroChat } from './HeroChat'

describe('HeroChat', () => {
  afterEach(() => vi.useRealTimers())

  it('is decorative and its messages are visible without animation', () => {
    const { container } = render(<HeroChat />)
    const root = container.firstElementChild as HTMLElement
    expect(root).toHaveAttribute('aria-hidden', 'true')
    expect(within(root).getByText('Bunu izləmisən? 🙌')).toBeInTheDocument()
    const animated = root.querySelectorAll('.animate-chat-in')
    expect(animated.length).toBe(4)
    animated.forEach(el => expect(el.className).not.toMatch(/\bopacity-0\b/))
  })

  it('shows typing dots only briefly and hides them when motion is reduced', () => {
    const { container } = render(<HeroChat />)
    const typing = container.querySelector('.animate-chat-typing')!
    expect(typing.className).toMatch(/motion-reduce:hidden/)
  })

  it('replays the conversation from the start every cycle instead of overlapping loops', () => {
    vi.useFakeTimers()
    const { container } = render(<HeroChat />)
    const first = container.querySelector('[data-chat-cycle]')!
    expect(first.getAttribute('data-chat-cycle')).toBe('0')
    act(() => { vi.advanceTimersByTime(14000) })
    expect(container.querySelector('[data-chat-cycle]')!.getAttribute('data-chat-cycle')).toBe('1')
  })
})

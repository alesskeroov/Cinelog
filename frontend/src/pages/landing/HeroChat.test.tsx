import { render, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { HeroChat } from './HeroChat'

describe('HeroChat', () => {
  it('is decorative and its messages are visible without animation', () => {
    const { container } = render(<HeroChat />)
    const root = container.firstElementChild as HTMLElement
    expect(root).toHaveAttribute('aria-hidden', 'true')
    expect(within(root).getByText('Bunu izləmisən? 🙌')).toBeInTheDocument()
    const animated = root.querySelectorAll('.animate-chat-pop')
    expect(animated.length).toBeGreaterThan(0)
    animated.forEach(el => expect(el.className).not.toMatch(/\bopacity-0\b/))
  })
})

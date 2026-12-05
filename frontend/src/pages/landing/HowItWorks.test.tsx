import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HowItWorks } from './HowItWorks'

describe('HowItWorks', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('keeps cards hidden (motion-safe only) until the section scrolls into view, so they do not blink', () => {
    vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} })
    render(<HowItWorks />)
    const card = screen.getByText('Filmləri qiymətləndir').closest('li')!
    expect(card.className).toMatch(/motion-safe:opacity-0/)
  })
})

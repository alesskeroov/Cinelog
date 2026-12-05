import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CinemaPanel } from './CinemaPanel'

describe('CinemaPanel', () => {
  it('stays a dark panel in both themes (fixed dark colours, not theme tokens)', () => {
    const { container } = render(<CinemaPanel />)
    const root = container.firstElementChild as HTMLElement
    expect(root.className).toMatch(/bg-\[#14181c\]/)
    expect(root.className).not.toMatch(/\bbg-card\b/)
    expect(root.innerHTML).not.toMatch(/from-background/)
  })
})

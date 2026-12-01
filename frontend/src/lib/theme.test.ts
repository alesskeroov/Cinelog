import { describe, expect, it } from 'vitest'
import { applyTheme, getInitialTheme } from './theme'

describe('theme', () => {
  it('defaults to dark', () => {
    expect(getInitialTheme()).toBe('dark')
  })
  it('restores saved light theme', () => {
    localStorage.setItem('cinelog-theme', 'light')
    expect(getInitialTheme()).toBe('light')
  })
  it('ignores garbage values', () => {
    localStorage.setItem('cinelog-theme', 'purple')
    expect(getInitialTheme()).toBe('dark')
  })
  it('applies and saves theme', () => {
    applyTheme('dark')
    expect(document.documentElement).toHaveClass('dark')
    applyTheme('light')
    expect(document.documentElement).not.toHaveClass('dark')
    expect(localStorage.getItem('cinelog-theme')).toBe('light')
  })
})

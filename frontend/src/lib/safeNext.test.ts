import { describe, expect, it } from 'vitest'
import { safeNext } from './safeNext'

describe('safeNext', () => {
  it('keeps internal paths', () => {
    expect(safeNext('/titles/1?x=2')).toBe('/titles/1?x=2')
  })
  it.each([null, '', '//evil.com', '/\\evil.com', 'https://evil.com', 'javascript:alert(1)', 'titles'])(
    'rejects %s', value => {
      expect(safeNext(value)).toBe('/')
    })
  it('uses custom fallback', () => {
    expect(safeNext(null, '/onboarding')).toBe('/onboarding')
  })
})

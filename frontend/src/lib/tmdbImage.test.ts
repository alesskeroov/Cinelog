import { describe, expect, it } from 'vitest'
import { backdropUrl, posterUrl } from './tmdbImage'

describe('tmdb image urls', () => {
  it('builds poster url with w342', () => {
    expect(posterUrl('/a.jpg')).toBe('https://image.tmdb.org/t/p/w342/a.jpg')
  })
  it('builds backdrop url with w1280', () => {
    expect(backdropUrl('/b.jpg')).toBe('https://image.tmdb.org/t/p/w1280/b.jpg')
  })
  it('returns null for missing paths', () => {
    expect(posterUrl(null)).toBeNull()
    expect(posterUrl(undefined)).toBeNull()
    expect(posterUrl('')).toBeNull()
    expect(backdropUrl(null)).toBeNull()
  })
})

import { describe, expect, it } from 'vitest'
import { toRouteMediaType } from './mediaType'

describe('toRouteMediaType', () => {
  it('maps API names to import route segments', () => {
    expect(toRouteMediaType('Movie')).toBe('movie')
    expect(toRouteMediaType('TvShow')).toBe('tv')
  })
})

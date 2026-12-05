import { describe, expect, it } from 'vitest'
import { indexAtPointer, targetRotation } from './wheelMath'

const JITTERS = [-0.3, 0, 0.3]

describe('wheelMath', () => {
  it('lands on requested index', () => {
    for (let n = 2; n <= 12; n++)
      for (let i = 0; i < n; i++)
        for (const j of JITTERS)
          expect(indexAtPointer(targetRotation(0, i, n, j), n)).toBe(i)
  })

  it('keeps landing correctly after many spins', () => {
    for (let n = 2; n <= 12; n++)
      for (let i = 0; i < n; i++)
        for (const j of JITTERS)
          expect(indexAtPointer(targetRotation(12345.6, i, n, j), n)).toBe(i)
  })

  it('always spins forward at least five turns', () => {
    for (const current of [0, 90, 359.9, 12345.6])
      for (let i = 0; i < 7; i++)
        expect(targetRotation(current, i, 7, 0) - current).toBeGreaterThanOrEqual(5 * 360)
  })

  it('reduced motion spins less than one turn', () => {
    const r = targetRotation(100, 3, 8, 0, 0)
    expect(r - 100).toBeGreaterThanOrEqual(0)
    expect(r - 100).toBeLessThan(360)
    expect(indexAtPointer(r, 8)).toBe(3)
  })
})

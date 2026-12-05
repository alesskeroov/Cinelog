import { describe, expect, it } from 'vitest'
import { dayLabel, sameDay } from './dayLabel'

// 22 noyabr 2026 bazar günüdür
const now = new Date(2026, 10, 22, 15, 0)
const at = (d: number, h = 12) => new Date(2026, 10, d, h, 0).toISOString()

describe('dayLabel', () => {
  it('today and yesterday', () => {
    expect(dayLabel(at(22, 1), now)).toBe('Bu gün')
    expect(dayLabel(at(21, 23), now)).toBe('Dünən')
  })

  it('weekday within a week', () => {
    expect(dayLabel(at(19), now)).toBe('Cümə axşamı')
  })

  it('date after a week', () => {
    expect(dayLabel(at(12), now)).toBe('12 noyabr')
    expect(dayLabel(new Date(2025, 10, 12, 12).toISOString(), now)).toBe('12 noyabr 2025')
  })

  it('sameDay uses local calendar days', () => {
    expect(sameDay(at(21, 23), at(21, 1))).toBe(true)
    expect(sameDay(at(21, 23), at(22, 0))).toBe(false)
  })
})

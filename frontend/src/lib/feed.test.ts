import { describe, expect, it } from 'vitest'
import type { FeedItemDto } from '@/api/types'
import { titleRef } from '@/test/fixtures/profile'
import { mergeFeedItems, relativeTime } from './feed'

const item = (logId: string, userName: string, titleNo: number, createdAt: string, extra: Partial<FeedItemDto> = {}): FeedItemDto => ({
  logId, user: { userName, displayName: userName, avatarUrl: null }, title: titleRef(titleNo, `T${titleNo}`),
  rating: null, review: null, containsSpoilers: false, isRewatch: false, createdAt, likeCount: 0, likedByMe: false, ...extra,
})

describe('mergeFeedItems', () => {
  it('merges same user + title close in time, keeping the richer entry', () => {
    const merged = mergeFeedItems([
      item('a', 'nigar', 1, '2026-12-02T18:02:30Z'),
      item('b', 'nigar', 1, '2026-12-02T18:02:00Z', { rating: 4.5 }),
    ])
    expect(merged).toHaveLength(1)
    expect(merged[0].rating).toBe(4.5)
    expect(merged[0].createdAt).toBe('2026-12-02T18:02:30Z')
  })

  it('keeps different users, titles and far-apart entries', () => {
    const merged = mergeFeedItems([
      item('a', 'nigar', 1, '2026-12-02T18:00:00Z'),
      item('b', 'leyla', 1, '2026-12-02T17:00:00Z'),
      item('c', 'nigar', 2, '2026-12-02T16:00:00Z'),
      item('d', 'nigar', 1, '2026-11-20T10:00:00Z'),
    ])
    expect(merged.map(m => m.logId)).toEqual(['a', 'b', 'c', 'd'])
  })
})

describe('relativeTime', () => {
  const now = new Date('2026-12-02T20:00:00Z')
  it('formats recent times', () => {
    expect(relativeTime('2026-12-02T19:59:40Z', now)).toBe('indi')
    expect(relativeTime('2026-12-02T19:55:00Z', now)).toBe('5 dəq əvvəl')
    expect(relativeTime('2026-12-02T18:00:00Z', now)).toBe('2 saat əvvəl')
    expect(relativeTime('2026-12-01T18:00:00Z', now)).toBe('dünən')
    expect(relativeTime('2026-11-29T18:00:00Z', now)).toBe('3 gün əvvəl')
  })
})

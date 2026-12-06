import type { ProfileDto, RatedTitleDto, TitleRefDto } from '@/api/types'

export const titleRef = (i: number, name = `Film ${i}`): TitleRefDto =>
  ({ id: `t${i}`, tmdbId: i, mediaType: 'Movie', name, posterPath: null, releaseYear: 2000 + i })

export const profile = (overrides: Partial<ProfileDto> = {}): ProfileDto => ({
  userName: 'nigar', displayName: 'Nigar', bio: null, avatarUrl: null, ratedCount: 12, followers: 3, following: 4,
  favorites: [], isMe: false, isDiscoverable: null, isFollowing: false, match: null, link: null, thisYearCount: 0, listCount: 0, ...overrides,
})

export const rated = (i: number, rating = 4): RatedTitleDto =>
  ({ title: titleRef(i), rating, review: null, containsSpoilers: false, loggedAt: '2026-12-01T10:00:00Z', liked: false })

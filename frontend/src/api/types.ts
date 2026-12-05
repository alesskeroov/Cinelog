import type { components } from './schema'

// Backend OpenAPI sxemindən avtomatik yaradılan tiplərin qısa adları
type S = components['schemas']
export type AuthResponse = S['AuthResponse']
export type UserDto = S['UserDto']
export type LoginRequest = S['LoginRequest']
export type RegisterRequest = S['RegisterRequest']
export type TitleDto = S['TitleDto']
export type TitleSummaryDto = S['TitleSummaryDto']
export type LogDto = S['LogDto']
export type MyLogDto = S['MyLogDto']
export type CreateLogRequest = S['CreateLogRequest']
export type UpdateLogRequest = S['UpdateLogRequest']
export type TitleRefDto = S['TitleRefDto']
export type UserSummaryDto = S['UserSummaryDto']
export type ProfileDto = S['ProfileDto']
export type ProfileMatchDto = S['ProfileMatchDto']
export type RatedTitleDto = S['RatedTitleDto']
export type MatchDto = S['MatchDto']
export type ReviewDto = S['ReviewDto']
export type MatchPage = S['PagedResultOfMatchDto']
export type ReviewPage = S['PagedResultOfReviewDto']
export type RatedTitlePage = S['PagedResultOfRatedTitleDto']
export type ConversationDto = S['ConversationDto']
export type MessageDto = S['MessageDto']
export type MessageTitleDto = S['MessageTitleDto']
export type ConversationMatchDto = S['ConversationMatchDto']
export type CountsDto = S['CountsDto']
export type NotificationDto = S['NotificationDto']
export type NotificationPage = S['PagedResultOfNotificationDto']
export type UserSearchResultDto = S['UserSearchResultDto']
export type FollowUserDto = S['FollowUserDto']
export type UserReviewDto = S['UserReviewDto']
export type FollowPage = S['PagedResultOfFollowUserDto']
export type UserReviewPage = S['PagedResultOfUserReviewDto']
export type UpdateProfileRequest = S['UpdateProfileRequest']
export type ChangePasswordRequest = S['ChangePasswordRequest']
export type FeedItemDto = S['FeedItemDto']
export type FeedPage = S['PagedResultOfFeedItemDto']
export type BlockedUserDto = S['BlockedUserDto']
export type AvatarDto = S['AvatarDto']
export type TitleDetailsDto = S['TitleDetailsDto']
export type TitleStatsDto = S['TitleStatsDto']
export type CreditDto = S['CreditDto']
export type ImdbRatingDto = S['ImdbRatingDto']
export type TitleSummaryPage = S['PagedResultOfTitleSummaryDto']
export type ProfileLookDto = S['ProfileLookDto']
export type UpdateAppearanceRequest = S['UpdateAppearanceRequest']
export type ListSummaryDto = S['ListSummaryDto']
export type ListSummaryPage = S['PagedResultOfListSummaryDto']
export type ListDetailsDto = S['ListDetailsDto']
export type ListItemDto = S['ListItemDto']
export type ListItemInput = S['ListItemInput']
export type CreateListRequest = S['CreateListRequest']
export type UpdateListRequest = S['UpdateListRequest']
export type MyListOptionDto = S['MyListOptionDto']
export type WatchlistEntryDto = S['WatchlistEntryDto']
export type WatchlistPage = S['PagedResultOfWatchlistEntryDto']
export type WatchlistStatusDto = S['WatchlistStatusDto']
export type LikeStatusDto = S['LikeStatusDto']
export type LikedTitleDto = S['LikedTitleDto']
export type LikedFilmsPage = S['PagedResultOfLikedTitleDto']
export type TonightDto = S['TonightDto']
export type TonightCandidateDto = S['TonightCandidateDto']

/**
 * Tək rəy səhifəsi (GET /api/reviews/{logId}). Əl ilə yazılıb — baza işləmədiyindən sxem yenilənmədi;
 * növbəti `pnpm gen:api`-dən sonra `S['ReviewDetailsDto']` ilə əvəz et.
 */
export type ReviewDetailsDto = {
  logId: string
  user: UserSummaryDto
  title: TitleRefDto
  rating: number | null
  review: string
  containsSpoilers: boolean
  isRewatch: boolean
  watchedOn: string | null
  createdAt: string
  updatedAt: string
  likeCount: number
  likedByMe: boolean
  isMine: boolean
}

/** Şərh (rəy və siyahı altında). Əl ilə yazılıb — növbəti `pnpm gen:api`-dən sonra `S['CommentDto']` ilə əvəz et. */
export type CommentDto = {
  id: string
  user: UserSummaryDto
  body: string
  createdAt: string
  canDelete: boolean
}
export type CommentPage = { items: CommentDto[]; page: number; hasMore: boolean }

/** Gündəlik sətri. Əl ilə yazılıb — növbəti `pnpm gen:api`-dən sonra `S['DiaryEntryDto']` ilə əvəz et. */
export type DiaryEntryDto = {
  logId: string
  title: TitleRefDto
  watchedOn: string
  rating: number | null
  isRewatch: boolean
  hasReview: boolean
}
export type DiaryPage = { items: DiaryEntryDto[]; page: number; hasMore: boolean }

/** Populyar rəy. Əl ilə yazılıb — növbəti `pnpm gen:api`-dən sonra `S['PopularReviewDto']` ilə əvəz et. */
export type PopularReviewDto = {
  logId: string
  user: UserSummaryDto
  title: TitleRefDto
  rating: number | null
  review: string
  containsSpoilers: boolean
  createdAt: string
  likeCount: number
  likedByMe: boolean
}
export type PopularReviewPage = { items: PopularReviewDto[]; page: number; hasMore: boolean }

/** Profil statistikası. Əl ilə yazılıb — növbəti `pnpm gen:api`-dən sonra `S['UserStatsDto']` ilə əvəz et. */
export type StatCountDto = { key: number; count: number }
export type UserStatsDto = {
  titleCount: number
  logCount: number
  reviewCount: number
  rewatchCount: number
  titleLikeCount: number
  thisYearCount: number
  averageRating: number | null
  ratingDistribution: number[]
  byYear: StatCountDto[]
  byDecade: StatCountDto[]
  topGenres: StatCountDto[]
  byType: { type: 'Movie' | 'TvShow' | 'Anime'; count: number }[]
}

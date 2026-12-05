// Token göndərilir ki, "mən bəyənmişəm" (likedByMe) və blok süzgəci işləsin
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { apiFetch, type ApiError } from './client'
import type { PopularReviewPage, ReviewDetailsDto, ReviewPage } from './types'

/** Rəy sıralaması: populyar (ən çox bəyənilən) və ya ən yeni. */
export type ReviewSort = 'popular' | 'recent'

export function useTitleReviews(titleId: string, sort: ReviewSort = 'popular') {
  return useInfiniteQuery<ReviewPage, ApiError>({
    queryKey: ['titles', titleId, 'reviews', sort],
    queryFn: ({ pageParam, signal }) =>
      apiFetch(`/api/titles/${encodeURIComponent(titleId)}/reviews?page=${pageParam}&sort=${sort}`, { signal }),
    initialPageParam: 1,
    getNextPageParam: last => (last.hasMore ? last.page + 1 : undefined),
  })
}

export const reviewKey = (logId: string) => ['reviews', logId] as const

export function useReview(logId: string) {
  return useQuery<ReviewDetailsDto, ApiError>({
    queryKey: reviewKey(logId),
    queryFn: ({ signal }) => apiFetch(`/api/reviews/${encodeURIComponent(logId)}`, { signal }),
  })
}

export const REVIEW_PERIODS = ['week', 'month', 'year', 'all'] as const
export type ReviewPeriod = (typeof REVIEW_PERIODS)[number]

/** Saytın populyar rəyləri seçilmiş dövr üçün. */
export function usePopularReviews(period: ReviewPeriod) {
  return useInfiniteQuery<PopularReviewPage, ApiError>({
    queryKey: ['reviews', 'popular', period],
    queryFn: ({ pageParam, signal }) => apiFetch(`/api/reviews?page=${pageParam}&period=${period}`, { signal }),
    initialPageParam: 1,
    getNextPageParam: last => (last.hasMore ? last.page + 1 : undefined),
  })
}

// Token göndərilir ki, "mən bəyənmişəm" (likedByMe) və blok süzgəci işləsin
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { apiFetch, type ApiError } from './client'
import type { ReviewDetailsDto, ReviewPage } from './types'

export function useTitleReviews(titleId: string) {
  return useInfiniteQuery<ReviewPage, ApiError>({
    queryKey: ['titles', titleId, 'reviews'],
    queryFn: ({ pageParam, signal }) =>
      apiFetch(`/api/titles/${encodeURIComponent(titleId)}/reviews?page=${pageParam}`, { signal }),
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

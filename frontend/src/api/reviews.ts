// Token göndərilir ki, "mən bəyənmişəm" (likedByMe) və blok süzgəci işləsin
import { useInfiniteQuery } from '@tanstack/react-query'
import { apiFetch, type ApiError } from './client'
import type { ReviewPage } from './types'

export function useTitleReviews(titleId: string) {
  return useInfiniteQuery<ReviewPage, ApiError>({
    queryKey: ['titles', titleId, 'reviews'],
    queryFn: ({ pageParam, signal }) =>
      apiFetch(`/api/titles/${encodeURIComponent(titleId)}/reviews?page=${pageParam}`, { signal }),
    initialPageParam: 1,
    getNextPageParam: last => (last.hasMore ? last.page + 1 : undefined),
  })
}

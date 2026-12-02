import { useInfiniteQuery } from '@tanstack/react-query'
import { apiFetch, type ApiError } from './client'
import type { FeedPage } from './types'

/** Ana səhifə lenti: izlədiyin insanların son qeydləri. */
export function useFeed() {
  return useInfiniteQuery<FeedPage, ApiError>({
    queryKey: ['feed'],
    queryFn: ({ pageParam, signal }) => apiFetch(`/api/feed?page=${pageParam}`, { signal }),
    initialPageParam: 1,
    getNextPageParam: last => (last.hasMore ? last.page + 1 : undefined),
  })
}

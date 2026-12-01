import { useInfiniteQuery } from '@tanstack/react-query'
import { apiFetch, type ApiError } from './client'
import type { MatchPage } from './types'

export function useMatches(enabled = true) {
  return useInfiniteQuery<MatchPage, ApiError>({
    queryKey: ['matches'],
    queryFn: ({ pageParam, signal }) => apiFetch(`/api/matches?page=${pageParam}`, { signal }),
    initialPageParam: 1,
    getNextPageParam: last => (last.hasMore ? last.page + 1 : undefined),
    enabled,
  })
}

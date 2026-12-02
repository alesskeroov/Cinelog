import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch, type ApiError } from './client'
import type { WatchlistPage, WatchlistStatusDto } from './types'

/** Bütün watchlist sorğuları 'watchlist' ilə başlayır (qeyd yaradılanda da yenilənir — logs.ts). */
export const WATCHLIST = ['watchlist'] as const

export function useWatchlistStatus(titleId: string, enabled = true) {
  return useQuery<WatchlistStatusDto, ApiError>({
    queryKey: [...WATCHLIST, 'status', titleId],
    queryFn: ({ signal }) => apiFetch(`/api/me/watchlist/${titleId}`, { signal }),
    enabled,
  })
}

/** true → əlavə et, false → çıxar. */
export function useToggleWatchlist(titleId: string) {
  const client = useQueryClient()
  return useMutation<void, ApiError, boolean>({
    mutationFn: add => apiFetch(`/api/me/watchlist/${titleId}`, { method: add ? 'PUT' : 'DELETE' }),
    onSuccess: () => client.invalidateQueries({ queryKey: WATCHLIST }),
  })
}

export function useUserWatchlist(userName: string, page: number) {
  return useQuery<WatchlistPage, ApiError>({
    queryKey: [...WATCHLIST, 'user', userName.toLowerCase(), page],
    queryFn: ({ signal }) =>
      apiFetch(`/api/users/${encodeURIComponent(userName)}/watchlist?page=${page}`, { signal }),
    placeholderData: keepPreviousData,
  })
}

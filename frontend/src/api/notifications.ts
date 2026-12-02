import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiFetch, type ApiError } from './client'
import type { NotificationPage } from './types'

export const notificationsKey = ['notifications'] as const

export function useNotifications() {
  return useInfiniteQuery<NotificationPage, ApiError>({
    queryKey: notificationsKey,
    queryFn: ({ pageParam, signal }) => apiFetch(`/api/notifications?page=${pageParam}`, { signal }),
    initialPageParam: 1,
    getNextPageParam: last => (last.hasMore ? last.page + 1 : undefined),
    // Səhifə hər açılanda təzə siyahı: köhnə keşə baxıb "hamısını oxu" etsək, yeni bildiriş görünmədən oxunmuş olardı
    staleTime: 0,
    refetchOnMount: 'always',
  })
}

/** Hamısını oxunmuş et. Yalnız sayğac yenilənir — açıq siyahıdakı "yeni" vurğusu ilk yüklənmədəki kimi qalır. */
export function useMarkAllRead() {
  const client = useQueryClient()
  return useMutation<void, ApiError>({
    mutationFn: () => apiFetch('/api/notifications/read-all', { method: 'POST' }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['counts'] }),
  })
}

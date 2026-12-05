import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch, type ApiError } from './client'
import type { CreateListRequest, ListDetailsDto, ListSummaryPage, MyListOptionDto, UpdateListRequest } from './types'

/** Bütün siyahı sorğuları 'lists' ilə başlayır ki, bir invalidasiya hamısını yeniləsin. */
export const LISTS = ['lists'] as const
export const listKey = (id: string) => [...LISTS, 'detail', id] as const

export function useBrowseLists(sort: 'popular' | 'recent' = 'popular') {
  return useInfiniteQuery<ListSummaryPage, ApiError>({
    queryKey: [...LISTS, 'browse', sort],
    queryFn: ({ pageParam, signal }) => apiFetch(`/api/lists?page=${pageParam}&sort=${sort}`, { signal }),
    initialPageParam: 1,
    getNextPageParam: last => (last.hasMore ? last.page + 1 : undefined),
  })
}

export function useUserLists(userName: string) {
  return useInfiniteQuery<ListSummaryPage, ApiError>({
    queryKey: [...LISTS, 'user', userName.toLowerCase()],
    queryFn: ({ pageParam, signal }) =>
      apiFetch(`/api/users/${encodeURIComponent(userName)}/lists?page=${pageParam}`, { signal }),
    initialPageParam: 1,
    getNextPageParam: last => (last.hasMore ? last.page + 1 : undefined),
  })
}

export function useList(id: string) {
  return useQuery<ListDetailsDto, ApiError>({
    queryKey: listKey(id),
    queryFn: ({ signal }) => apiFetch(`/api/lists/${id}`, { signal }),
  })
}

/** "Siyahıya əlavə et" dialoqu: öz siyahılarım və bu film hər birində varmı. */
export function useMyListOptions(titleId: string, enabled = true) {
  return useQuery<MyListOptionDto[], ApiError>({
    queryKey: [...LISTS, 'mine', titleId],
    queryFn: ({ signal }) => apiFetch(`/api/me/lists?titleId=${encodeURIComponent(titleId)}`, { signal }),
    enabled,
  })
}

function useInvalidateLists() {
  const client = useQueryClient()
  return () => client.invalidateQueries({ queryKey: LISTS })
}

export function useCreateList() {
  const invalidate = useInvalidateLists()
  return useMutation<ListDetailsDto, ApiError, CreateListRequest>({
    mutationFn: body => apiFetch('/api/lists', { method: 'POST', json: body }),
    onSuccess: invalidate,
  })
}

/** Tam yeniləmə. Siyahı başqa yerdə dəyişibsə, xəta status 409 ilə gəlir. */
export function useUpdateList(id: string) {
  const invalidate = useInvalidateLists()
  return useMutation<ListDetailsDto, ApiError, UpdateListRequest>({
    mutationFn: body => apiFetch(`/api/lists/${id}`, { method: 'PUT', json: body }),
    onSuccess: invalidate,
  })
}

export function useDeleteList(id: string) {
  const client = useQueryClient()
  return useMutation<void, ApiError, void>({
    mutationFn: () => apiFetch(`/api/lists/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      client.removeQueries({ queryKey: listKey(id) })   // silinmiş siyahını yenidən yükləməyə çalışmasın (404)
      return client.invalidateQueries({ queryKey: LISTS })
    },
  })
}

/** Film səhifəsindən: filmi siyahıya əlavə et (add: true) və ya çıxar. */
export function useToggleListItem() {
  const invalidate = useInvalidateLists()
  return useMutation<void, ApiError, { listId: string; titleId: string; add: boolean }>({
    mutationFn: ({ listId, titleId, add }) => add
      ? apiFetch(`/api/lists/${listId}/items`, { method: 'POST', json: { titleId } })
      : apiFetch(`/api/lists/${listId}/items/${titleId}`, { method: 'DELETE' }),
    onSuccess: invalidate,
  })
}

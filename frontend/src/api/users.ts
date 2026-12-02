import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch, type ApiError } from './client'
import type { ChangePasswordRequest, FollowPage, ProfileDto, RatedTitlePage, UpdateProfileRequest, UserReviewPage, UserSearchResultDto } from './types'

export const profileKey = (userName: string) => ['profile', userName.toLowerCase()] as const

export function useProfile(userName: string) {
  return useQuery<ProfileDto, ApiError>({
    queryKey: profileKey(userName),
    queryFn: ({ signal }) => apiFetch(`/api/users/${encodeURIComponent(userName)}`, { signal }),
  })
}

export function useUserRatings(userName: string, enabled = true) {
  return useInfiniteQuery<RatedTitlePage, ApiError>({
    queryKey: [...profileKey(userName), 'ratings'],
    queryFn: ({ pageParam, signal }) =>
      apiFetch(`/api/users/${encodeURIComponent(userName)}/ratings?page=${pageParam}`, { signal }),
    initialPageParam: 1,
    getNextPageParam: last => (last.hasMore ? last.page + 1 : undefined),
    enabled,
  })
}

/** İzlə / izləməni dayandır. Uğurdan sonra hər iki profil (onun sayğacı, mənim sayğacım) yenilənir. */
export function useToggleFollow(userName: string) {
  const client = useQueryClient()
  return useMutation<void, ApiError, boolean>({
    mutationFn: follow => apiFetch(`/api/users/${encodeURIComponent(userName)}/follow`, { method: follow ? 'POST' : 'DELETE' }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['profile'] }),
  })
}

export function useSetFavorites(myUserName: string) {
  const client = useQueryClient()
  return useMutation<void, ApiError, string[]>({
    mutationFn: titleIds => apiFetch('/api/me/favorites', { method: 'PUT', json: { titleIds } }),
    onSuccess: () => client.invalidateQueries({ queryKey: profileKey(myUserName) }),
  })
}

export function useUpdateSettings(myUserName: string) {
  const client = useQueryClient()
  return useMutation<void, ApiError, { isDiscoverable: boolean }>({
    mutationFn: body => apiFetch('/api/me/settings', { method: 'PATCH', json: body }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: profileKey(myUserName) })
      void client.invalidateQueries({ queryKey: ['matches'] })
    },
  })
}

export const MIN_USER_SEARCH = 2

/** Ad və ya istifadəçi adı ilə axtarış (ən azı 2 simvol). */
export function useUserSearch(query: string) {
  const q = query.trim()
  return useQuery<UserSearchResultDto[], ApiError>({
    queryKey: ['users', 'search', q.toLowerCase()],
    queryFn: ({ signal }) => apiFetch(`/api/users/search?q=${encodeURIComponent(q)}`, { signal }),
    enabled: q.length >= MIN_USER_SEARCH,
    staleTime: 30_000,
  })
}

export function useFollowList(userName: string, kind: 'followers' | 'following') {
  return useInfiniteQuery<FollowPage, ApiError>({
    queryKey: [...profileKey(userName), kind],
    queryFn: ({ pageParam, signal }) =>
      apiFetch(`/api/users/${encodeURIComponent(userName)}/${kind}?page=${pageParam}`, { signal }),
    initialPageParam: 1,
    getNextPageParam: last => (last.hasMore ? last.page + 1 : undefined),
  })
}

export function useUserReviews(userName: string) {
  return useInfiniteQuery<UserReviewPage, ApiError>({
    queryKey: [...profileKey(userName), 'reviews'],
    queryFn: ({ pageParam, signal }) =>
      apiFetch(`/api/users/${encodeURIComponent(userName)}/reviews?page=${pageParam}`, { signal }),
    initialPageParam: 1,
    getNextPageParam: last => (last.hasMore ? last.page + 1 : undefined),
  })
}

export function useUpdateProfile(myUserName: string) {
  const client = useQueryClient()
  return useMutation<void, ApiError, UpdateProfileRequest>({
    mutationFn: body => apiFetch('/api/me/profile', { method: 'PUT', json: body }),
    onSuccess: () => client.invalidateQueries({ queryKey: profileKey(myUserName) }),
  })
}

export function useChangePassword() {
  return useMutation<void, ApiError, ChangePasswordRequest>({
    mutationFn: body => apiFetch('/api/me/password', { method: 'PUT', json: body }),
  })
}

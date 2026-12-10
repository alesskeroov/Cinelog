import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch, type ApiError } from './client'
import type { AvatarDto, BlockedUserDto, ChangePasswordRequest, SharedTitleDto, DiaryPage, FeedPage, FollowPage, ProfileDto, RatedTitlePage, UpdateAppearanceRequest, UpdateProfileRequest, UserReviewPage, UserSearchResultDto, UserStatsDto } from './types'

export const profileKey = (userName: string) => ['profile', userName.toLowerCase()] as const

export function useProfile(userName: string) {
  return useQuery<ProfileDto, ApiError>({
    queryKey: profileKey(userName),
    queryFn: ({ signal }) => apiFetch(`/api/users/${encodeURIComponent(userName)}`, { signal }),
  })
}

/** Profilin "Fəaliyyət" tabı: istifadəçinin və izlədiklərinin son qeydləri. */
export function useUserActivity(userName: string) {
  return useInfiniteQuery<FeedPage, ApiError>({
    queryKey: [...profileKey(userName), 'activity'],
    queryFn: ({ pageParam, signal }) =>
      apiFetch(`/api/users/${encodeURIComponent(userName)}/activity?page=${pageParam}`, { signal }),
    initialPageParam: 1,
    getNextPageParam: last => (last.hasMore ? last.page + 1 : undefined),
  })
}

/** Profil filmlərinin sıralaması (backend RatingsSort). */
export const RATINGS_SORTS = ['recent', 'oldest', 'ratingHigh', 'ratingLow', 'releaseNewest', 'releaseOldest', 'name'] as const
export type RatingsSort = (typeof RATINGS_SORTS)[number]

export function useUserRatings(userName: string, enabled = true, sort: RatingsSort = 'recent') {
  return useInfiniteQuery<RatedTitlePage, ApiError>({
    // Açar 'ratings' ilə başlayır ki, qeyd dəyişəndə profileKey-in invalidasiyası bütün sıralamaları yeniləsin
    queryKey: [...profileKey(userName), 'ratings', sort],
    queryFn: ({ pageParam, signal }) =>
      apiFetch(`/api/users/${encodeURIComponent(userName)}/ratings?page=${pageParam}&sort=${sort}`, { signal }),
    initialPageParam: 1,
    getNextPageParam: last => (last.hasMore ? last.page + 1 : undefined),
    enabled,
  })
}

/** Profilin "Filmlər" tabı üçün bir səhifə qiymət (səhifələmə). */
export function useUserRatingsPage(userName: string, sort: RatingsSort, page: number) {
  return useQuery<RatedTitlePage, ApiError>({
    queryKey: [...profileKey(userName), 'ratings', sort, 'page', page],
    queryFn: ({ signal }) =>
      apiFetch(`/api/users/${encodeURIComponent(userName)}/ratings?page=${page}&sort=${sort}`, { signal }),
    placeholderData: keepPreviousData,
  })
}

/** İzlə / izləməni dayandır. Uğurdan sonra hər iki profil (onun sayğacı, mənim sayğacım) yenilənir. */
export function useToggleFollow(userName: string) {
  const client = useQueryClient()
  return useMutation<void, ApiError, boolean>({
    mutationFn: follow => apiFetch(`/api/users/${encodeURIComponent(userName)}/follow`, { method: follow ? 'POST' : 'DELETE' }),
    onSuccess: () => Promise.all([
      client.invalidateQueries({ queryKey: ['profile'] }),
      client.invalidateQueries({ queryKey: ['feed'] }),   // lent izlədiklərinə görədir
      client.invalidateQueries({ queryKey: ['notifications'] }),   // "Geri izlə" düyməsi
    ]),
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

/** Banner və profil rəngi. Kartlar da dəyişir, ona görə uyğunluqlar da yenilənir. */
export function useUpdateAppearance(myUserName: string) {
  const client = useQueryClient()
  return useMutation<void, ApiError, UpdateAppearanceRequest>({
    mutationFn: body => apiFetch('/api/me/appearance', { method: 'PUT', json: body }),
    onSuccess: () => Promise.all([
      client.invalidateQueries({ queryKey: profileKey(myUserName) }),
      client.invalidateQueries({ queryKey: ['matches'] }),
    ]),
  })
}

export function useUpdateProfile() {
  const client = useQueryClient()
  return useMutation<void, ApiError, UpdateProfileRequest>({
    mutationFn: body => apiFetch('/api/me/profile', { method: 'PUT', json: body }),
    // Ad dəyişə bilər — köhnə və yeni adın bütün profil sorğuları yenilənsin
    onSuccess: () => client.invalidateQueries({ queryKey: ['profile'] }),
  })
}

export function useChangePassword() {
  return useMutation<void, ApiError, ChangePasswordRequest>({
    mutationFn: body => apiFetch('/api/me/password', { method: 'PUT', json: body }),
  })
}

/** Emaili dəyiş: yeni ünvana təsdiq linki gedir; profil "gözləyir" statusunu göstərsin deyə yenilənir. */
export function useRequestEmailChange() {
  const client = useQueryClient()
  return useMutation<void, ApiError, { newEmail: string; currentPassword: string | null }>({
    mutationFn: body => apiFetch('/api/auth/email-change', { method: 'POST', json: body }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['profile'] }),
  })
}

export function useCancelEmailChange() {
  const client = useQueryClient()
  return useMutation<void, ApiError, void>({
    mutationFn: () => apiFetch('/api/auth/email-change', { method: 'DELETE' }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['profile'] }),
  })
}

/** Profil şəkli (artıq kəsilib kiçildilmiş fayl). Uğurdan sonra profil və menyudakı istifadəçi yenilənir. */
export function useUploadAvatar(myUserName: string, onChanged: () => Promise<void>) {
  const client = useQueryClient()
  return useMutation<AvatarDto, ApiError, Blob>({
    mutationFn: blob => {
      const form = new FormData()
      form.append('file', new File([blob], `avatar.${blob.type === 'image/webp' ? 'webp' : 'jpg'}`, { type: blob.type }))
      return apiFetch('/api/me/avatar', { method: 'POST', body: form })
    },
    onSuccess: async () => {
      await onChanged()
      await client.invalidateQueries({ queryKey: profileKey(myUserName) })
    },
  })
}

export function useRemoveAvatar(myUserName: string, onChanged: () => Promise<void>) {
  const client = useQueryClient()
  return useMutation<void, ApiError, void>({
    mutationFn: () => apiFetch('/api/me/avatar', { method: 'DELETE' }),
    onSuccess: async () => {
      await onChanged()
      await client.invalidateQueries({ queryKey: profileKey(myUserName) })
    },
  })
}

export function useBlocks() {
  return useQuery<BlockedUserDto[], ApiError>({
    queryKey: ['blocks'],
    queryFn: ({ signal }) => apiFetch('/api/me/blocks', { signal }),
  })
}

export function useUnblock() {
  const client = useQueryClient()
  return useMutation<void, ApiError, string>({
    mutationFn: userName => apiFetch(`/api/users/${encodeURIComponent(userName)}/block`, { method: 'DELETE' }),
    onSuccess: () => client.invalidateQueries(),   // profillər, uyğunluqlar, söhbətlər yenidən görünə bilər
  })
}

/** Gündəlik: tarixli qeydlər, ən son izlənən yuxarıda (səhifə nömrəsi ilə). */
export function useUserDiary(userName: string, page: number) {
  return useQuery<DiaryPage, ApiError>({
    // Qeyd əlavə olunanda/dəyişəndə profil sorğuları ilə birlikdə yenilənsin
    queryKey: [...profileKey(userName), 'diary', page],
    queryFn: ({ signal }) => apiFetch(`/api/users/${encodeURIComponent(userName)}/diary?page=${page}`, { signal }),
    placeholderData: keepPreviousData,
  })
}

export function useUserStats(userName: string) {
  return useQuery<UserStatsDto, ApiError>({
    queryKey: [...profileKey(userName), 'stats'],
    queryFn: ({ signal }) => apiFetch(`/api/users/${encodeURIComponent(userName)}/stats`, { signal }),
  })
}

/** Köhnə addan indiki ada (profil linki dəyişibsə yönləndirmək üçün). Yalnız profil tapılmayanda çağırılır. */
export function useResolveUserName(userName: string, enabled: boolean) {
  return useQuery<{ userName: string }, ApiError>({
    queryKey: ['users', 'resolve', userName.toLowerCase()],
    queryFn: ({ signal }) => apiFetch(`/api/users/${encodeURIComponent(userName)}/resolve`, { signal }),
    enabled,
    retry: false,
  })
}

/** Daxil olmuş istifadəçi ilə bu adamın bütün ortaq filmləri (ikisinin də qiyməti ilə). Yalnız lazım olanda yüklənir. */
export function useSharedTitles(userName: string, enabled = true) {
  return useQuery<SharedTitleDto[], ApiError>({
    queryKey: [...profileKey(userName), 'shared'],
    queryFn: ({ signal }) => apiFetch(`/api/users/${encodeURIComponent(userName)}/shared`, { signal }),
    enabled,
    staleTime: 5 * 60_000,
  })
}

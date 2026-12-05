import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { apiFetch, type ApiError } from './client'
import { LISTS } from './lists'
import type { LikedFilmsPage, LikeStatusDto } from './types'

/** Bəyənmə hədəfi: API yolundakı hissə ilə eynidir (/api/me/likes/{kind}/{id}). */
export type LikeKind = 'titles' | 'reviews' | 'lists'

export const LIKES = ['likes'] as const

export function useTitleLikeStatus(titleId: string, enabled = true) {
  return useQuery<LikeStatusDto, ApiError>({
    queryKey: [...LIKES, 'title', titleId],
    queryFn: ({ signal }) => apiFetch(`/api/me/likes/titles/${titleId}`, { signal }),
    enabled,
  })
}

/** Bəyənmədən sonra yenilənməli sorğular: say harada göstərilirsə. */
function affected(kind: LikeKind, id: string): QueryKey[] {
  if (kind === 'titles') return [LIKES, ['titles', id, 'stats']]
  if (kind === 'lists') return [LISTS]
  return [['titles'], ['profile'], ['reviews']]   // rəylər: başlıq səhifəsi, profil "Rəylər" tabı, rəy və populyar rəylər səhifələri
}

/**
 * true → bəyən, false → geri al. Sorğular yenilənənə qədər `isPending` qalır,
 * ona görə düymə bu müddətdə `variables`-ə baxıb nəticəni qabaqcadan göstərə bilir.
 */
export function useToggleLike(kind: LikeKind, id: string) {
  const client = useQueryClient()
  return useMutation<void, ApiError, boolean>({
    mutationFn: like => apiFetch(`/api/me/likes/${kind}/${id}`, { method: like ? 'PUT' : 'DELETE' }),
    onSettled: () => Promise.all(affected(kind, id).map(queryKey => client.invalidateQueries({ queryKey }))),
  })
}

export function useUserLikedFilms(userName: string, page: number) {
  return useQuery<LikedFilmsPage, ApiError>({
    queryKey: [...LIKES, 'user', userName.toLowerCase(), page],
    queryFn: ({ signal }) =>
      apiFetch(`/api/users/${encodeURIComponent(userName)}/likes/films?page=${page}`, { signal }),
    placeholderData: keepPreviousData,
  })
}

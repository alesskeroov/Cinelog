import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiFetch, type ApiError } from './client'
import type { CommentDto, CommentPage } from './types'

/** Şərhlərin aid olduğu yer: API yolundakı hissə ilə eynidir (/api/{kind}/{id}/comments). */
export type CommentTarget = { kind: 'reviews' | 'lists'; id: string }

export const commentsKey = ({ kind, id }: CommentTarget) => ['comments', kind, id] as const
const base = ({ kind, id }: CommentTarget) => `/api/${kind}/${encodeURIComponent(id)}/comments`

export function useComments(target: CommentTarget) {
  return useInfiniteQuery<CommentPage, ApiError>({
    queryKey: commentsKey(target),
    queryFn: ({ pageParam, signal }) => apiFetch(`${base(target)}?page=${pageParam}`, { signal }),
    initialPageParam: 1,
    getNextPageParam: last => (last.hasMore ? last.page + 1 : undefined),
  })
}

export function useAddComment(target: CommentTarget) {
  const client = useQueryClient()
  return useMutation<CommentDto, ApiError, string>({
    mutationFn: body => apiFetch(base(target), { method: 'POST', json: { body } }),
    onSuccess: () => client.invalidateQueries({ queryKey: commentsKey(target) }),
  })
}

export function useDeleteComment(target: CommentTarget) {
  const client = useQueryClient()
  return useMutation<void, ApiError, string>({
    mutationFn: commentId => apiFetch(`${base(target)}/${commentId}`, { method: 'DELETE' }),
    onSuccess: () => client.invalidateQueries({ queryKey: commentsKey(target) }),
  })
}

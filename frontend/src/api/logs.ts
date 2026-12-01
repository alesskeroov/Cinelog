import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch, type ApiError } from './client'
import type { CreateLogRequest, LogDto, MyLogDto, UpdateLogRequest } from './types'

const MY_LOGS = ['logs', 'me'] as const

export function useMyLogs(titleId?: string, enabled = true) {
  return useQuery<MyLogDto[], ApiError>({
    queryKey: [...MY_LOGS, titleId ?? 'all'],
    queryFn: ({ signal }) =>
      apiFetch(`/api/logs/me${titleId ? `?titleId=${encodeURIComponent(titleId)}` : ''}`, { signal }),
    enabled,
  })
}

export const createLog = (body: CreateLogRequest) => apiFetch<LogDto>('/api/logs', { method: 'POST', json: body })
/** PUT qeydi TAM əvəz edir: bütün sahələr göndərilməlidir. */
export const updateLog = (id: string, body: UpdateLogRequest) =>
  apiFetch<LogDto>(`/api/logs/${id}`, { method: 'PUT', json: body })
export const deleteLog = (id: string) => apiFetch<void>(`/api/logs/${id}`, { method: 'DELETE' })

function useInvalidateMyLogs() {
  const client = useQueryClient()
  return () => client.invalidateQueries({ queryKey: MY_LOGS })
}

export function useCreateLog() {
  const invalidate = useInvalidateMyLogs()
  return useMutation<LogDto, ApiError, CreateLogRequest>({ mutationFn: createLog, onSuccess: invalidate })
}

export function useUpdateLog() {
  const invalidate = useInvalidateMyLogs()
  return useMutation<LogDto, ApiError, { id: string; body: UpdateLogRequest }>({
    mutationFn: ({ id, body }) => updateLog(id, body),
    onSuccess: invalidate,
  })
}

export function useDeleteLog() {
  const invalidate = useInvalidateMyLogs()
  return useMutation<void, ApiError, string>({ mutationFn: deleteLog, onSuccess: invalidate })
}
